// narrate-every-step · Codex
// 把实时解说规则写入该工具的全局指令文件：~/.codex/AGENTS.md
// 用法：node plugins/agents/install.js codex
export default {
  tool: "codex",
  name: "Codex",
  // 相对用户主目录；该工具每次启动都会加载这个文件，对所有模型生效
  files: ["~/.codex/AGENTS.md"],
  // 优先用 hook：Codex 支持 SessionStart / UserPromptSubmit / PostToolUse。装完后需在 Codex 里执行 /hooks 信任一次才生效，
  // 所以规则文件保留作兜底（keepRule）。
  hook: { file: "~/.codex/hooks.json", kind: "codex", keepRule: true },
}
