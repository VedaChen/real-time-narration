// narrate-every-step · Kilo Code
// 优先用插件式 hook（与 opencode 同源的插件接口），每次请求注入系统提示。
// 插件源文件：plugins/kilo.js
// 用法：node plugins/agents/install.js kilo
export default {
  tool: "kilo",
  name: "Kilo Code",
  files: ["~/.kilo/AGENTS.md"],
  hook: { plugin: "~/.config/kilo/plugins/narrate-every-step.js", source: "../kilo.js" },
}
