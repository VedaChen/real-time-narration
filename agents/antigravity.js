// narrate-every-step · Antigravity (agy)
// 把实时解说规则写入该工具的全局指令文件：~/.gemini/AGENTS.md
// 用法：node plugins/agents/install.js antigravity
export default {
  tool: "antigravity",
  name: "Antigravity (agy)",
  // 相对用户主目录；该工具每次启动都会加载这个文件，对所有模型生效
  files: ["~/.gemini/AGENTS.md"],
}
