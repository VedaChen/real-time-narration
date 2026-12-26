// narrate-every-step · Claude Code
// 把实时解说规则写入该工具的全局指令文件：~/.claude/CLAUDE.md
// 用法：node plugins/agents/install.js claude
export default {
  tool: "claude",
  name: "Claude Code",
  // 相对用户主目录；该工具每次启动都会加载这个文件，对所有模型生效
  files: ["~/.claude/CLAUDE.md"],
  // 优先用 hook：每次发消息重新注入规则，长对话不易遗忘。有 hook 时不再写规则文件。
  hook: { file: "~/.claude/settings.json", kind: "claude" },
}
