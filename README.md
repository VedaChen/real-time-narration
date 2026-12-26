# narrate-every-step · 实时解说

让任何模型在下面的 agent 中都**实时边干边解释**：每次调用工具前先输出一行「● 动作 + 对象」，上一步失败则以「✗ 上一步失败：原因」开头。

规则由程序强制注入系统提示，不依赖模型自觉。下面的命令都在本目录下执行。

## 安装命令（每个 agent 一条）

| Agent | 安装命令 | 注入方式 |
| :---- | :---- | :---- |
| OpenCode 2（TUI） | `mkdir -p ~/.config/opencode/plugins && cp opencode.js ~/.config/opencode/plugins/` | 插件：每次请求写入系统提示 |
| pi coding agent | `mkdir -p ~/.pi/agent/extensions && cp pi.js ~/.pi/agent/extensions/` | 扩展：每次任务写入系统提示 |
| ZCode | 插件市场 → 添加本目录 → 个人 → 实时解说 → 安装 | 插件（目录）：单个 `zcode.js`：启动 + 每条消息 + 每 6 次工具调用 |
| Kilo Code | `node agents/install.js kilo` | 插件：每次请求写入系统提示 |
| Claude Code | `node agents/install.js claude` | hook：启动 + 每条消息 + 每 6 次工具调用 |
| CodeBuddy | `node agents/install.js codebuddy` | hook：启动 + 每条消息 + 每 6 次工具调用 |
| MiniMax Code | `node agents/install.js minimax-code` | hook + 规则文件兜底 |
| Codex | `node agents/install.js codex`，再在 Codex 里执行 `/hooks` 信任一次 | hook + 规则文件兜底 |
| Antigravity（agy） | `node agents/install.js antigravity` | 全局规则文件 `~/.gemini/AGENTS.md` |
| Kimi Code | `node agents/install.js kimi` | 全局规则文件 `~/.kimi-code/AGENTS.md` |
| DeepSeek Harness | `node agents/install.js deepseek-harness` | 全局规则文件 `~/.dsh/AGENTS.md` |
| Crush | `node agents/install.js crush` | 全局规则文件 `~/.config/crush/CRUSH.md` |
| jcode | `node agents/install.js jcode` | 全局规则文件 `~/AGENTS.md` |
| WorkBuddy GUI | 手动：应用内「自定义指令」粘贴 `agents/rule.txt` | 无 |

**优先 hook**：有可用注入接口的工具都走 hook（每次发消息重新重申规则，长对话不易遗忘）；没有可用 hook 接口的才写全局规则文件。

## 说明

- **hook 脚本**：`agents/hook.js` 三个时机——`rules` 启动注入完整规则、`remind` 每条消息重申精简版、`count` 每 6 次工具调用提醒一次（计数在系统临时目录，按会话分开）。
- **JSON 配置式 hook**（Claude Code / CodeBuddy / MiniMax Code / Codex）：往工具的 hooks 配置文件里加条目，只动 command 含 `hook.js` 的条目，首次写入在同目录留 `.nes.bak` 备份。
- **Codex**：hook 需用户在 Codex 里执行 `/hooks` 手动信任才会运行，所以 `~/.codex/AGENTS.md` 的规则文件保留作兜底。
- **ZCode**：插件格式要求是目录（`narrate-every-step/`），但实现只有一个自包含的 `hooks/zcode.js`，不依赖其他文件，也不和其他工具共用脚本。
- **插件式**（Kilo Code）：把 `kilo.js` 复制到 `~/.config/kilo/plugins/narrate-every-step.js`。
- **规则文件**：带标记的区块追加到全局指令文件末尾，重复执行只替换区块。

## 卸载

把上面命令里的 `--remove` 追加到 `install.js` 命令后，例如 `node agents/install.js codex --remove`。

OpenCode / pi 手动删掉复制过去的文件即可：

```bash
rm ~/.config/opencode/plugins/opencode.js ~/.pi/agent/extensions/pi.js
```

## 效果

![image-1](image-1.png)

## 验证

新开会话，发一个需要调用工具的任务，例如「看一下当前目录有哪些文件」。预期：每个工具调用前都有一行 `● …` 说明。

## 修改规则

文案在 `agents/rule.txt`、`opencode.js`、`kilo.js`、`pi.js`、`agents/hook.js`（精简版）和 `narrate-every-step/hooks/zcode.js` 里各有一份，内容相同，改完重新执行对应的安装命令。
