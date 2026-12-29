# Clash Verge Rev (Mihomo) 全能实战手册：零 DNS 泄漏、TUN 满速、AI 家宽链式代理与 Mac 外区生态一站式配置

> **版本**：v1.3.3 公开分享版（已全面脱敏，可直接照抄落地）  
> **适用客户端**：Clash Verge Rev（内核 `verge-mihomo` / Mihomo）  
> **适用系统**：macOS（重点优化，涵盖 Mac 外区服务）& Windows / Linux 通用  
> **目标效果**：换任意机场免改脚本 · 零 DNS/WebRTC 泄漏 · 300M 宽带 TUN 满速 · AI/社交双跳住宅代理 · Telegram 大视频零耗家宽 · 国内创作者后台不风控 · Mac 外区服务开箱可用

> **在线交互式配置生成器 & 实时体检台**：👉 **[点击打开网页版工具（支持 Clash Verge Rev / Clash Party / FlClash / Clash Mi / 小火箭 / Surge / Loon）](https://notprolab.github.io/clash-verge-ai-chain/)**  
> 纯浏览器本地生成（零上传），支持多国住宅、苹果移动端 **Clash Mi** 完整 YAML 一键导出，内置出口对比与 WebRTC 实时检测。

> **快速获取配置文件**：直接打开或下载本仓库根目录下的 [`Merge.yaml`](./Merge.yaml)（全局覆写配置）与 [`Script.js`](./Script.js)（全局扩展脚本），即可对照下方手册一步步落地。

---

## 目录

1. [这套方案解决什么问题？（架构全景）](#1-这套方案解决什么问题架构全景)
2. [前置准备与 Clash Verge Rev 基础设置](#2-前置准备与-clash-verge-rev-基础设置)
3. [核心配置一：全局覆写配置（`Merge.yaml`）](#3-核心配置一全局覆写配置mergeyaml)
4. [核心配置二：全局扩展脚本（`Script.js`）](#4-核心配置二全局扩展脚本scriptjs)
5. [策略组使用说明与家宽代理选购避坑](#5-策略组使用说明与家宽代理选购避坑)
6. [全场景 AI 工具接入指南（网页 + 桌面端 + 终端 CLI Agent）](#6-全场景-ai-工具接入指南网页--桌面端--终端-cli-agent)
7. [Mac 外区生态专项配置（Apple News / 国际版地图 / TV+ / 聚焦与天气）](#7-mac-外区生态专项配置apple-news--国际版地图--tv--聚焦与天气)
8. [上线 7 步验收清单（确保零泄漏 + 满速）](#8-上线-7-步验收清单确保零泄漏--满速)
9. [高频踩坑与排错指南（FAQ 速查）](#9-高频踩坑与排错指南faq-速查)

---

## 1. 这套方案解决什么问题？（架构全景）

大多数人用 Clash 时都会反复遇到以下痛点：
- **DNS 泄漏**：机场自带「国内 `nameserver` + 海外 `fallback`」并发解析，一测就报中国 DNS 泄漏。
- **开 TUN 网速暴跌**：macOS 默认/误配 `mtu: 1500`，叠加机场规则缺少 `no-resolve`，导致国内站绕路海外解析、测速从 200M 跌到个位数。
- **AI 封号 / 降智**：Claude、ChatGPT、Gemini、Cursor、Antigravity 等对万人骑机场机房 IP 极度敏感，但把全机流量都走家宽又太贵、看视频流量扛不住。
- **换机场就要重配规则**：规则写死在单个订阅里，换个机场就全失效。
- **国内创作平台打不开 / 异地风控**：头条号、小红书创作中心偶尔被机场漏判走海外，直接转圈或触发风控。
- **Mac 外区服务失效**：Apple News 提示 `Feed Unavailable`、地图变高德国内服、TV+ 无法加载。

### 整体流量分流架构

```mermaid
flowchart LR
    App["本机所有流量<br/>(浏览器 / 桌面端 / CLI 终端)"] --> TUN["Clash Verge Rev<br/>纯 TUN 模式 (MTU 9000)"]

    TUN -->|"局域网 / 私网 IP"| DirectLAN["DIRECT 直连<br/>(系统内网 DNS)"]
    TUN -->|"国内创作平台 / 国内站点"| DirectCN["DIRECT 直连<br/>(国内加密 DoH 223/1.12)"]
    TUN -->|"浏览器 WebRTC STUN<br/>及 AI/社交 UDP"| Block["REJECT 拦截<br/>(防真实 IP 与出口泄漏)"]
    TUN -->|"AI 平台 / 桌面与 CLI Agent<br/>& 社交平台 (X/Meta/Reddit/TikTok/Discord)"| ResGroup["自建住宅出口选择<br/>(TW/UK/JP/US 住宅)"]
    ResGroup -->|"dialer-proxy 第一跳"| MainGroup["自建主线路选择<br/>(自建 VPS / 机场主组)"]
    TUN -->|"Telegram 域名 + 官方 CIDR"| TGGroup["自建Telegram选择<br/>(默认主线路省流量，可一键切家宽)"]
    TGGroup --> MainGroup
    TUN -->|"Apple 外区 29 条核心域名"| AppleGroup["自建Apple外区<br/>(自动优先美/英/加/澳机场节点)"]
    TUN -->|"其余海外流量 / 兜底 MATCH"| MainGroup
```

### 设计原则（轻量化 + 零污染）
1. **机场继续管日常分流**：不推翻机场原有的国内外分流、广告拦截和流媒体规则，只做最小化增强。
2. **全局生效，换机场免改配置**：所有规则写在「全局覆写」和「全局扩展脚本」里，切任意机场自动适配。
3. **无家宽也能开箱即用**：没买住宅代理前保持占位符不动即可正常上网；买好填入 IP/账号保存后，AI 与社交自动升级为「订阅节点 → 住宅落地」双跳链式代理。
4. **全程加密 DNS，零明文回退**：公网 DNS 全部使用 IP 字面量 DoH（HTTPS 加密），彻底清空 `fallback: []`，兼顾 **0 DNS 泄漏** 与 **国内 CDN 满速**。

---

## 2. 前置准备与 Clash Verge Rev 基础设置

### 2.1 客户端与内核要求
- 安装最新版 **Clash Verge Rev**（内核默认即为 **Mihomo / `verge-mihomo`**）。
- 导入至少一个正常可用的机场订阅（先在「订阅」页点选激活）。

### 2.2 GUI 必调设置（按顺序逐项核对）

打开 Clash Verge Rev → 左侧 **「设置」**：

| 设置项 | 推荐值 | 原因说明 |
| :--- | :--- | :--- |
| **代理模式**（顶部/侧栏） | **规则（Rule）** | 切勿开「全局（Global）」，否则国内网站强行绕海外必打不开 |
| **TUN（虚拟网卡）模式** | **开启** | 唯一能 100% 接管终端 CLI Agent（Claude Code / Codex / Gemini CLI）、桌面客户端和 Apple 系统进程的方式（首次开启需授权服务模式） |
| **系统代理（System Proxy）** | **关闭** | 开启纯 TUN 后无需再开系统代理，避免双重代理冲突和部分软件异常 |
| **TUN 设置 → MTU** | **`9000`**（macOS） | **提速关键！** macOS `utun` 设为 `1500` 会引发严重拆包与吞吐坍塌；Windows 可保持默认或留空 |
| **TUN 设置 → 严格路由（Strict Route）** | **开启** | 防止应用绕过 TUN 直连，堵住路由层泄漏 |
| **TUN 设置 → DNS 劫持** | `any:53`、`tcp://any:53` | 接管传统 TCP/UDP 53 端口 DNS 请求 |
| **Clash 设置 → IPv6** | **开启** | 配合 DNS `ipv6: true` 与 IPv6 VPS 正常通信 |
| **Clash 设置 → DNS 覆写** | **⚠️ 必须关闭！** | **极易踩坑！** 开启 GUI 的「DNS 覆写」会与下文全局覆写 `Merge.yaml` 冲突，混入旧 `fallback` 导致 DNS 泄漏 |

> [!TIP]
> **浏览器端配合（防 DoH 绕过与 WebRTC 泄漏）**：建议在 Chrome / Edge / Arc / Brave 设置中关闭浏览器自带的 **「使用安全 DNS（Secure DNS）」**，让所有 DNS 统一交由 Clash TUN 劫持分流，避免浏览器绕过规则直连外部 DoH。

---

## 3. 核心配置一：全局覆写配置（`Merge.yaml`）

### 3.1 操作步骤
1. 打开 Clash Verge Rev，点击左侧 **「订阅」**。
2. 在页面下方（或全局扩展区域）找到 **「全局扩展配置」（Global Extend Config / `Merge.yaml`）**。
3. 右键选择 **「编辑文件」**，清空原有内容，完整粘贴下方 YAML 代码并 **保存**。

### 3.2 完整可复制代码（v1.3.2 公开版）

```yaml
# Clash Verge Rev / Mihomo 轻量化全局覆写配置 v1.3.2（公开分享版）
#
# 核心目标：
# 1. macOS TUN 满速（mtu: 9000 + strict-route + DNS 劫持）
# 2. 零 DNS 泄漏（海外走加密 DoH 经自建主线路，清空 fallback: [] 杜绝并发查询泄漏）
# 3. 国内 CDN 不掉速（geosite:cn 与 DIRECT 走国内 IP 字面量加密 DoH）
# 4. 完整兼容 Apple 外区生态（fake-ip-filter 使用 +. 前缀 + Apple 外区域名显式走海外 DoH）
#
# 注意：请在 Clash Verge Rev 设置中【关闭】GUI 自带的“DNS 覆写”开关，避免冲突。

ipv6: true
unified-delay: true
# 必须保持 strict，脚本中的浏览器 WebRTC STUN 拦截依赖 PROCESS-NAME 匹配
find-process-mode: strict

profile:
  store-selected: true
  store-fake-ip: true

tun:
  enable: true
  stack: mixed
  mtu: 9000
  auto-route: true
  strict-route: true
  auto-detect-interface: true
  dns-hijack:
    - any:53
    - tcp://any:53

sniffer:
  enable: true
  force-dns-mapping: true
  parse-pure-ip: true
  # 顶层 false，仅对 HTTP/TLS 启用目标重写；QUIC 不重写，避免破坏 HTTP/3
  override-destination: false
  sniff:
    HTTP:
      ports:
        - 80
        - 8080-8880
      override-destination: true
    TLS:
      ports:
        - 443
        - 8443
      override-destination: true
    QUIC:
      ports:
        - 443
        - 8443
      override-destination: false
  skip-domain:
    - "Mijia Cloud"
    - "+.push.apple.com"
    - "dlg.io.mi.com"
    - "+.cloudflare-ech.com"

dns:
  enable: true
  listen: 127.0.0.1:1053
  # 保留顶层 ipv6: true（兼容纯 IPv6 VPS 拨号），关闭 dns.ipv6 消除无 IPv6 网络下的回退卡顿与双栈泄漏
  ipv6: false
  enhanced-mode: fake-ip
  fake-ip-range: 198.18.0.1/16
  fake-ip-filter-mode: blacklist
  fake-ip-filter:
    # 仅本地域名绕过 Fake-IP（不写宽泛 +.arpa，避免公网 PTR 反查泄漏）
    - "+.lan"
    - "+.local"
    - "+.localhost"
    - "+.localdomain"
    - "+.home.arpa"
    - "localhost"
    # 系统连通性检测与 NTP
    - "+.msftconnecttest.com"
    - "+.msftncsi.com"
    - "+.push.apple.com"
    - "+.pool.ntp.org"
    - "+.ntp.org.cn"
    - "time.*.com"
    - "time.*.gov"
    - "time.*.apple.com"
    - "ntp.*.com"
    # Apple 生态核心域名（使用 +. 前缀匹配多级子域，保障外区服务与 iCloud 稳定）
    - "+.apple.com"
    - "+.aaplimg.com"
    - "+.icloud.com"
    - "+.cdn-apple.com"
    - "+.apple.news"
  prefer-h3: false
  respect-rules: true
  use-hosts: true
  use-system-hosts: true

  # 引导 DNS：必须为 IP 或 IP 字面量 DoH，无需明文解析 DoH 域名
  default-nameserver:
    - "https://223.5.5.5/dns-query#DIRECT"
    - "https://1.12.12.12/dns-query#DIRECT"

  # 仅用于解析机场代理节点自身域名（直连国内加密 DoH，避免解析节点时循环依赖或海外 DoH 超时）
  proxy-server-nameserver:
    - "https://223.5.5.5/dns-query#DIRECT"
    - "https://1.12.12.12/dns-query#DIRECT"

  # 海外/默认 DNS：经「自建主线路选择」加密转发，绝不发往国内 DNS
  nameserver:
    - "https://1.1.1.1/dns-query#自建主线路选择"
    - "https://8.8.8.8/dns-query#自建主线路选择"

  # 清空 fallback！这是杜绝「国内 nameserver + 海外 fallback 并发查询导致 DNS 泄漏」的核心
  fallback: []

  # 精细域名 DNS 分流（越具体优先级越高）
  nameserver-policy:
    # 1. 局域网交由本地系统 DNS（公司/家庭内网域名可按需追加）
    "+.lan,+.local,+.localhost,+.localdomain,+.home.arpa": "system"
    # 2. Apple 外区核心域名显式走海外加密 DoH，避免因 +.apple.com 命中 geosite:cn 误走国内 DNS
    "+.ls.apple.com,+.apple-mapkit.com,+.news-edge.apple.com,+.news-events.apple.com,+.news-client.apple.com,+.news-assets.apple.com,+.news-client-search.apple.com,+.news-data.apple.com,+.news-sports-events.apple.com,+.newsletter-edge.apple.com,+.iadsdk.apple.com,+.iadsdk.apple.com.akadns.net,+.apple.news,+.gateway.icloud.com,+.fe2.apple-dns.net,+.bag.itunes.apple.com,+.amp-api.itunes.apple.com,+.tv.apple.com,+.uts-api.itunes.apple.com,+.books.apple.com,+.podcasts.apple.com,+.guzzoni.apple.com,+.smoot.apple.com,+.apple-relay.apple.com,+.apple-relay.cloudflare.com,+.apple-relay.fastly-edge.com,+.apple-cloudkit.com":
      - "https://1.1.1.1/dns-query#自建主线路选择"
      - "https://8.8.8.8/dns-query#自建主线路选择"
    # 3. 国内域名直接走国内加密 DoH 拿到最优国内 CDN IP，不绕海外、不掉速
    "geosite:cn":
      - "https://223.5.5.5/dns-query#DIRECT"
      - "https://1.12.12.12/dns-query#DIRECT"

  # 命中 DIRECT 直连规则（如头条号、小红书、国内站）走国内加密 DoH 解析
  direct-nameserver:
    - "https://223.5.5.5/dns-query#DIRECT"
    - "https://1.12.12.12/dns-query#DIRECT"
  direct-nameserver-follow-policy: true
```

### 3.3 为什么这样配？（关键原理解读）
- **为什么必须写 `fallback: []`？**  
  在 Mihomo 中，只要同时存在 `nameserver` 和 `fallback`，内核会对所有域名**并发同时查询两边**。如果 `nameserver` 含国内 DNS，即使最终采用海外结果，国内 DNS 已经收到并代查了测试域名，DNS Leak Test 必然报泄漏。本配置反过来让默认 `nameserver` 走海外加密 DoH 并清空 `fallback`，仅通过 `nameserver-policy` 让 `geosite:cn` 走国内加密 DoH，实现真正的零泄漏。
- **为什么 `proxy-server-nameserver` 不用 `1.1.1.1#DIRECT`？**  
  在中国大陆直连 `1.1.1.1` / `8.8.8.8` 的 443 端口经常丢包或被阻断，会导致所有域名型机场节点失联；改用阿里 `223.5.5.5` 与腾讯 `1.12.12.12` 的 IP 字面量 DoH，既全程 HTTPS 加密，又 100% 稳定可达。

---

## 4. 核心配置二：全局扩展脚本（`Script.js`）

### 4.1 操作步骤
1. 在 Clash Verge Rev 左侧 **「订阅」** 页面，找到 **「全局扩展脚本」（Global Extend Script / `Script.js`）**。
2. 右键选择 **「编辑文件」**，清空原有内容，完整粘贴下方代码。
3. **只需按需修改顶部两处**（新手甚至**一字不改**也能直接用）：
   - **机场主组名（可选）**：脚本已自动兼容绝大多数常见机场主组名（如 `节点选择`、`Proxy`、`🚀 节点选择`、`手动切换` 等）及自动识别。如果你的机场主组名非常特殊，看一眼 Clash Verge「代理」页最顶部的机场主分组名，填入 `OPTIONS.airportMainGroupName` 即可。
   - **自建 VPS / 家宽代理（可选）**：没买时保持 `REPLACE_WITH_...` 占位符不动即可；买好后把对应字段替换成真实 IP、端口、账密并保存，脚本会自动启用链式代理。

### 4.2 完整可复制代码（v1.3.3 公开分享版）

```javascript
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
```

---

## 5. 策略组使用说明与家宽代理选购避坑

保存完两份配置并重载订阅后，打开 Clash Verge Rev 左侧 **「代理」**，顶部会出现 **4 个自建策略组**：

| 策略组 | 作用 | 日常推荐选法 |
| :--- | :--- | :--- |
| **`自建主线路选择`** | 日常海外网站、YouTube、下载、兜底流量，以及家宽链式代理的第一跳 | 选你的机场主分组（在机场主分组内挑选低延迟港/日/美节点）；若有自建 VPS 也可切过去 |
| **`自建住宅出口选择`** | AI（ChatGPT/Claude/Gemini/Cursor/Antigravity）与高风控社交（X/Instagram/Reddit/TikTok/Discord） | 填好家宽后默认优先选免费/低成本住宅（如 `TW-住宅`），按需手动切 `JP/UK/US-住宅`；暂未买家宽时自动走主线路 |
| **`自建Apple外区`** | Apple News、国际版地图、TV+、`ls.apple.com` 出口检测 | 脚本会自动把当前机场的**美国节点**排在第一位（其次英/加/澳），不耗家宽流量，开箱即用 |
| **`自建Telegram选择`** | Telegram 全量文字、图片、视频与通话（含官方纯 IP CIDR） | 默认走 **`自建主线路选择`**（刷大量视频零耗家宽、支持语音通话）；仅注册新号/申诉时在面板一键切到 `自建住宅出口选择` |

### 家宽住宅代理选购避坑指南
1. **必买「静态独享住宅（Static Residential / Static ISP）」**：绝对不要买按请求轮换 IP 的动态住宅（每刷一次网页就换 IP，反而极易触发 Claude/OpenAI 风控封号）。
2. **协议越简单越稳**：第一跳机场已经提供外层加密隧道，第二跳（家宽落地）首选标准 **`socks5`** 或 **`http` + `tls: true`**（HTTPS 代理），避免第二跳再套 Hysteria2 / TUIC 造成双重封装断流。
3. **认清 HTTP 代理的 UDP 限制**：HTTP/HTTPS 代理天生不支持 UDP；本脚本在检测到你启用了家宽后，会自动用 `SUB-RULE` 拦截 AI/社交的 UDP（强迫浏览器 QUIC 降级为 TCP，同时杜绝 UDP 回落主线路泄漏）。
4. **固定 Google 登录出口**：脚本默认开启 `routeGoogleAuth: true`，建议尽量固定同一个国家/地区的住宅出口，避免一天内在台/日/英/美之间频繁横跳触发 Google 二次验证。
5. **注册/绑卡订阅 Claude 或频繁弹 Cloudflare 盾**：可在 `Script.js` 中临时把 `OPTIONS.routeClaudePaymentAndCaptcha` 设为 `true`，将 Cloudflare 盾、hCaptcha、reCAPTCHA、Stripe 与 Yoti 临时并入同源住宅出口，平时保持 `false` 省家宽流量；默认开启的 `blockAnthropicIpv6: true` 会在启用住宅代理时自动阻断 Anthropic IPv6 段，避免纯 IPv4 住宅出口卡顿或走漏。

---

## 6. 全场景 AI 工具接入指南（网页 + 桌面端 + 终端 CLI Agent）

### 6.1 为什么终端 Agent 必须开 TUN 模式？
- **浏览器网页（ChatGPT / Claude / Gemini）** 会自动读取系统代理。
- **终端 CLI Agent（`claude`、`codex`、`gemini`）以及 IDE 拉起的后台子进程**，默认**不会**读取 macOS/Windows 的系统代理。只有开启 **Clash TUN 模式**，它们才会 100% 命中上述分流规则。

### 6.2 为什么按「API 域名分流」而不是「进程名一刀切」？
如果按进程名把整个 Cursor / Antigravity / Terminal 都丢进家宽，当你让 Agent 执行 `git clone`、`npm install` 或下载几百 MB 的依赖包时，全都会消耗昂贵的家宽流量且速度变慢。  
本脚本精准匹配模型对话与鉴权域名（如 Antigravity & Gemini CLI 底层私有的 `cloudcode-pa`、`cloudaicompanion.googleapis.com`、`generativelanguage.googleapis.com`，Cursor 的 `cursorapi.com`，Claude Code 的 `anthropic.com`/`claudemcpclient.com`），做到：
- **大模型对话与鉴权** → 走纯净家宽出口（防封号）
- **代码拉取、依赖安装、软件更新** → 走高速主线路 / 国内直连（又快又省流量）

---

## 7. Mac 外区生态专项配置（Apple News / 国际版地图 / TV+ / 聚焦与天气）

想在 Mac 上稳定使用 **Apple News、国际版地图（去高德标）、TV+ 与外区聚焦/天气**，必须同时满足以下 **4 个条件**（缺一不可）：

1. **纯 TUN 模式（关闭系统代理）**：保证终端 `scutil --proxy` 输出全为 `0`，避免苹果系统后台进程走错链路。
2. **Apple 核心域名走美 / 英 / 加 / 澳节点**：
   - 本手册已将 29 条关键域名（含容易漏掉的 `news-client`、`news-sports-events`、`iadsdk.apple.com.akadns.net`、`gateway.icloud.com`、`fe2.apple-dns.net`）全局置顶进 **`自建Apple外区`**。
   - **关键限制**：Apple News **仅支持美 / 英 / 加 / 澳**，如果出口是日本（`JP`）或香港（`HK`），必然显示 `Feed Unavailable`。
3. **系统地区与定位为外区（可保留中文界面）**：
   - 系统地区设为美区（例如 `zh-Hans_US`），并确保系统定位 `countryd` 不为 `CN`（可配合 Mac 外区工具处理，且无需关闭 SIP 即可完成地图/News/天气/TV+）。
4. **App Store 登录美区账号（无需更换主 iCloud！）**：
   - Apple News 弹窗提示 *"This channel isn't currently available in your region"* 时，通常是因为 **App Store** 登着港区或国区账号。只需在 **App Store 左下角** 退出并改登美区 Apple ID，重启 Apple News（`Cmd + Q`）即可。

> [!WARNING]
> **关于更换主 iCloud（云上贵州 → 外区 iCloud+）的风险提示**：
> - 如果你只是想用 Apple News、国际版地图、天气、TV+，**完全不需要换主 iCloud**（仅换 App Store 账号即可）。
> - 主 iCloud 关联照片、钥匙串、备忘录、查找和多设备同步：切勿用买来的成品号当主 iCloud（一旦风控停用数据全丢）；换号前务必做好本地备份。
> - **不要同时开启 iCloud「私密代理」与 Clash TUN**：两者会在底层网络栈冲突或互相绕路，开了 Clash TUN 就无需开私密代理。

---

## 8. 上线 7 步验收清单（确保零泄漏 + 满速）

### 第 0 步：让配置彻底生效（必做！）
> **注意**：在 Clash Verge Rev 中修改全局覆写或全局扩展脚本后，仅点“刷新”有时不会触发重新合并。
1. 点击左侧 **「订阅」**，**先切到任意另一个订阅等 1 秒，再切回你的主力订阅**（或直接重启一次 Clash Verge Rev）。
2. 点击左侧 **「连接」**，点右上角 **「关闭全部连接」**（清掉旧规则残留的长连接）。
3. 浏览器按 `Cmd + Shift + R`（Windows 为 `Ctrl + F5`）强刷页面。

### 逐项 7 步自测

| 步骤 | 测试项 | 验证方法 | 合格标准 |
| :---: | :--- | :--- | :--- |
| **1** | **DNS 零泄漏** | 打开 `https://browserleaks.com/dns` 或 `https://ipleak.net` | 结果中**只出现海外 DNS**（Cloudflare/Google/代理出口侧），**绝不出现**中国大陆运营商或 `223 / 119 / 114` |
| **2** | **WebRTC 零泄漏** | 打开 `https://browserleaks.com/webrtc` | 不暴露本机真实宽带公网 IP |
| **3** | **AI 家宽链式链路** | 打开 ChatGPT / Claude / Gemini，切到 Clash Verge **「连接」** 搜索域名 | 命中 `自建住宅出口选择`，链路显示 **`自建主线路选择 → XX-住宅`**（或你选中的节点） |
| **4** | **Telegram 省流量** | 在 Telegram 下载一个大视频，在 **「连接」** 搜索 `telegram` 或 `91.108` | 命中 `自建Telegram选择`，链路走 **`自建主线路选择`**（不消耗家宽流量） |
| **5** | **国内创作平台直连** | 打开 `https://mp.toutiao.com` 与 `https://creator.xiaohongshu.com` | 秒开无转圈，在「连接」中显示命中 `DIRECT` |
| **6** | **TUN 真实网速** | 打开 YouTube 播 4K/8K 视频（右键「详细统计信息」看 `Connection Speed`）或使用 `https://www.speedtest.cn` | 跑满本地宽带或机场单节点上限（实测 300M 宽带可达 ~299 Mbps） |
| **7** | **Apple 外区出口** | 终端运行：`curl -s https://gspe1-ssl.ls.apple.com/pep/gcc` | 返回 **`US`**（或 `GB`/`CA`/`AU`），彻底退出（`Cmd + Q`）重开 Apple News 加载正常 |

### 8.1 终端 CLI Agent 独立验收（防止浏览器绿了、终端走偏）

浏览器测通**不代表**终端里的 Claude Code / Codex / Gemini CLI 也走对了静态住宅出口——Node.js 进程很容易被 `~/.zshrc` / `~/.bashrc` 中残留的 `HTTPS_PROXY` 环境变量或双栈 IPv6 带偏。配完后建议在终端执行以下一键验收：

```bash
# 1. 检查是否残留旧代理环境变量（纯 TUN 模式下应输出为空；若有请清理 shell 配置）
env | grep -iE 'proxy|no_proxy'

# 2. 核对终端访问 Claude 的实际出口 IP 是否与浏览器一致
curl -s https://claude.ai/cdn-cgi/trace | grep -E 'ip=|loc='

# 3. 核对终端当前出口 ASN 与运营商归属
curl -s https://get.geojs.io/v1/ip/geo.json

# 4. 确认 Fake-IP DNS 已接管（应返回 198.18.x.x，而非本地运营商解析结果）
dig +short api.anthropic.com

# 5. 实测各 AI 端点的 DNS / TCP / TLS 握手与首包延迟
for u in https://api.anthropic.com https://api.openai.com https://generativelanguage.googleapis.com; do
  printf "%-42s " "$u"
  curl -s -o /dev/null -w "dns:%{time_namelookup}s tcp:%{time_connect}s tls:%{time_appconnect}s ttfb:%{time_starttransfer}s\n" --max-time 8 "$u"
done
```

---

## 9. 高频踩坑与排错指南（FAQ 速查）

### Q1：开了 TUN 模式后，中科大测速（`test.ustc.edu.cn`）从 200M 掉到 1~30M？
- **原因 1（假象）**：对比测速页底部的「访问的服务器 IP」——中科大测速站不支持 EDNS Client Subnet（ECS），不开代理时走宽带本地 DNS 分配到本省电信节点（200M+），开 TUN 用公共 DoH 后会一律解析到 **CERNET 教育网（`202.38.64.43`）**，民用宽带跨网连教育网本身就会拥塞掉速到 1~2M，**并非 TUN 变慢**。换 `speedtest.cn`、B 站或 YouTube 测即可看到真实满速。
- **原因 2（真掉速）**：检查 macOS 下 `tun.mtu` 是否被设成了 `1500`（应改为 **`9000`**），以及是否开启了脚本中的 `patchAirportIpNoResolve: true`（防止国内站被机场无 `no-resolve` 的私网 `IP-CIDR` 提前送去海外 DNS 解析）。

### Q2：DNS 泄漏测试出现了中国国内 DNS（`223.5.5.5` / `119.29.29.29` / 运营商）？
依次排查 3 处：
1. Clash Verge Rev 设置里的 **「DNS 覆写」开关是否忘了关闭**（开启会覆盖 `Merge.yaml` 并带入旧 `fallback`）。
2. `Merge.yaml` 中是否确认 `fallback: []` 且 `nameserver` 只写了海外加密 DoH。
3. 修改配置后是否执行了 **「切换订阅重载 + 关闭全部连接」**。

### Q3：头条号、小红书创作中心等国内后台打不开？
1. 确认顶部代理模式是 **「规则」** 而非「全局」。
2. 确认 `Merge.yaml` 的 `direct-nameserver` 是国内加密 DoH（`223.5.5.5` / `1.12.12.12#DIRECT`），**不能**指向 `1.1.1.1`（否则拿到海外 CDN IP 走 `DIRECT` 必超时）。
3. 确认 `Script.js` 中 `directDomesticCreatorPlatforms: true` 已开启。

### Q4：填好了家宽参数，但 AI 流量还是没有走家宽？
1. 检查填好的字段里是否残留了 `REPLACE_WITH_` 字样、端口号是否为纯数字、账号密码是否只填了一半（脚本内置了凭据合法性校验，格式不完整会自动跳过注入）。
2. 打开「代理」页，确认 **`自建住宅出口选择`** 当前高亮选中的是 `TW-住宅` / `US-住宅`（而不是此前缓存的 `自建主线路选择` 或 `REJECT`）。
3. 切勿自行把家宽节点的 `dialer-proxy` 指向复杂的 `url-test` + `select` 多层嵌套组，保持脚本默认的 `"dialer-proxy": "自建主线路选择"` 最稳。

### Q5：切换到某个新机场后突然断网，主线路里显示 `REJECT`？
说明你开启了 `strictAirportWhitelist: true`，或该机场的主选择组命名过于特殊未能自动识别。  
**10 秒解决**：打开「代理」页，记下该机场最主要的选择分组名称（例如 `某机场主组`），把它填入 `Script.js` 的 `OPTIONS.airportMainGroupName` 或追加到 `knownAirportMainGroups` 数组中，保存并重载即可。

### Q6：Apple News 仍提示 `Feed Unavailable` 或地区不可用弹窗？
- **提示 `Feed Unavailable`**：在终端运行 `curl -s https://gspe1-ssl.ls.apple.com/pep/gcc`，若返回 `CN`/`JP`/`HK`，去 Clash Verge 面板把 **`自建Apple外区`** 切到一个可用的**美国节点**，点「关闭全部连接」，然后 `Cmd + Q` 彻底退出重开 Apple News。
- **新闻已加载但弹出 *"This channel isn't currently available in your region"***：去 **App Store** 退出当前非美区账号，改登美区 Apple ID 后重启 Apple News。

### Q7：家里有 IPv6（连纯 IPv6 VPS）、公司没有 IPv6 怎么兼顾？
- 本配置默认采用 **「顶层 `ipv6: true` + `dns.ipv6: false`」** 组合：顶层 `ipv6: true` 确保家里能直连纯 IPv6 VPS 节点，而 `dns.ipv6: false` 让系统不再查询 AAAA 记录，彻底消除在纯 IPv4 公司网络下的直连回退卡顿与双栈泄漏。
- 从家里带电脑到公司时，只需在 Clash Verge「代理」面板把 **`自建主线路选择`** 从自建 IPv6 VPS 手动点一下切到你的**机场主分组**（回家再点回），全机流量与 AI 住宅双跳第一跳会自动同步切换。

### Q8：安全边界提醒（Kill Switch 与凭据保护）
- **操作系统级 Kill Switch**：`strict-route: true` 只在 Mihomo 运行时生效；如果 Clash 进程异常崩溃或被退出，需要极端防直连泄漏的场景应额外配合系统防火墙（如 macOS `pf`）阻断公网直连。
- **凭据安全**：一旦在本地 `Script.js` 中填入了真实的家宽 IP、Token、账号密码或 VPS UUID，**绝不要直接把文件发给别人或提交到 GitHub**；如曾不小心粘贴到公共平台或截图暴露，请立即在服务商后台轮换凭据。

---

## 致谢

本项目网页端「纯前端配置生成 + 在线出口体检」的交互思路，以及部分 Claude 支付与过盾域名参考，受开源项目 [0xkaka/homeport](https://github.com/0xkaka/homeport) 启发，配置内核与多端实现由本项目独立编写，特此致谢。
