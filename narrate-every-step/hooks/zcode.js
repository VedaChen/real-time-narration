// narrate-every-step · ZCode hook（单文件，独立实现，不依赖其他工具）
// 由 hooks/hooks.json 调用：node zcode.js <rules|remind|count> <EventName>
//   rules  : 完整规则（SessionStart）
//   remind : 精简规则（UserPromptSubmit）
//   count  : 每连续 6 次工具调用提醒一次（PostToolUse / PostToolUseFailure）
// 输出 ZCode 的 hookSpecificOutput JSON（additionalContext 注入对话）。
// 任何失败都静默退出 0，不阻塞会话。
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const SHORT =
  "【实时解说模式】每次调用工具之前，必须先输出一行以「● 」开头的简短中文说明（动词开头，写清动作和对象，不超过30字），再发起工具调用；上一步失败则以「✗ 上一步失败：原因」开头。纯问答不加。";

const FULL = `【实时解说模式 · 必须遵守】
每次调用工具之前，先输出一行简短中文说明，再发起工具调用，让用户实时看到你在做什么。

格式：
- 正常步骤：以「● 」开头，动词开头，写清动作和对象，不超过30字。例：● 定位 /student/day/getDateRecord 的后端实现
- 上一步失败：以「✗ 上一步失败：」开头，一句话说原因和下一步打算。例：✗ 上一步失败：路径写错 —— 改用全局搜索

要求：
- 一行说明紧跟一个（或一组并行的）工具调用；一轮并行调用多个工具时只写一行概括。
- 只说做什么，不展开原理、不复述命令参数、不写长篇计划。
- 不需要调用工具的问答、闲聊正常回答，不加「●」。
- 全程保持直到任务结束；最终总结正常书写，不加符号。`;

const [mode, event] = process.argv.slice(2);

let text;
if (mode === "rules") text = FULL;
else if (mode === "remind") text = SHORT;
else if (mode === "count") text = SHORT;
else process.exit(0);

if (mode === "count") {
  let input = "";
  try {
    input = fs.readFileSync(0, "utf8");
  } catch {
    process.exit(0);
  }
  const m = /"session_id"\s*:\s*"([^"]+)"/.exec(input);
  if (!m) process.exit(0);
  const counter = path.join(os.tmpdir(), `narrate-every-step-${m[1]}`);
  let n = parseInt(exists(counter) ? fs.readFileSync(counter, "utf8").trim() : "0", 10);
  if (!Number.isFinite(n)) n = 0;
  n += 1;
  if (n < 6) {
    try {
      fs.writeFileSync(counter, String(n));
    } catch {}
    process.exit(0);
  }
  try {
    fs.writeFileSync(counter, "0");
  } catch {}
}

function exists(p) {
  return fs.existsSync(p);
}

if (!event) process.exit(0);
process.stdout.write(
  JSON.stringify({ hookSpecificOutput: { hookEventName: event, additionalContext: text } }) + "\n",
);
