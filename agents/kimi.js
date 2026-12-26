// narrate-every-step · Kimi Code
// 把实时解说规则写入该工具的全局指令文件：~/.kimi-code/AGENTS.md
// 用法：node plugins/agents/install.js kimi
export default {
  tool: "kimi",
  name: "Kimi Code",
  // 相对用户主目录；该工具每次启动都会加载这个文件，对所有模型生效
  files: ["~/.kimi-code/AGENTS.md"],
}
