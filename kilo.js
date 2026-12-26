// narrate-every-step · Kilo Code 插件（opencode 1.x 插件接口）
// 让任何模型都"实时边干边解释"：每次调用工具前先输出一行「● …」说明。
// 安装：复制本文件到 ~/.config/kilo/plugins/narrate-every-step.js，重启 kilo。
// 或执行：node plugins/agents/install.js kilo
const RULE = `【实时解说模式 · 必须遵守】
每次调用工具之前，先输出一行简短中文说明，再发起工具调用，让用户实时看到你在做什么。

格式：
- 正常步骤：以「● 」开头，动词开头，写清动作和对象，不超过30字。例：● 定位 /student/day/getDateRecord 的后端实现
- 上一步失败：以「✗ 上一步失败：」开头，一句话说原因和下一步打算。例：✗ 上一步失败：路径写错 —— 改用全局搜索

要求：
- 一行说明紧跟一个（或一组并行的）工具调用；一轮并行调用多个工具时只写一行概括。
- 只说做什么，不展开原理、不复述命令参数、不写长篇计划。
- 不需要调用工具的问答、闲聊正常回答，不加「●」。
- 全程保持直到任务结束；最终总结正常书写，不加符号。`

export default async function () {
  return {
    // 每次模型请求（含工具调用后的续跑）前触发，规则只进系统提示，不写入对话历史。
    "experimental.chat.system.transform": async (_input, output) => {
      if (output?.system) output.system.push(RULE)
    },
  }
}
