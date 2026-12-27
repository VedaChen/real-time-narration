# narrate-every-step · 实时解说

让任何模型在下面的 agent 中都**实时边干边解释**：每次调用工具前先输出一行「● 动作 + 对象」，上一步失败则以「✗ 上一步失败：原因」开头。

规则由程序强制注入系统提示，不依赖模型自觉。每条命令都是各工具自己的插件命令，或 npm 的 `npx`（Windows / macOS / Linux 通用，不依赖 curl、bash）。

## 复制给 Agent 安装（推荐）

不想手动敲命令，就把下面这段直接发给你的 coding agent：

```text
请读取这份安装说明并按它帮我安装「实时解说」插件：
https://raw.githubusercontent.com/VedaChen/real-time-narration/main/README.md

先确认我现在用的是哪个 agent 工具，再执行「安装命令」表格里对应的那一条，
安装完成后告诉我是否装上、是否需要我手动做一步（例如 Codex 的 /hooks 信任）。
```

## 安装命令（每个 agent 一条）

| Agent | 安装命令 | 注入方式 |
| :---- | :---- | :---- |
| OpenCode 2（TUI） | `opencode plugin add github:VedaChen/real-time-narration` | 插件：每次请求写入系统提示 |
| pi coding agent | `pi install git:github.com/VedaChen/real-time-narration` | 扩展：每次任务写入系统提示 |
| ZCode | 插件市场 → 添加 → 添加插件市场 → 粘贴 `https://github.com/VedaChen/real-time-narration` → 个人 → 实时解说 → 安装 | 插件：hook 注入（启动 + 每条消息 + 每 6 次工具调用）+ PreToolUse 硬门禁（未先输出「● …」则拒绝执行工具） |
| Claude Code | `claude plugin marketplace add VedaChen/real-time-narration && claude plugin install narrate-every-step@narrate-every-step` | 插件：hook 注入 |
| CodeBuddy | `codebuddy plugin marketplace add VedaChen/real-time-narration && codebuddy plugin install narrate-every-step@narrate-every-step` | 插件：hook 注入 |
| Codex | `codex plugin marketplace add VedaChen/real-time-narration && codex plugin add narrate-every-step@narrate-every-step`，再在 Codex 里执行 `/hooks` 信任一次 | 插件：hook 注入 |
| Kilo Code | `npx -y github:VedaChen/real-time-narration kilo` | 插件：每次请求写入系统提示 |
| MiniMax Code | `npx -y github:VedaChen/real-time-narration minimax-code` | hook + 规则文件兜底 |
| Antigravity（agy） | `npx -y github:VedaChen/real-time-narration antigravity` | 全局规则文件 `~/.gemini/AGENTS.md` |
| Kimi Code | `npx -y github:VedaChen/real-time-narration kimi` | 全局规则文件 `~/.kimi-code/AGENTS.md` |
| DeepSeek Harness | `npx -y github:VedaChen/real-time-narration deepseek-harness` | 全局规则文件 `~/.dsh/AGENTS.md` |
| Crush | `npx -y github:VedaChen/real-time-narration crush` | 全局规则文件 `~/.config/crush/CRUSH.md` |
| jcode | `npx -y github:VedaChen/real-time-narration jcode` | 全局规则文件 `~/AGENTS.md` |
| WorkBuddy GUI | `npx -y github:VedaChen/real-time-narration workbuddy`（重启 WorkBuddy 生效） | 写入 `~/.workbuddy/app/app-config.json` 的 `personalization.customPrompt`（= 设置 → 个性化 → 给 WorkBuddy 的指令） |

**优先 hook**：能注入系统提示的都走 hook（每次请求/发消息重新注入，长对话不易遗忘）；没有插件或 hook 接口的才写全局规则文件。`npx` 需要的只是 Node（npm），不需要 bash。

## 说明

- **原生插件命令**：
  - 根目录的 `package.json` 让仓库同时是 OpenCode 插件包（导出 `opencode.js`）和 pi 包（`pi.extensions` → `pi.js`）。
  - Claude Code / CodeBuddy / Codex 用各自的 `marketplace.json` + `plugin.json`（`.claude-plugin/`、`.codebuddy-plugin/`、`.agents/plugins/`、`.codex-plugin/`），由各自的 `plugin marketplace add` / `plugin install` 安装。
  - ZCode 用根目录 `marketplace.json`，加插件市场即可。
- **Codex**：插件里的 hook 需要你在 Codex 里执行 `/hooks` 手动信任一次才会运行。
- **MiniMax Code**：本机安装的 `mcode` 版本里 `mcode plugin marketplace` 报 "not available in this build"，所以用 `npx` 装 hook + 规则文件。
- **npx 安装**：`npx` 会把仓库文件复制到 `~/.narrate-every-step/`（hook 脚本与规则都在这里）；opencode / pi / kilo 各自走插件目录。
- **hook 脚本**：`agents/hook.js` 三个时机——`rules` 启动注入完整规则、`remind` 每条消息重申精简版、`count` 每 6 次工具调用提醒一次（计数在系统临时目录，按会话分开）。
- **WorkBuddy GUI**：安装/卸载通过修改 `~/.workbuddy/app/app-config.json` 里的 `personalization.customPrompt`（等价于 设置 → 个性化 →「给 WorkBuddy 的指令」），改完需重启 WorkBuddy 生效。
- **规则文件**：带标记的区块追加到全局指令文件末尾，重复执行只替换区块。

## 卸载

一条命令卸载全部（含 ZCode、各工具插件、hook、规则文件、缓存）：

```bash
npx -y github:VedaChen/real-time-narration uninstall
```

只卸某一个：

```bash
npx -y github:VedaChen/real-time-narration uninstall codex
```

也可以直接执行单个工具自己的卸载命令：

- OpenCode：`opencode plugin remove github:VedaChen/real-time-narration`
- pi：`pi remove git:github.com/VedaChen/real-time-narration`
- Claude Code：`claude plugin uninstall narrate-every-step@narrate-every-step && claude plugin marketplace remove narrate-every-step`
- CodeBuddy：`codebuddy plugin uninstall narrate-every-step@narrate-every-step && codebuddy plugin marketplace remove narrate-every-step`
- Codex：`codex plugin remove narrate-every-step@narrate-every-step && codex plugin marketplace remove narrate-every-step`
- ZCode：在插件管理里卸载 / 禁用「实时解说」，或 `npx -y github:VedaChen/real-time-narration uninstall zcode`
- 用 npx 安装的其余工具：`npx -y github:VedaChen/real-time-narration <agent> --remove`

## 效果

![image-1](image-1.png)

## 验证

新开会话，发一个需要调用工具的任务，例如「看一下当前目录有哪些文件」。预期：每个工具调用前都有一行 `● …` 说明。

## 修改规则

远程安装后，改 `~/.narrate-every-step/agents/rule.txt` 即可（Claude Code / CodeBuddy / MiniMax Code / Codex 的 hook 实时读取）；插件内的文案改完重新执行对应安装命令。

## 社区

本项目在 [LINUX DO](https://linux.do) 社区分享，感谢佬友们的支持与反馈。
