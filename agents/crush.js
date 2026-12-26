// narrate-every-step · Crush
// 把实时解说规则写入该工具的全局指令文件：~/.config/crush/CRUSH.md
// 用法：node plugins/agents/install.js crush
export default {
  tool: "crush",
  name: "Crush",
  // 相对用户主目录；该工具每次启动都会加载这个文件，对所有模型生效
  files: ["~/.config/crush/CRUSH.md"],
}
