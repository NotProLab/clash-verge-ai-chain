# Clash Verge AI 链式分流脚本

## 一句话介绍

用 AI 时走「订阅节点 → 美国家宽」两跳链式代理，不用 AI 时直接走订阅节点，家宽流量只给 AI 用。

## 链路图

```
AI 流量：本地 → 订阅节点（第一跳） → 美国家宽（第二跳落地） → ChatGPT / Claude / Gemini 等
非 AI 流量：本地 → 订阅节点 → 目标网站（不走家宽）
```

## 它做了什么

1. **自动分流**：ChatGPT、Claude、Gemini、Antigravity、Cursor、Codex 等 AI 域名置顶走 AI 组，其他流量保持机场原有规则。
2. **链式代理**：注入一个美国家宽节点，用 `dialer-proxy` 指定第一跳为订阅节点测速组。
3. **自动选第一跳**：`Auto Fast Sub` 是 url-test 组，每 300 秒测一次，自动挑延迟最低的订阅节点，启动就测（`lazy: false`），不用手动切。
4. **占位保护**：没填家宽 IP 前，AI 默认走订阅节点不断网；填好真实 IP 后自动启用链式。
5. **防回环**：带 `include-all` 的机场原有分组会自动排除家宽节点，防止日常流量误走家宽、防止 AI 组和前置组互相套。
6. **规则兜底**：引入 MetaCubeX 官方 `category-ai-!cn` 规则集（mrs，每 24 小时更新），覆盖上面没列到的 AI 域名。

## 新增的三个策略组

| 组名 | 类型 | 作用 |
|---|---|---|
| AI Chain | select | AI 总控。默认：家宽出口 → 前置组 → DIRECT |
| Chain Front | select | 链式前置（第一跳）。默认：自动测速组 → 机场主组 |
| Auto Fast Sub | url-test | 自动从机场所有节点挑延迟最低的做第一跳 |

## 覆盖的 AI 服务

- OpenAI / ChatGPT / Codex / Sora
- Anthropic / Claude / Claude Code
- Google Gemini / AI Studio / NotebookLM / Antigravity / DeepMind
- Cursor / Windsurf / Copilot / Kiro / Augment / Devin / Manus / Trae
- xAI Grok / Perplexity / OpenRouter / Groq / Together / Fireworks / Mistral / Poe / Midjourney / Hugging Face

## 使用方法

1. 把脚本贴到 Clash Verge → 设置 → 全局扩展脚本。
2. 只改顶部 `US_RESIDENTIAL` 一处，填自己的家宽节点：
   - `server`：家宽 IP 或域名
   - `port`：端口（数字）
   - `username` / `password`：账号密码，免密留空
   - `type`：`socks5` 或 `http`，Webshare 两种都支持，`http` 兼容性更好
3. 保存，重载订阅。
4. 代理页确认：`AI Chain` 默认是家宽出口，`Chain Front` 默认是自动测速组。

## 测试方法

- 延迟只能证明测速地址通了，不代表 AI 能开。
- 测 AI 出口：打开 chatgpt.com / gemini.google.com，能开且 IP 是家宽 IP 即成功。
- 定位问题：把 `AI Chain` 手动切到 `Chain Front` 再开 ChatGPT——能开说明订阅节点没问题，问题在第二跳；不能开说明第一跳或规则有问题。
- 测家宽本身：`curl --proxy socks5://账号:密码@家宽IP:端口 https://ip-api.com/json`

## 注意事项

- 脚本里有家宽账号密码明文，只在本地填，不要发给别人、不要上传公开仓库。
- 一个 AI 账号固定一个家宽 IP 用，不要把同一个家宽 IP 同时分给两台电脑、两个账号。
- 刚启动先等 10 秒左右，让自动测速组测完一轮再开 AI，否则第一跳还没准备好会打不开。
- Webshare 这类静态住宅是 ISP 代理、不是真家宽，部分平台会标记为代理，个别 IP 可能被 ChatGPT 风控，换个同网段 IP（如 72.1.179.27）试试。
- 延迟测试有时超时不一定代表打不开：两跳加起来容易超过 5 秒测试超时，实际打开网页可以等更久。

## 适用

Clash Verge（Mihomo 内核），任意机场订阅 + 一个美国静态住宅 IP。
