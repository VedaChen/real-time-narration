// narrate-every-step · 通用 hook 脚本（Claude Code / CodeBuddy / MiniMax Code / Codex / Kilo 共用）
// 用法：node hook.js <rules|remind|count> <EventName> [--plain]
//   rules  : 完整规则（SessionStart）
//   remind : 精简规则（UserPromptSubmit）
//   count  : 每连续 6 次工具调用提醒一次（PostToolUse / PostToolUseFailure）
//   --plain: 只输出规则文本（Codex 的 UserPromptSubmit 直接把标准输出当上下文）
// 默认输出 Claude 系 hook 的 JSON（additionalContext 注入对话）。
// 任何失败都静默退出 0，不会阻塞会话。
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [mode, event, ...flags] = process.argv.slice(2);
const plain = flags.includes("--plain");

const short =
  "【实时解说模式】每次调用工具之前，必须先输出一行以「● 」开头的简短中文说明（动词开头，写清动作和对象，不超过30字），再发起工具调用；上一步失败则以「✗ 上一步失败：原因」开头。纯问答不加。";
const full = readFileSync(new URL("./rule.txt", import.meta.url), "utf8").trim();

let text;
if (mode === "rules") text = full;
else if (mode === "remind") text = short;
else if (mode === "count") text = short;
else process.exit(0);

if (mode === "count") {
  // stdin 是一段 JSON，取 session_id 做计数器键
  let input = "";
  try {
    input = readFileSync(0, "utf8");
  } catch {
    process.exit(0);
  }
  const m = /"session_id"\s*:\s*"([^"]+)"/.exec(input);
  if (!m) process.exit(0);
  const counter = join(tmpdir(), `narrate-every-step-${m[1]}`);
  let n = parseInt(existsSync(counter) ? readFileSync(counter, "utf8").trim() : "0", 10);
  if (!Number.isFinite(n)) n = 0;
  n += 1;
  if (n < 6) {
    try {
      writeFileSync(counter, String(n));
    } catch {}
    process.exit(0);
  }
  try {
    writeFileSync(counter, "0");
  } catch {}
}

if (plain) {
  process.stdout.write(text + "\n");
} else {
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: event, additionalContext: text } }) + "\n");
}
