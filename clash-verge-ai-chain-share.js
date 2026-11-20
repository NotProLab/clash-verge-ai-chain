/**
 * Clash Verge 全局扩展脚本：全场景 AI（网页 + 客户端 + CLI Agent）链式代理自动分流
 * - AI 流量：本地 -> 任意机场任意订阅节点 (第一跳) -> 美国家宽 (第二跳落地) -> AI 服务
 * - 非 AI 流量：保持机场原有规则，直接走订阅节点（绝不消耗家宽流量）
 * - 智能占位：未填写家宽前默认走订阅节点不断网；填写真实 IP 保存后自动启用链式代理
 *
 * 使用方法：把下面 US_RESIDENTIAL 里的 server / port / username / password
 * 换成你自己的 Webshare 静态住宅那一行的值，只在本地 Clash Verge 里填，
 * 不要把填好密码的脚本发给别人、不要上传到公开仓库。
 */

// ==================== 1. 美国家宽配置区（买好后只改这里） ====================
const US_RESIDENTIAL = {
  type: "socks5",            // 家宽最常见协议为 "socks5" 或 "http"（也支持 ss / vless / trojan）
  server: "YOUR_US_RESIDENTIAL_IP",   // 替换为真实 IP 或域名
  port: 1080,               // 替换为真实端口（数字）
  username: "",              // 填入账号（若为 IP 白名单免密则留空 ""）
  password: "",              // 填入密码（若免密则留空 ""）
  udp: true,
  // 如果买的是自建家宽 VPS（如 ss / vless / trojan），直接按 Clash 节点格式在此补充 uuid / cipher / tls 等字段即可
};
// =========================================================================

function main(config) {
  if (!config || typeof config !== "object") return config;

  // 若当前配置是一个没有任何节点的空配置，直接跳过防止报错
  const hasNodes =
    (Array.isArray(config.proxies) && config.proxies.length > 0) ||
    (config["proxy-providers"] && Object.keys(config["proxy-providers"]).length > 0);
  if (!hasNodes) return config;

  const AI_GROUP_NAME = "AI Chain";
  const FRONT_GROUP_NAME = "Chain Front";
  const AUTO_FRONT_NAME = "Auto Fast Sub";
  const EXIT_PREFIX = "US Residential";

  // 检测是否已填写真实家宽地址
  const isConfigured = Boolean(
    US_RESIDENTIAL.server &&
    String(US_RESIDENTIAL.server).trim() !== "" &&
    US_RESIDENTIAL.server !== "填入美国家宽IP"
  );

  const EXIT_NODE_NAME = isConfigured
    ? EXIT_PREFIX + " (Exit)"
    : EXIT_PREFIX + " (Fill IP)";

  if (!Array.isArray(config.proxies)) config.proxies = [];
  if (!Array.isArray(config["proxy-groups"])) config["proxy-groups"] = [];
  if (!Array.isArray(config.rules)) config.rules = [];
  if (!config["rule-providers"] || typeof config["rule-providers"] !== "object") {
    config["rule-providers"] = {};
  }

  // 1. 隔离保护：防止原有机场带 include-all 的策略组把“美国家宽”吸进去（避免日常流量误走家宽 & 防止回环）
  for (const group of config["proxy-groups"]) {
    if (group && (group["include-all"] || group["include-all-proxies"])) {
      group["exclude-filter"] = group["exclude-filter"]
        ? "(" + group["exclude-filter"] + ")|(" + EXIT_PREFIX + ")"
        : EXIT_PREFIX;
    }
  }

  // 2. 自动识别当前机场的“主选择分组”（兼容任意机场命名）
  const mainNameRegex = /(Proxy|节点选择|选择节点|手动切换|手动选择|默认代理|主代理|国外流量|代理节点|科学上网)/i;
  const subAppRegex = /(AI|OpenAI|ChatGPT|Claude|Gemini|Netflix|Disney|YouTube|Spotify|Telegram|Apple|Microsoft|Google|Bilibili|广告|直连|漏网|Final)/i;

  let airportMainGroup = config["proxy-groups"].find(
    (g) => g && g.type === "select" && mainNameRegex.test(g.name)
  );
  if (!airportMainGroup) {
    airportMainGroup = config["proxy-groups"].find(
      (g) =>
        g &&
        g.type === "select" &&
        !subAppRegex.test(g.name) &&
        (!Array.isArray(g.proxies) || !["DIRECT", "REJECT", "PASS"].includes(g.proxies[0]))
    );
  }

  // 3. 注入美国家宽节点，并通过 dialer-proxy 指定上一跳为订阅节点组
  // 修复：dialer-proxy 不要指向带 include-all 的 select 组。
  // 那个组默认选中的可能是第一个单节点，也可能是机场的“剩余流量/官网”
  // 这类假节点，拨号一开始就失败，ChatGPT/Gemini 就全打不开。
  // 改成指向 url-test 组 Auto Fast Sub，内核会直接用它测出来最快的那个真节点拨号。
  const exitProxy = {
    ...US_RESIDENTIAL,
    name: EXIT_NODE_NAME,
    type: isConfigured ? US_RESIDENTIAL.type : "socks5",
    server: isConfigured ? String(US_RESIDENTIAL.server).trim() : "192.0.2.1", // 标准文档占位 IP，确保内核零报错
    port: Number(US_RESIDENTIAL.port) || 10800,
    "dialer-proxy": AUTO_FRONT_NAME,
  };
  if (!exitProxy.username) delete exitProxy.username;
  if (!exitProxy.password) delete exitProxy.password;
  config.proxies.push(exitProxy);

  // 4. 创建链式代理策略组
  // (a) 自动测速组：自动从当前机场所有节点中挑延迟最低的作为第一跳
  const autoFrontGroup = {
    name: AUTO_FRONT_NAME,
    type: "url-test",
    url: "https://www.gstatic.com/generate_204",
    interval: 300,
    tolerance: 50,
    lazy: false,
    "include-all": true,
    "exclude-filter": "(?i)" + EXIT_PREFIX + "|剩余|流量|到期|过期|官网|套餐|重置|网址|公告",
  };

  // (b) 链式前置组（第一跳）：默认跟随你机场日常选的节点，也可切自动测速
  // 修复：不要在这里用 include-all。include-all 会把所有单节点、
  // 假节点（剩余流量/官网/套餐）和 AI Chain 组本身都吸进来，
  // 默认选中的第一个很可能不是真节点，还可能形成 AI Chain -> 出口 -> Chain Front -> AI Chain 的回环。
  // 改成显式列表：机场主组（在里面手动换单节点）+ 自动测速组。
  const frontGroup = {
    name: FRONT_GROUP_NAME,
    type: "select",
    // 把 Auto 放第一位做默认：启动时 Chain Front 默认就用测速组，
    // 不用手动切一次才触发测速 / 选节点，出口的 dialer-proxy 指向的也是它，两边一致。
    proxies: airportMainGroup
      ? [AUTO_FRONT_NAME, airportMainGroup.name]
      : [AUTO_FRONT_NAME],
  };

  // (c) AI 总控组：买好填完 IP 后自动默认走链式落地；未填前默认先走前置订阅节点不断网
  const aiGroup = {
    name: AI_GROUP_NAME,
    type: "select",
    proxies: isConfigured
      ? [EXIT_NODE_NAME, FRONT_GROUP_NAME, "DIRECT"]
      : [FRONT_GROUP_NAME, EXIT_NODE_NAME, "DIRECT"],
  };

  config["proxy-groups"].unshift(aiGroup, frontGroup, autoFrontGroup);

  // 5. 引入 MetaCubeX 官方海外 AI 域名规则集（每 24 小时自动更新）
  config["rule-providers"]["ai-non-cn"] = {
    type: "http",
    behavior: "domain",
    format: "mrs",
    url: "https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geosite/category-ai-!cn.mrs",
    path: "./ruleset/category-ai-!cn.mrs",
    interval: 86400,
  };

  // NTP 时间服务器规则集：Claude Code 会用 NTP 判断时区，NTP 直连会泄露本地时区触发风控
  config["rule-providers"]["category-ntp"] = {
    type: "http",
    behavior: "domain",
    format: "mrs",
    url: "https://testingcf.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@meta/geo/geosite/category-ntp.mrs",
    path: "./ruleset/category-ntp.mrs",
    interval: 86400,
  };

  // 6. 置顶 AI 分流规则（全覆盖网页端 + 桌面客户端 + CLI Agent 工具；非 AI 流量继续走下方原机场规则）
  const aiRules = [
    // OpenAI / ChatGPT 网页 & 桌面端 / Codex CLI / Sora
    "DOMAIN-SUFFIX,openai.com," + AI_GROUP_NAME,
    "DOMAIN-SUFFIX,chatgpt.com," + AI_GROUP_NAME,
    "DOMAIN-SUFFIX,chat.com," + AI_GROUP_NAME,
    "DOMAIN-SUFFIX,oaistatic.com," + AI_GROUP_NAME,
    "DOMAIN-SUFFIX,oaiusercontent.com," + AI_GROUP_NAME,
    "DOMAIN-SUFFIX,sora.com," + AI_GROUP_NAME,
    "DOMAIN-SUFFIX,openai.auth0.com," + AI_GROUP_NAME,

    // Anthropic / Claude 网页 & 桌面端 / Claude Code CLI
    // （anthropic.com 后缀已覆盖 api / console / mcp / workbench / cdn 等子域名）
    "DOMAIN-SUFFIX,anthropic.com," + AI_GROUP_NAME,
    "DOMAIN-SUFFIX,claude.ai," + AI_GROUP_NAME,
    "DOMAIN-SUFFIX,claude.com," + AI_GROUP_NAME,
    "DOMAIN-SUFFIX,clau.de," + AI_GROUP_NAME,
    "DOMAIN-SUFFIX,claudemcpclient.com," + AI_GROUP_NAME,
    "DOMAIN-SUFFIX,claudemcpcontent.com," + AI_GROUP_NAME,
    "DOMAIN-SUFFIX,claudeusercontent.com," + AI_GROUP_NAME,
    // Claude CDN / 认证 / 博客（精确域名，后缀规则抓不到）
    "DOMAIN,servd-anthropic-website.b-cdn.net," + AI_GROUP_NAME,
    "DOMAIN,anthropic.com.cdn.cloudflare.net," + AI_GROUP_NAME,
    "DOMAIN,anthropic.auth0.com," + AI_GROUP_NAME,
    "DOMAIN,anthropic-com.ghost.io," + AI_GROUP_NAME,

    // Claude 监控 / 遥测 / 第三方 widget：上报 IP 必须与 Claude 主请求一致，否则触发风控
    // 注意：sentry / intercom / datadog 也被其他软件共用，启用后这些软件的对应流量也会走家宽；
    // 只想走核心 AI 域名的话，可整段删掉本节。
    "DOMAIN-SUFFIX,sentry.io," + AI_GROUP_NAME,
    "DOMAIN-SUFFIX,statsigapi.net," + AI_GROUP_NAME,
    "DOMAIN,browser-intake-us5-datadoghq.com," + AI_GROUP_NAME,
    "DOMAIN-KEYWORD,datadog," + AI_GROUP_NAME,
    "DOMAIN-KEYWORD,sift," + AI_GROUP_NAME,
    "DOMAIN-SUFFIX,intercom.io," + AI_GROUP_NAME,
    "DOMAIN-SUFFIX,intercomcdn.com," + AI_GROUP_NAME,
    "DOMAIN,cdn.usefathom.com," + AI_GROUP_NAME,

    // Claude KYC 身份核验（遇到 KYC 时才用得上；maps.googleapis.com 是通用地图接口，
    // 启用会把所有应用的地图请求都拉进家宽，需要时再取消注释）
    "DOMAIN-SUFFIX,withpersona.com," + AI_GROUP_NAME,
    "DOMAIN-SUFFIX,frompersona.com," + AI_GROUP_NAME,
    // "DOMAIN,maps.googleapis.com," + AI_GROUP_NAME,

    // Google Antigravity 客户端 / Gemini 网页 & CLI / AI Studio / Cloud Code 私有后端
    "DOMAIN-SUFFIX,antigravity.google," + AI_GROUP_NAME,
    "DOMAIN-SUFFIX,antigravity.google.com," + AI_GROUP_NAME,
    "DOMAIN-KEYWORD,cloudcode-pa," + AI_GROUP_NAME,
    "DOMAIN-SUFFIX,cloudaicompanion.googleapis.com," + AI_GROUP_NAME,
    "DOMAIN-SUFFIX,generativelanguage.googleapis.com," + AI_GROUP_NAME,
    "DOMAIN-SUFFIX,aiplatform.googleapis.com," + AI_GROUP_NAME,
    "DOMAIN-SUFFIX,alkalimakersuite-pa.clients6.google.com," + AI_GROUP_NAME,
    "DOMAIN-SUFFIX,proactivebackend-pa.googleapis.com," + AI_GROUP_NAME,
    "DOMAIN-SUFFIX,gemini.google.com," + AI_GROUP_NAME,
    "DOMAIN-SUFFIX,bard.google.com," + AI_GROUP_NAME,
    "DOMAIN-SUFFIX,aistudio.google.com," + AI_GROUP_NAME,
    "DOMAIN-SUFFIX,makersuite.google.com," + AI_GROUP_NAME,
    "DOMAIN-SUFFIX,notebooklm.google.com," + AI_GROUP_NAME,
    "DOMAIN-SUFFIX,notebooklm.google," + AI_GROUP_NAME,
    "DOMAIN-SUFFIX,deepmind.com," + AI_GROUP_NAME,
    "DOMAIN-SUFFIX,deepmind.google," + AI_GROUP_NAME,

    // AI IDE & 独立 Agent 客户端 (Cursor / Windsurf / Copilot / Kiro / Augment / Manus / Devin / Trae)
    "DOMAIN-SUFFIX,cursor.sh," + AI_GROUP_NAME,
    "DOMAIN-SUFFIX,cursor.com," + AI_GROUP_NAME,
    "DOMAIN-SUFFIX,cursorapi.com," + AI_GROUP_NAME,
    "DOMAIN-SUFFIX,cursor-cdn.com," + AI_GROUP_NAME,
    "DOMAIN-SUFFIX,workos.com," + AI_GROUP_NAME,
    "DOMAIN-SUFFIX,windsurf.com," + AI_GROUP_NAME,
    "DOMAIN-SUFFIX,codeium.com," + AI_GROUP_NAME,
    "DOMAIN-SUFFIX,copilot.microsoft.com," + AI_GROUP_NAME,
    "DOMAIN-SUFFIX,githubcopilot.com," + AI_GROUP_NAME,
    "DOMAIN-SUFFIX,kiro.dev," + AI_GROUP_NAME,
    "DOMAIN-SUFFIX,augmentcode.com," + AI_GROUP_NAME,
    "DOMAIN-SUFFIX,devin.ai," + AI_GROUP_NAME,
    "DOMAIN-SUFFIX,manus.im," + AI_GROUP_NAME,
    "DOMAIN-SUFFIX,trae.ai," + AI_GROUP_NAME,

    // xAI / Perplexity / 第三方 API 聚合平台 (Cline、Roo Code 等插件常调接口)
    "DOMAIN-SUFFIX,x.ai," + AI_GROUP_NAME,
    "DOMAIN-SUFFIX,grok.com," + AI_GROUP_NAME,
    "DOMAIN-SUFFIX,perplexity.ai," + AI_GROUP_NAME,
    "DOMAIN-SUFFIX,pplx.ai," + AI_GROUP_NAME,
    "DOMAIN-SUFFIX,openrouter.ai," + AI_GROUP_NAME,
    "DOMAIN-SUFFIX,groq.com," + AI_GROUP_NAME,
    "DOMAIN-SUFFIX,together.ai," + AI_GROUP_NAME,
    "DOMAIN-SUFFIX,fireworks.ai," + AI_GROUP_NAME,
    "DOMAIN-SUFFIX,mistral.ai," + AI_GROUP_NAME,
    "DOMAIN-SUFFIX,poe.com," + AI_GROUP_NAME,
    "DOMAIN-SUFFIX,midjourney.com," + AI_GROUP_NAME,
    "DOMAIN-SUFFIX,huggingface.co," + AI_GROUP_NAME,

    // 官方远程 AI 规则库兜底
    "RULE-SET,ai-non-cn," + AI_GROUP_NAME,

    // NTP 时间同步走同一出口（UDP，需确保链路 UDP 可用；时区与出口地区一致，防风控）
    "RULE-SET,category-ntp," + AI_GROUP_NAME,

    // Anthropic 自有 IP 段 / ASN 兜底：域名规则漏配时（DoH、ECH 加密 SNI、直连 IP 等）
    // 按 IP 段兜住，保证不泄露。no-resolve 避免对每个域名反查 IP，降低开销。
    "IP-CIDR,160.79.104.0/21," + AI_GROUP_NAME + ",no-resolve",
    "IP-CIDR6,2607:6bc0::/32," + AI_GROUP_NAME + ",no-resolve",
    "IP-ASN,399358," + AI_GROUP_NAME + ",no-resolve",
  ];

  config.rules = [...aiRules, ...config.rules];

  return config;
}
