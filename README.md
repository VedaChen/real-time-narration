# narrate-every-step · 实时解说

让任何模型在下面的 agent 中都**实时边干边解释**：每次调用工具前先输出一行「● 动作 + 对象」，上一步失败则以「✗ 上一步失败：原因」开头。

规则由程序强制注入系统提示，不依赖模型自觉。**不用 clone**：下面的每条命令都从 GitHub 直接下载安装（Git Bash / macOS / Linux）。

## 安装命令（每个 agent 一条）

| Agent | 安装命令 | 注入方式 |
| :---- | :---- | :---- |
| OpenCode 2（TUI） | `opencode plugin add github:VedaChen/real-time-narration` | 插件：每次请求写入系统提示 |
| pi coding agent | `pi install git:github.com/VedaChen/real-time-narration` | 扩展：每次任务写入系统提示 |
| ZCode | 插件市场 → 添加 → 添加插件市场 → 粘贴 `https://github.com/VedaChen/real-time-narration` → 个人 → 实时解说 → 安装 | 插件（目录）：单个 `zcode.js`：启动 + 每条消息 + 每 6 次工具调用 |
| Kilo Code | `curl -fsSL https://raw.githubusercontent.com/VedaChen/real-time-narration/main/install.sh \| bash -s kilo` | 插件：每次请求写入系统提示 |
| Claude Code | `curl -fsSL https://raw.githubusercontent.com/VedaChen/real-time-narration/main/install.sh \| bash -s claude` | hook：启动 + 每条消息 + 每 6 次工具调用 |
| CodeBuddy | `curl -fsSL https://raw.githubusercontent.com/VedaChen/real-time-narration/main/install.sh \| bash -s codebuddy` | hook：启动 + 每条消息 + 每 6 次工具调用 |
| MiniMax Code | `curl -fsSL https://raw.githubusercontent.com/VedaChen/real-time-narration/main/install.sh \| bash -s minimax-code` | hook + 规则文件兜底 |
| Codex | `curl -fsSL https://raw.githubusercontent.com/VedaChen/real-time-narration/main/install.sh \| bash -s codex`，再在 Codex 里执行 `/hooks` 信任一次 | hook + 规则文件兜底 |
| Antigravity（agy） | `curl -fsSL https://raw.githubusercontent.com/VedaChen/real-time-narration/main/install.sh \| bash -s antigravity` | 全局规则文件 `~/.gemini/AGENTS.md` |
| Kimi Code | `curl -fsSL https://raw.githubusercontent.com/VedaChen/real-time-narration/main/install.sh \| bash -s kimi` | 全局规则文件 `~/.kimi-code/AGENTS.md` |
| DeepSeek Harness | `curl -fsSL https://raw.githubusercontent.com/VedaChen/real-time-narration/main/install.sh \| bash -s deepseek-harness` | 全局规则文件 `~/.dsh/AGENTS.md` |
| Crush | `curl -fsSL https://raw.githubusercontent.com/VedaChen/real-time-narration/main/install.sh \| bash -s crush` | 全局规则文件 `~/.config/crush/CRUSH.md` |
| jcode | `curl -fsSL https://raw.githubusercontent.com/VedaChen/real-time-narration/main/install.sh \| bash -s jcode` | 全局规则文件 `~/AGENTS.md` |
| WorkBuddy GUI | 手动：应用内「自定义指令」粘贴 `curl -fsSL https://raw.githubusercontent.com/VedaChen/real-time-narration/main/agents/rule.txt` 的内容 | 无 |

**优先 hook**：有可用注入接口的工具都走 hook（每次发消息重新重申规则，长对话不易遗忘）；没有可用 hook 接口的才写全局规则文件。

## 说明

- **原生插件命令**：根目录的 `package.json` 让本仓库同时是 opencode 插件包（导出 `opencode.js`）和 pi 包（`pi.extensions` → `pi.js`），所以用 `opencode plugin add github:VedaChen/real-time-narration` 和 `pi install git:github.com/VedaChen/real-time-narration` 直接装。其余工具没有能直接装任意 GitHub 仓库的插件命令，用 `install.sh`。
- **远程安装**：`install.sh` 会把 hook 所需的文件放到 `~/.narrate-every-step/`（kilo 只下载一个 js 文件到插件目录）。装了仓库的人也可以本地执行 `bash install.sh claude` 或 `node agents/install.js claude`。
- **hook 脚本**：`agents/hook.js` 三个时机——`rules` 启动注入完整规则、`remind` 每条消息重申精简版、`count` 每 6 次工具调用提醒一次（计数在系统临时目录，按会话分开）。
- **JSON 配置式 hook**（Claude Code / CodeBuddy / MiniMax Code / Codex）：往工具的 hooks 配置文件里加条目，只动 command 含 `hook.js` 的条目，首次写入在同目录留 `.nes.bak` 备份。
- **Codex**：hook 需用户在 Codex 里执行 `/hooks` 手动信任才会运行，所以 `~/.codex/AGENTS.md` 的规则文件保留作兜底。
- **ZCode**：插件格式要求是目录（`narrate-every-step/`），但实现只有一个自包含的 `hooks/zcode.js`，不依赖其他文件，也不和其他工具共用脚本。
- **插件式**（Kilo Code）：把 `kilo.js` 复制到 `~/.config/kilo/plugins/narrate-every-step.js`。
- **规则文件**：带标记的区块追加到全局指令文件末尾，重复执行只替换区块。

## 卸载

在对应命令末尾加 `--remove`：

```bash
curl -fsSL https://raw.githubusercontent.com/VedaChen/real-time-narration/main/install.sh | bash -s codex --remove
```

opencode / pi 用原生命令卸载：

```bash
opencode plugin remove github:VedaChen/real-time-narration
pi remove git:github.com/VedaChen/real-time-narration
```

kilo 用 `bash -s kilo --remove`。全部卸载后删掉 `~/.narrate-every-step/` 即可。

## 效果

![image-1](image-1.png)

## 验证

新开会话，发一个需要调用工具的任务，例如「看一下当前目录有哪些文件」。预期：每个工具调用前都有一行 `● …` 说明。

## 修改规则

远程安装后，改 `~/.narrate-every-step/agents/rule.txt` 即可（Claude Code / CodeBuddy / MiniMax Code / Codex 的 hook 实时读取）；opencode / kilo / pi / zcode 的文案内嵌在各自文件里，改完重新执行对应安装命令。
