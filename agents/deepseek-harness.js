// narrate-every-step · DeepSeek Harness
// 把实时解说规则写入该工具的全局指令文件：~/.dsh/AGENTS.md
// 用法：node plugins/agents/install.js deepseek-harness
export default {
  tool: "deepseek-harness",
  name: "DeepSeek Harness",
  // 相对用户主目录；该工具每次启动都会加载这个文件，对所有模型生效
  files: ["~/.dsh/AGENTS.md"],
}
