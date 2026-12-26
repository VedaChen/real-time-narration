// narrate-every-step · MiniMax Code (mcode)
// 把实时解说规则写入该工具的全局指令文件：~/.minimax/AGENTS.md
// 用法：node plugins/agents/install.js minimax-code
export default {
  tool: "minimax-code",
  name: "MiniMax Code (mcode)",
  // 相对用户主目录；该工具每次启动都会加载这个文件，对所有模型生效
  files: ["~/.minimax/AGENTS.md"],
  // 优先用 hook（格式与 Claude Code 相同）。mcode 只有交互界面，hook 未能脚本验证，规则文件保留作兜底（keepRule）。
  hook: { file: "~/.minimax/hooks.json", kind: "claude", keepRule: true },
}
