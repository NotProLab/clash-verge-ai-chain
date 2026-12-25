/**
 * Clash Verge Rev / Mihomo 全能轻量化智能分流扩展脚本 v1.3.3（公开分享版）
 *
 * 核心能力：
 * 1. 自动适配任意机场（优先精确匹配 -> 常见白名单 -> MATCH 规则反查 -> 安全启发式识别，可开启严格 Fail-Closed）
 * 2. AI 与海外社交平台支持「主线路 -> 住宅家宽」双跳链式代理（未填家宽前可开箱即用，填完自动生效）
 * 3. Telegram 独立分组：默认走主线路（大视频零耗家宽、支持语音通话），面板可一键切住宅
 * 4. Apple 外区服务独立分组：自动挑选当前机场的美/英/加/澳节点（不耗家宽），换机场不失效
 * 5. 国内创作平台（头条号 / 小红书创作中心）置顶直连，防异地风控与打不开
 * 6. 可选一键开启 Claude 支付/过盾/风控同源一致化 + Anthropic IPv6 阻断（稳定走 IPv4 住宅通道）
 * 7. 自动给机场原有缺失 no-resolve 的 IP-CIDR/IP-CIDR6 补齐 no-resolve，根治国内站绕海外与 DNS 泄漏
 * 8. 严格幂等清理：反复切换/重载订阅不会产生重复规则或脏策略组
 *
 * ⚠️ 安全提醒：填入真实代理凭据后，切勿将本脚本上传公开仓库或发给他人！
 */

const VERSION = "1.3.3-public";

// ==================== 1. 功能开关与偏好设置 ====================
const OPTIONS = {
  // 【可选】手动指定你当前机场的主节点 select 组名（最高优先级，留空则自动识别）
  // 例如："节点选择"、"Proxy"、"🚀 节点选择"
  airportMainGroupName: "",

  // 常见机场主选择组白名单（可自行追加你常用机场的主组名）
  knownAirportMainGroups: [
    "Proxy",
    "节点选择",
    "🚀 节点选择",
    "选择节点",
    "手动切换",
    "手动选择",
    "🌍选择代理节点",
    "默认代理",
    "主代理",
    "代理节点",
    "国外流量"
  ],

  // 严格机场白名单模式：
  // false（默认，推荐新手）：白名单未命中时，自动安全筛选机场第一个非应用/非直连的 select 组；
  // true（极高安全需求）：仅在 airportMainGroupName 或白名单唯一命中时放行，否则严格 REJECT。
  strictAirportWhitelist: false,

  // 自建主线路 VPS 开关（无自建 VPS 时保持占位符会自动跳过，也可直接设为 false）
  enableSelfHostedVps: true,

  // 住宅代理未配置/仅配置付费美国节点时的行为：
  // false（默认，推荐新手）：尚未买任何家宽时，AI/社交自动走「自建主线路选择」不断网；填好任意家宽后自动切家宽；
  // true（严格防机房 IP）：未配家宽时住宅组为 REJECT；仅配 US 付费家宽时默认项为 REJECT（需手动切才扣费）。
  residentialFailClosed: false,

  // 住宅出口展示与默认优先级（免费/廉价节点放前面，按流量计费的美国节点放最后）
  residentialOrder: ["TW", "UK", "JP", "US"],

  // Google 登录认证随 AI 住宅出口（不把整个 google.com 拉进家宽，避免 YouTube/搜索耗费家宽流量）
  routeGoogleAuth: true,

  // Claude 支付 / 验证码 / 风控遥测同源一致化开关：
  // false（日常默认，省家宽流量）；
  // true（注册 Claude 账号、绑卡订阅 Pro/Max 或频繁弹 Cloudflare 盾时临时开启，保证过盾与支付页与主请求同 IP）。
  routeClaudePaymentAndCaptcha: false,

  // 已配置住宅代理时，阻断 Anthropic IPv6 段（2607:6bc0::/32），逼迫客户端稳定走 IPv4 住宅通道，防 IPv6 走漏或卡顿
  blockAnthropicIpv6: true,

  // Apple 外区服务独立分流（Apple News / 国际版地图 / TV+ / 聚焦与天气等）
  enableAppleOverseasGroup: true,

  // Telegram 独立分流：
  // false（默认）：默认走「自建主线路选择」（看视频零耗家宽，保留语音/视频通话）；
  // true：默认走「自建住宅出口选择」（面板里随时可一键互切）。
  routeTelegramToResidential: false,
  blockTelegramUdp: false,

  // 置顶头条号 / 字节系创作后台 & 小红书创作中心 DIRECT 直连，防止机场漏判导致打不开或异地风控
  directDomesticCreatorPlatforms: true,

  // 已识别的 AI / 社交 UDP 使用 SUB-RULE 拦截（REJECT），防止不支持 UDP 的 HTTP 住宅代理回落泄漏
  blockRecognizedAiSocialUdp: true,

  // WebRTC STUN 仅拦截常见浏览器进程（不误伤 Zoom / Teams / 腾讯会议等独立客户端）
  blockBrowserStun: true,
  browserProcessNames: [
    "Google Chrome", "Google Chrome Helper",
    "Microsoft Edge", "Microsoft Edge Helper",
    "Firefox", "firefox",
    "Brave Browser", "Brave Browser Helper",
    "Arc", "Arc Helper",
    "Safari", "com.apple.WebKit.Networking",
    "Opera",
    "chrome.exe", "msedge.exe", "brave.exe", "opera.exe", "vivaldi.exe"
  ],

  // 自动给机场缺失 no-resolve 的 IP-CIDR / IP-CIDR6 补齐 no-resolve（强烈建议保持 true）
  patchAirportIpNoResolve: true
};

const GROUP = {
  MAIN: "自建主线路选择",
  RESIDENTIAL: "自建住宅出口选择",
  APPLE: "自建Apple外区",
  TELEGRAM: "自建Telegram选择"
};

const SUBRULE = {
  AI_UDP: "v13-ai-udp-block",
  SOCIAL_UDP: "v13-social-udp-block"
};

// ==================== 2. 可选节点参数区（未购买保持占位符即可） ====================
// 2.1 可选：自建 VPS 作为主线路备选（例如香港 VLESS+Reality，没有则保持占位符不动）
const SELF_VPS = {
  name: "自建-VPS",
  type: "vless",
  server: "REPLACE_WITH_VPS_IP", // IPv4 或纯 IPv6 字面量，例如 "2400:xxxx:xxxx::1"
  port: 443,
  uuid: "REPLACE_WITH_UUID",
  flow: "xtls-rprx-vision",
  network: "tcp",
  tls: true,
  udp: true,
  servername: "www.microsoft.com",
  "reality-opts": {
    "public-key": "REPLACE_WITH_PUBLIC_KEY",
    "short-id": "REPLACE_WITH_SHORT_ID"
  },
  "client-fingerprint": "chrome"
};

// 2.2 可选：四国住宅代理落地节点（支持 http+tls 或 socks5；未购买保持占位符会自动跳过）
const RESIDENTIAL = {
  TW: {
    name: "TW-住宅",
    type: "http", // HTTPS 代理请设 type: "http" + tls: true；SOCKS5 代理设 type: "socks5"
    server: "REPLACE_WITH_TW_HOST",
    port: 7149,
    tls: true,
    username: "",
    password: ""
  },
  UK: {
    name: "UK-住宅",
    type: "http",
    server: "REPLACE_WITH_UK_HOST",
    port: 7161,
    tls: true,
    username: "",
    password: ""
  },
  JP: {
    name: "JP-住宅",
    type: "http",
    server: "REPLACE_WITH_JP_HOST",
    port: 7149,
    tls: true,
    username: "",
    password: ""
  },
  US: {
    name: "US-住宅",
    type: "socks5",
    server: "REPLACE_WITH_US_IP",
    port: 10800,
    username: "REPLACE_WITH_US_USER",
    password: "REPLACE_WITH_US_PASS",
    udp: false // 除非供应商明确支持 UDP ASSOCIATE，否则保持 false
  }
};
// ================================================================================

function isPlaceholder(value) {
  const s = String(value === undefined || value === null ? "" : value).trim();
  return !s || /^(REPLACE_|YOUR_|请替换|填写|填入)/i.test(s);
}

function isValidPort(port) {
  const n = Number(port);
  return Number.isInteger(n) && n >= 1 && n <= 65535;
}

function isValidServer(server) {
  const s = String(server || "").trim();
  if (isPlaceholder(s)) return false;
  if (!/^[A-Za-z0-9.\-:\[\]]+$/.test(s)) return false;
  if (/^[\d.]+$/.test(s)) {
    const parts = s.split(".");
    return parts.length === 4 && parts.every((p) => /^\d{1,3}$/.test(p) && Number(p) <= 255);
  }
  return true;
}

function isResidentialConfigured(cfg) {
  if (!cfg || !isValidServer(cfg.server) || !isValidPort(cfg.port)) return false;
  const type = String(cfg.type || "").toLowerCase();
  if (type !== "http" && type !== "socks5") return false;
  const username = String(cfg.username || "").trim();
  const password = String(cfg.password || "").trim();
  if ((username && isPlaceholder(username)) || (password && isPlaceholder(password))) return false;
  if ((username && !password) || (!username && password)) return false;
  return true;
}

function isSelfVpsConfigured(cfg) {
  if (!OPTIONS.enableSelfHostedVps || !cfg) return false;
  if (!isValidServer(cfg.server) || !isValidPort(cfg.port)) return false;
  if (isPlaceholder(cfg.uuid) || isPlaceholder(cfg.servername)) return false;
  if (!cfg["reality-opts"] || isPlaceholder(cfg["reality-opts"]["public-key"]) || isPlaceholder(cfg["reality-opts"]["short-id"])) return false;
  return /^[0-9a-fA-F-]{36}$/.test(String(cfg.uuid));
}

function warn(message) {
  if (typeof console !== "undefined" && console.warn) {
    console.warn("[Clash Verge v" + VERSION + "] " + message);
  }
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function detectAirportMainGroup(groups, rules) {
  const selectGroups = groups.filter((g) => g && g.type === "select" && g.name);
  const selectByName = new Map(selectGroups.map((g) => [g.name, g]));

  // 1. 最高优先级：用户显式指定
  const requested = String(OPTIONS.airportMainGroupName || "").trim();
  if (requested) {
    const hit = selectByName.get(requested);
    if (hit) return hit;
    warn("找不到指定机场主组：" + requested + "，已 fail-closed 为 REJECT。");
    return null;
  }

  // 2. 精确匹配常见白名单
  const whitelist = Array.isArray(OPTIONS.knownAirportMainGroups)
    ? new Set(OPTIONS.knownAirportMainGroups.map((s) => String(s).trim()).filter(Boolean))
    : new Set();
  const matched = selectGroups.filter((g) => whitelist.has(g.name));
  if (matched.length === 1) return matched[0];
  if (matched.length > 1) {
    if (OPTIONS.strictAirportWhitelist) {
      warn("检测到多个白名单机场组，严格模式下已 fail-closed 为 REJECT。");
      return null;
    }
    return matched[0];
  }

  if (OPTIONS.strictAirportWhitelist) {
    warn("未命中已知机场主组白名单，严格模式下已 fail-closed 为 REJECT。");
    return null;
  }

  // 3. 反查原订阅最后一条 MATCH / FINAL 规则指向的 select 组（排除 DIRECT / REJECT / 漏网之鱼）
  const unsafeMatchGroupRegex = /(漏网|Final|故障|直连|国内|广告|拦截|测速|自动)/i;
  if (Array.isArray(rules)) {
    for (let i = rules.length - 1; i >= 0; i--) {
      if (typeof rules[i] !== "string") continue;
      const parts = rules[i].split(",").map((x) => x.trim());
      if (!/^(MATCH|FINAL)$/i.test(parts[0])) continue;
      const candidate = selectByName.get(parts[1]);
      if (
        candidate &&
        !unsafeMatchGroupRegex.test(candidate.name) &&
        (!Array.isArray(candidate.proxies) || !["DIRECT", "REJECT", "PASS"].includes(candidate.proxies[0]))
      ) {
        return candidate;
      }
      break;
    }
  }

  // 4. 通用启发式识别（仅非严格模式启用）：跳过常见子应用、广告、直连与漏网分组
  const subAppRegex = /(AI|OpenAI|ChatGPT|Claude|Gemini|Netflix|Disney|YouTube|Spotify|Telegram|Apple|Microsoft|Google|Bilibili|TikTok|PayPal|Steam|Bahamut|广告|拦截|直连|国内|漏网|Final|故障|测速|自动)/i;
  const fallback = selectGroups.find(
    (g) =>
      !subAppRegex.test(g.name) &&
      (!Array.isArray(g.proxies) || !["DIRECT", "REJECT", "PASS"].includes(g.proxies[0]))
  );
  if (fallback) return fallback;

  warn("未能自动识别机场主组，请在 OPTIONS.airportMainGroupName 手动填入你的机场主分组名。");
  return null;
}

function makeResidentialProxy(cfg) {
  const p = { ...cfg, "dialer-proxy": GROUP.MAIN };
  if (String(p.type).toLowerCase() === "socks5") {
    p.udp = Boolean(cfg.udp);
  } else {
    delete p.udp;
  }
  if (!String(p.username || "").trim()) delete p.username;
  if (!String(p.password || "").trim()) delete p.password;
  return p;
}

function patchAndRewriteAirportRules(rules) {
  let foundCatchAll = false;
  const out = [];
  for (let i = 0; i < rules.length; i++) {
    let rule = rules[i];
    if (typeof rule !== "string") {
      out.push(rule);
      continue;
    }

    // 重写最终兜底 MATCH / FINAL 为自建主线路选择
    if (/^(MATCH|FINAL),/i.test(rule)) {
      const parts = rule.split(",");
      parts[1] = GROUP.MAIN;
      out.push(parts.join(","));
      foundCatchAll = true;
      continue;
    }

    // 给机场缺失 no-resolve 的 IP-CIDR / IP-CIDR6 统一补齐 no-resolve，避免 Fake-IP 下提前触发 DNS 解析
    if (OPTIONS.patchAirportIpNoResolve && /^IP-CIDR6?,/i.test(rule) && !/,no-resolve$/i.test(rule)) {
      rule = rule + ",no-resolve";
    }

    out.push(rule);
  }
  if (!foundCatchAll) out.push("MATCH," + GROUP.MAIN);
  return out;
}

function formatMatcher(item, target) {
  return item.match + "," + target + (item.noResolve ? ",no-resolve" : "");
}

function main(config) {
  if (!config || typeof config !== "object") return config;

  // 空配置保护
  const hasNodes =
    (Array.isArray(config.proxies) && config.proxies.length > 0) ||
    (config["proxy-providers"] && Object.keys(config["proxy-providers"]).length > 0);
  if (!hasNodes) return config;

  if (!Array.isArray(config.proxies)) config.proxies = [];
  if (!Array.isArray(config["proxy-groups"])) config["proxy-groups"] = [];
  if (!Array.isArray(config.rules)) config.rules = [];
  if (!config["sub-rules"] || typeof config["sub-rules"] !== "object") config["sub-rules"] = {};

  config.ipv6 = true;

  // 幂等清理：仅清理本脚本自管的节点、策略组和 sub-rules，绝不破坏机场原分组
  const managedProxyNames = new Set([SELF_VPS.name, "TW-住宅", "UK-住宅", "JP-住宅", "US-住宅"]);
  config.proxies = config.proxies.filter((p) => p && !managedProxyNames.has(p.name));

  const managedGroupNames = new Set([GROUP.MAIN, GROUP.RESIDENTIAL, GROUP.APPLE, GROUP.TELEGRAM]);
  config["proxy-groups"] = config["proxy-groups"].filter((g) => g && !managedGroupNames.has(g.name));

  delete config["sub-rules"][SUBRULE.AI_UDP];
  delete config["sub-rules"][SUBRULE.SOCIAL_UDP];

  // 1. 识别机场主节点 select 组
  const airportGroup = detectAirportMainGroup(config["proxy-groups"], config.rules);

  // 2. 注入已配置的自建 VPS 与住宅代理节点
  const hasSelfVps = isSelfVpsConfigured(SELF_VPS);
  if (hasSelfVps) config.proxies.push({ ...SELF_VPS });

  const residentialNames = [];
  for (let i = 0; i < OPTIONS.residentialOrder.length; i++) {
    const key = OPTIONS.residentialOrder[i];
    const cfg = RESIDENTIAL[key];
    if (!isResidentialConfigured(cfg)) continue;
    const proxy = makeResidentialProxy(cfg);
    config.proxies.push(proxy);
    residentialNames.push(proxy.name);
  }

  // 3. 隔离保护：对机场所有含 include-all 的分组排除本脚本注入节点，防止循环与误耗家宽
  const injectedPattern = "^(" + Array.from(managedProxyNames).map(escapeRegex).join("|") + ")$";
  for (let i = 0; i < config["proxy-groups"].length; i++) {
    const g = config["proxy-groups"][i];
    if (g && (g["include-all"] || g["include-all-proxies"])) {
      const existing = String(g["exclude-filter"] || "").trim();
      if (!existing) {
        g["exclude-filter"] = injectedPattern;
      } else if (existing.indexOf(injectedPattern) === -1) {
        g["exclude-filter"] = "(" + existing + ")|(" + injectedPattern + ")";
      }
    }
  }

  // 4. 构建自建策略组
  const mainOptions = [];
  if (hasSelfVps) mainOptions.push(SELF_VPS.name);
  if (airportGroup) mainOptions.push(airportGroup.name);
  else mainOptions.push("REJECT");

  const mainGroup = {
    name: GROUP.MAIN,
    type: "select",
    proxies: mainOptions
  };

  let residentialOptions = residentialNames.slice();
  if (residentialOptions.length === 0) {
    // 无家宽时：新手模式默认回退主线路开箱即用；严格模式 REJECT
    residentialOptions = OPTIONS.residentialFailClosed ? ["REJECT"] : [GROUP.MAIN, "REJECT"];
  } else {
    if (OPTIONS.residentialFailClosed && residentialOptions.length === 1 && residentialOptions[0] === "US-住宅") {
      residentialOptions.unshift("REJECT");
    } else if (!OPTIONS.residentialFailClosed) {
      residentialOptions.push(GROUP.MAIN);
    }
  }

  const residentialGroup = {
    name: GROUP.RESIDENTIAL,
    type: "select",
    proxies: residentialOptions
  };

  const newGroups = [mainGroup, residentialGroup];

  // Apple 外区服务策略组：自动优先筛选美/英/加/澳机场节点（适配 Apple News 地区限制且不耗家宽）
  if (OPTIONS.enableAppleOverseasGroup) {
    const usRegex = /🇺🇸|美国|美西|美东|洛杉矶|硅谷|西雅图|圣何塞|凤凰城|纽约|达拉斯|芝加哥|弗吉尼亚|United\s*States|USA|\bUS\b/i;
    const ukCaAuRegex = /🇬🇧|英国|伦敦|United\s*Kingdom|\bUK\b|🇨🇦|加拿大|多伦多|温哥华|Canada|\bCA\b|🇦🇺|澳大利亚|澳洲|悉尼|墨尔本|Australia|\bAU\b/i;
    const infoNodeRegex = /剩余|流量|到期|过期|官网|套餐|重置|网址|公告|群组|邀请/i;
    const usNodes = [];
    const otherAppleRegionNodes = [];

    for (let i = 0; i < config.proxies.length; i++) {
      const p = config.proxies[i];
      if (!p || !p.name || managedProxyNames.has(p.name) || infoNodeRegex.test(p.name)) continue;
      if (usRegex.test(p.name)) {
        if (usNodes.indexOf(p.name) === -1) usNodes.push(p.name);
      } else if (ukCaAuRegex.test(p.name)) {
        if (otherAppleRegionNodes.indexOf(p.name) === -1) otherAppleRegionNodes.push(p.name);
      }
    }

    const appleOptions = usNodes.concat(otherAppleRegionNodes, [GROUP.MAIN, GROUP.RESIDENTIAL]);
    newGroups.push({
      name: GROUP.APPLE,
      type: "select",
      proxies: appleOptions
    });
  }

  // Telegram 独立策略组：默认走主线路（视频零耗家宽），面板随时一键切住宅
  newGroups.push({
    name: GROUP.TELEGRAM,
    type: "select",
    proxies: OPTIONS.routeTelegramToResidential
      ? [GROUP.RESIDENTIAL, GROUP.MAIN]
      : [GROUP.MAIN, GROUP.RESIDENTIAL]
  });

  config["proxy-groups"].unshift.apply(config["proxy-groups"], newGroups);

  // 5. 全场景 AI 域名清单（网页 + 桌面客户端 + 终端 CLI Agent）
  const aiMatchers = [
    // OpenAI / ChatGPT / Codex / Sora
    { match: "DOMAIN-SUFFIX,openai.com" },
    { match: "DOMAIN-SUFFIX,chatgpt.com" },
    { match: "DOMAIN-SUFFIX,chat.com" },
    { match: "DOMAIN-SUFFIX,oaistatic.com" },
    { match: "DOMAIN-SUFFIX,oaiusercontent.com" },
    { match: "DOMAIN-SUFFIX,sora.com" },
    { match: "DOMAIN,openai.auth0.com" },

    // Anthropic / Claude / Claude Code / MCP 及官方周边精确域 + IPv4 段
    { match: "DOMAIN-SUFFIX,anthropic.com" },
    { match: "DOMAIN-SUFFIX,claude.ai" },
    { match: "DOMAIN-SUFFIX,claude.com" },
    { match: "DOMAIN-SUFFIX,clau.de" },
    { match: "DOMAIN-SUFFIX,claude.app" },
    { match: "DOMAIN-SUFFIX,claude.dev" },
    { match: "DOMAIN-SUFFIX,claude.site" },
    { match: "DOMAIN-SUFFIX,claude.new" },
    { match: "DOMAIN-SUFFIX,claudeacademy.com" },
    { match: "DOMAIN-SUFFIX,claudepages.dev" },
    { match: "DOMAIN-SUFFIX,claudestudio.com" },
    { match: "DOMAIN-SUFFIX,ant.dev" },
    { match: "DOMAIN-SUFFIX,anthropic.team" },
    { match: "DOMAIN-SUFFIX,antspace.dev" },
    { match: "DOMAIN-SUFFIX,chatbotclaude.com" },
    { match: "DOMAIN-SUFFIX,modelcontextprotocol.io" },
    { match: "DOMAIN-SUFFIX,claudemcpclient.com" },
    { match: "DOMAIN-SUFFIX,claudemcpcontent.com" },
    { match: "DOMAIN-SUFFIX,claudeusercontent.com" },
    { match: "DOMAIN,servd-anthropic-website.b-cdn.net" },
    { match: "DOMAIN,anthropic.com.cdn.cloudflare.net" },
    { match: "DOMAIN,anthropic-com.ghost.io" },
    { match: "DOMAIN,anthropic.auth0.com" },
    { match: "DOMAIN-SUFFIX,withpersona.com" },
    { match: "DOMAIN-SUFFIX,frompersona.com" },
    { match: "IP-CIDR,160.79.104.0/21", noResolve: true },

    // Google Gemini / AI Studio / NotebookLM / Antigravity / Cloud Code
    { match: "DOMAIN-SUFFIX,gemini.google.com" },
    { match: "DOMAIN-SUFFIX,bard.google.com" },
    { match: "DOMAIN-SUFFIX,aistudio.google.com" },
    { match: "DOMAIN-SUFFIX,makersuite.google.com" },
    { match: "DOMAIN-SUFFIX,notebooklm.google.com" },
    { match: "DOMAIN-SUFFIX,notebooklm.google" },
    { match: "DOMAIN-SUFFIX,generativelanguage.googleapis.com" },
    { match: "DOMAIN-SUFFIX,aiplatform.googleapis.com" },
    { match: "DOMAIN-SUFFIX,cloudaicompanion.googleapis.com" },
    { match: "DOMAIN-SUFFIX,alkalimakersuite-pa.clients6.google.com" },
    { match: "DOMAIN-SUFFIX,proactivebackend-pa.googleapis.com" },
    { match: "DOMAIN-SUFFIX,deepmind.com" },
    { match: "DOMAIN-SUFFIX,deepmind.google" },
    { match: "DOMAIN-SUFFIX,antigravity.google" },
    { match: "DOMAIN-SUFFIX,antigravity.google.com" },
    { match: "DOMAIN-KEYWORD,cloudcode-pa" },

    // Perplexity / xAI / AI IDE & Agent 工具
    { match: "DOMAIN-SUFFIX,perplexity.ai" },
    { match: "DOMAIN-SUFFIX,pplx.ai" },
    { match: "DOMAIN-SUFFIX,x.ai" },
    { match: "DOMAIN-SUFFIX,grok.com" },
    { match: "DOMAIN-SUFFIX,openrouter.ai" },
    { match: "DOMAIN-SUFFIX,groq.com" },
    { match: "DOMAIN-SUFFIX,together.ai" },
    { match: "DOMAIN-SUFFIX,fireworks.ai" },
    { match: "DOMAIN-SUFFIX,mistral.ai" },
    { match: "DOMAIN-SUFFIX,poe.com" },
    { match: "DOMAIN-SUFFIX,cursor.sh" },
    { match: "DOMAIN-SUFFIX,cursor.com" },
    { match: "DOMAIN-SUFFIX,cursorapi.com" },
    { match: "DOMAIN-SUFFIX,cursor-cdn.com" },
    { match: "DOMAIN-SUFFIX,windsurf.com" },
    { match: "DOMAIN-SUFFIX,codeium.com" },
    { match: "DOMAIN-SUFFIX,copilot.microsoft.com" },
    { match: "DOMAIN-SUFFIX,githubcopilot.com" },
    { match: "DOMAIN,copilot-proxy.githubusercontent.com" },
    { match: "DOMAIN-SUFFIX,kiro.dev" },
    { match: "DOMAIN-SUFFIX,augmentcode.com" },
    { match: "DOMAIN-SUFFIX,devin.ai" },
    { match: "DOMAIN-SUFFIX,manus.im" },
    { match: "DOMAIN-SUFFIX,trae.ai" }
  ];

  if (OPTIONS.routeGoogleAuth) {
    aiMatchers.push(
      { match: "DOMAIN,accounts.google.com" },
      { match: "DOMAIN,oauth2.googleapis.com" },
      { match: "DOMAIN,securetoken.googleapis.com" },
      { match: "DOMAIN,identitytoolkit.googleapis.com" }
    );
  }

  if (OPTIONS.routeClaudePaymentAndCaptcha) {
    aiMatchers.push(
      // 验证码 / 人机盾（注册、过盾、防反复验证）
      { match: "DOMAIN-SUFFIX,challenges.cloudflare.com" },
      { match: "DOMAIN-SUFFIX,hcaptcha.com" },
      { match: "DOMAIN-SUFFIX,recaptcha.net" },
      // 支付与 KYC（绑卡订阅 Pro / Max）
      { match: "DOMAIN-SUFFIX,stripe.com" },
      { match: "DOMAIN-SUFFIX,stripe.network" },
      { match: "DOMAIN-SUFFIX,stripecdn.com" },
      { match: "DOMAIN,r.stripe.com" },
      { match: "DOMAIN-SUFFIX,yoti.com" },
      // 风控与遥测同源一致化
      { match: "DOMAIN-SUFFIX,statsigapi.net" },
      { match: "DOMAIN-SUFFIX,siftscience.com" },
      { match: "DOMAIN-SUFFIX,usefathom.com" },
      { match: "DOMAIN-SUFFIX,intercom.io" },
      { match: "DOMAIN-SUFFIX,intercomcdn.com" },
      { match: "DOMAIN-SUFFIX,intercomassets.com" },
      { match: "DOMAIN-SUFFIX,intercom-messenger.com" },
      { match: "DOMAIN-SUFFIX,us5.datadoghq.com" },
      { match: "DOMAIN-SUFFIX,browser-intake-us5-datadoghq.com" },
      { match: "DOMAIN-SUFFIX,us.sentry.io" }
    );
  }

  // 6. 海外高风控社交平台（走住宅出口）
  const socialMatchers = [
    { match: "DOMAIN-SUFFIX,x.com" },
    { match: "DOMAIN-SUFFIX,twitter.com" },
    { match: "DOMAIN-SUFFIX,t.co" },
    { match: "DOMAIN-SUFFIX,twimg.com" },
    { match: "DOMAIN-SUFFIX,facebook.com" },
    { match: "DOMAIN-SUFFIX,fb.com" },
    { match: "DOMAIN-SUFFIX,fb.me" },
    { match: "DOMAIN-SUFFIX,fbcdn.net" },
    { match: "DOMAIN-SUFFIX,fbsbx.com" },
    { match: "DOMAIN-SUFFIX,messenger.com" },
    { match: "DOMAIN-SUFFIX,instagram.com" },
    { match: "DOMAIN-SUFFIX,cdninstagram.com" },
    { match: "DOMAIN-SUFFIX,threads.net" },
    { match: "DOMAIN-SUFFIX,reddit.com" },
    { match: "DOMAIN-SUFFIX,redd.it" },
    { match: "DOMAIN-SUFFIX,redditmedia.com" },
    { match: "DOMAIN-SUFFIX,redditstatic.com" },
    { match: "DOMAIN-SUFFIX,tiktok.com" },
    { match: "DOMAIN-SUFFIX,tiktokv.com" },
    { match: "DOMAIN-SUFFIX,tiktokcdn.com" },
    { match: "DOMAIN-SUFFIX,tiktokcdn-us.com" },
    { match: "DOMAIN-SUFFIX,byteoversea.com" },
    { match: "DOMAIN-SUFFIX,ibytedtos.com" },
    { match: "DOMAIN-SUFFIX,bytefcdn-oversea.com" },
    { match: "DOMAIN-SUFFIX,muscdn.com" },
    { match: "DOMAIN-SUFFIX,discord.com" },
    { match: "DOMAIN-SUFFIX,discord.gg" },
    { match: "DOMAIN-SUFFIX,discordapp.com" },
    { match: "DOMAIN-SUFFIX,discordapp.net" },
    { match: "DOMAIN-SUFFIX,discord.media" },
    { match: "DOMAIN-SUFFIX,discordcdn.com" }
  ];

  // 6.1 Telegram 独立清单（域名 + 官方全量 IPv4/IPv6 CIDR）
  const telegramMatchers = [
    { match: "DOMAIN-SUFFIX,telegram.org" },
    { match: "DOMAIN-SUFFIX,t.me" },
    { match: "DOMAIN-SUFFIX,telegram.me" },
    { match: "DOMAIN-SUFFIX,telegram.dog" },
    { match: "DOMAIN-SUFFIX,telegra.ph" },
    { match: "DOMAIN-SUFFIX,telegram-cdn.org" },
    { match: "DOMAIN-SUFFIX,telesco.pe" },
    { match: "DOMAIN-SUFFIX,graph.org" },
    { match: "IP-CIDR,91.108.56.0/22", noResolve: true },
    { match: "IP-CIDR,91.108.4.0/22", noResolve: true },
    { match: "IP-CIDR,91.108.8.0/22", noResolve: true },
    { match: "IP-CIDR,91.108.16.0/22", noResolve: true },
    { match: "IP-CIDR,91.108.12.0/22", noResolve: true },
    { match: "IP-CIDR,149.154.160.0/20", noResolve: true },
    { match: "IP-CIDR,91.105.192.0/23", noResolve: true },
    { match: "IP-CIDR,91.108.20.0/22", noResolve: true },
    { match: "IP-CIDR,185.76.151.0/24", noResolve: true },
    { match: "IP-CIDR6,2001:b28:f23d::/48", noResolve: true },
    { match: "IP-CIDR6,2001:b28:f23f::/48", noResolve: true },
    { match: "IP-CIDR6,2001:67c:4e8::/48", noResolve: true },
    { match: "IP-CIDR6,2001:b28:f23c::/48", noResolve: true },
    { match: "IP-CIDR6,2a0a:f280::/32", noResolve: true }
  ];

  // 6.2 Apple 外区服务清单（29 条核心域名）
  const appleOverseasMatchers = [
    { match: "DOMAIN,gspe1-ssl.ls.apple.com" },
    { match: "DOMAIN,configuration.ls.apple.com" },
    { match: "DOMAIN-SUFFIX,ls.apple.com" },
    { match: "DOMAIN-SUFFIX,apple-mapkit.com" },
    { match: "DOMAIN-SUFFIX,news-edge.apple.com" },
    { match: "DOMAIN-SUFFIX,news-events.apple.com" },
    { match: "DOMAIN-SUFFIX,news-client.apple.com" },
    { match: "DOMAIN-SUFFIX,news-assets.apple.com" },
    { match: "DOMAIN-SUFFIX,news-client-search.apple.com" },
    { match: "DOMAIN-SUFFIX,news-data.apple.com" },
    { match: "DOMAIN-SUFFIX,news-sports-events.apple.com" },
    { match: "DOMAIN-SUFFIX,newsletter-edge.apple.com" },
    { match: "DOMAIN-SUFFIX,iadsdk.apple.com" },
    { match: "DOMAIN-SUFFIX,iadsdk.apple.com.akadns.net" },
    { match: "DOMAIN-SUFFIX,apple.news" },
    { match: "DOMAIN-SUFFIX,gateway.icloud.com" },
    { match: "DOMAIN-SUFFIX,fe2.apple-dns.net" },
    { match: "DOMAIN-SUFFIX,bag.itunes.apple.com" },
    { match: "DOMAIN-SUFFIX,amp-api.itunes.apple.com" },
    { match: "DOMAIN-SUFFIX,tv.apple.com" },
    { match: "DOMAIN-SUFFIX,uts-api.itunes.apple.com" },
    { match: "DOMAIN-SUFFIX,books.apple.com" },
    { match: "DOMAIN-SUFFIX,podcasts.apple.com" },
    { match: "DOMAIN-SUFFIX,guzzoni.apple.com" },
    { match: "DOMAIN-SUFFIX,smoot.apple.com" },
    { match: "DOMAIN-SUFFIX,apple-relay.apple.com" },
    { match: "DOMAIN-SUFFIX,apple-relay.cloudflare.com" },
    { match: "DOMAIN-SUFFIX,apple-relay.fastly-edge.com" },
    { match: "DOMAIN-SUFFIX,apple-cloudkit.com" }
  ];

  // 7. 已配置住宅代理时，使用 SUB-RULE 拦截 AI/社交 UDP 防回落泄漏
  const shouldBlockAiSocialUdp = OPTIONS.blockRecognizedAiSocialUdp && residentialNames.length > 0;
  if (shouldBlockAiSocialUdp) {
    config["sub-rules"][SUBRULE.AI_UDP] = aiMatchers.map((item) => formatMatcher(item, "REJECT"));
    const socialUdpList = OPTIONS.blockTelegramUdp
      ? socialMatchers.concat(telegramMatchers)
      : socialMatchers;
    config["sub-rules"][SUBRULE.SOCIAL_UDP] = socialUdpList.map((item) => formatMatcher(item, "REJECT"));
  }

  // 8. 前置规则组装
  const localRules = [
    "DOMAIN-SUFFIX,lan,DIRECT",
    "DOMAIN-SUFFIX,local,DIRECT",
    "DOMAIN-SUFFIX,localhost,DIRECT",
    "DOMAIN-SUFFIX,localdomain,DIRECT",
    "DOMAIN-SUFFIX,home.arpa,DIRECT",
    "IP-CIDR,10.0.0.0/8,DIRECT,no-resolve",
    "IP-CIDR,172.16.0.0/12,DIRECT,no-resolve",
    "IP-CIDR,192.168.0.0/16,DIRECT,no-resolve",
    "IP-CIDR,127.0.0.0/8,DIRECT,no-resolve",
    "IP-CIDR,169.254.0.0/16,DIRECT,no-resolve",
    "IP-CIDR6,::1/128,DIRECT,no-resolve",
    "IP-CIDR6,fc00::/7,DIRECT,no-resolve",
    "IP-CIDR6,fe80::/10,DIRECT,no-resolve"
  ];

  const domesticCreatorRules = OPTIONS.directDomesticCreatorPlatforms
    ? [
        // 头条号 / 字节系创作后台及静态资源
        "DOMAIN-SUFFIX,toutiao.com,DIRECT",
        "DOMAIN-SUFFIX,toutiaoapi.com,DIRECT",
        "DOMAIN-SUFFIX,toutiaostatic.com,DIRECT",
        "DOMAIN-SUFFIX,toutiaocdn.com,DIRECT",
        "DOMAIN-SUFFIX,toutiaoimg.com,DIRECT",
        "DOMAIN-SUFFIX,snssdk.com,DIRECT",
        "DOMAIN-SUFFIX,bytedance.com,DIRECT",
        "DOMAIN-SUFFIX,byted-static.com,DIRECT",
        "DOMAIN-SUFFIX,byteimg.com,DIRECT",
        "DOMAIN-SUFFIX,bytegoofy.com,DIRECT",
        "DOMAIN-SUFFIX,bytescm.com,DIRECT",
        "DOMAIN-SUFFIX,bytetos.com,DIRECT",
        "DOMAIN-SUFFIX,ibytedapm.com,DIRECT",
        "DOMAIN-SUFFIX,zjbyte.com,DIRECT",
        "DOMAIN-SUFFIX,zijieapi.com,DIRECT",
        "DOMAIN-SUFFIX,pstatp.com,DIRECT",
        "DOMAIN-SUFFIX,ixigua.com,DIRECT",
        "DOMAIN-SUFFIX,douyin.com,DIRECT",
        // 小红书创作中心及风控验证资源
        "DOMAIN-SUFFIX,xiaohongshu.com,DIRECT",
        "DOMAIN-SUFFIX,xiaohongshu.net,DIRECT",
        "DOMAIN-SUFFIX,xhscdn.com,DIRECT",
        "DOMAIN-SUFFIX,xhscdn.net,DIRECT",
        "DOMAIN-SUFFIX,fengkongcloud.com,DIRECT"
      ]
    : [];

  const securityRules = [];
  if (OPTIONS.blockBrowserStun) {
    const browserNames = Array.isArray(OPTIONS.browserProcessNames)
      ? OPTIONS.browserProcessNames.filter(Boolean)
      : [];
    const portsOrDomain = "(OR,((DST-PORT,3478),(DST-PORT,5349),(DST-PORT,19302),(DOMAIN-KEYWORD,stun)))";
    if (browserNames.length > 0) {
      const procRules = browserNames.map((name) => "(PROCESS-NAME," + name + ")");
      const processExpr = procRules.length === 1 ? procRules[0] : "(OR,(" + procRules.join(",") + "))";
      securityRules.push("AND,((NETWORK,udp)," + portsOrDomain + "," + processExpr + "),REJECT");
    }
  }

  if (OPTIONS.blockAnthropicIpv6 && residentialNames.length > 0) {
    securityRules.push("IP-CIDR6,2607:6bc0::/32,REJECT,no-resolve");
  }

  if (shouldBlockAiSocialUdp) {
    securityRules.push("SUB-RULE,(NETWORK,udp)," + SUBRULE.AI_UDP);
    securityRules.push("SUB-RULE,(NETWORK,udp)," + SUBRULE.SOCIAL_UDP);
  }

  const specialRules = localRules.concat(domesticCreatorRules, securityRules);
  for (let i = 0; i < aiMatchers.length; i++) specialRules.push(formatMatcher(aiMatchers[i], GROUP.RESIDENTIAL));
  for (let i = 0; i < socialMatchers.length; i++) specialRules.push(formatMatcher(socialMatchers[i], GROUP.RESIDENTIAL));
  for (let i = 0; i < telegramMatchers.length; i++) specialRules.push(formatMatcher(telegramMatchers[i], GROUP.TELEGRAM));
  if (OPTIONS.enableAppleOverseasGroup) {
    for (let i = 0; i < appleOverseasMatchers.length; i++) {
      specialRules.push(formatMatcher(appleOverseasMatchers[i], GROUP.APPLE));
    }
  }

  // 幂等去重：先补全机场规则 no-resolve 与重写 MATCH，再剔除与前置规则重复项
  const managedRuleSet = new Set(specialRules);
  const patchedAirportRules = patchAndRewriteAirportRules(config.rules);
  const preservedAirportRules = patchedAirportRules.filter((rule) => typeof rule !== "string" || !managedRuleSet.has(rule));
  config.rules = specialRules.concat(preservedAirportRules);

  return config;
}
