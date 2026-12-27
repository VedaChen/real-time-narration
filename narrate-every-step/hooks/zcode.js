// narrate-every-step · ZCode hook（单文件，独立实现，不依赖其他工具）
// 由 hooks/hooks.json 调用：node zcode.js <rules|remind|count|gate> <EventName>
//   rules  : 完整规则（SessionStart）
//   remind : 精简规则（UserPromptSubmit）
//   count  : 每连续 6 次工具调用提醒一次（PostToolUse / PostToolUseFailure）
//   gate   : PreToolUse 硬门禁——本次工具调用前没有输出「● ...」说明则拒绝执行
// 输出 ZCode 的 hookSpecificOutput JSON（additionalContext 注入对话）。
// gate 除明确判定“未解说”外，任何异常一律静默放行（fail-open），不卡死会话。
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

process.removeAllListeners("warning");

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

const DENY_REASON =
  "实时解说硬门禁拦截：你在本次工具调用之前没有输出以「● 」开头的简短中文说明。请先在正文中输出一行「● 动词+动作对象」（不超过30字；若是失败后的重试，以「✗ 上一步失败：原因」开头），然后再重新发起刚才的工具调用。";

function exists(p) {
  return fs.existsSync(p);
}

function readStdin() {
  try {
    return fs.readFileSync(0, "utf8");
  } catch {
    return "";
  }
}

function hasNarration(text) {
  if (!text) return false;
  const t = text.trim();
  if (!t || t.startsWith("PostToolUse") || t.startsWith("<system-reminder>")) return false;
  return /[●✗]\s*\S/u.test(t);
}

async function checkGate(input) {
  let payload = {};
  try {
    payload = JSON.parse(input || "{}");
  } catch {
    return true;
  }
  const sessionId = payload.session_id || payload.sessionId || process.env.ZCODE_SESSION_ID;
  const toolUseId = payload.tool_use_id || payload.toolCallId;
  if (!sessionId) return true;

  let DatabaseSync;
  try {
    ({ DatabaseSync } = await import("node:sqlite"));
  } catch {
    return true;
  }

  const dbPath = path.join(os.homedir(), ".zcode", "cli", "db", "db.sqlite");
  if (!fs.existsSync(dbPath)) return true;

  let db;
  try {
    db = new DatabaseSync(dbPath, { readOnly: true });
    db.exec("PRAGMA busy_timeout = 1500;");

    let target = null;
    if (toolUseId) {
      target = db
        .prepare(
          "SELECT rowid AS rid, message_id AS mid FROM part WHERE session_id = ? AND json_extract(data, '$.type') = 'tool' AND json_extract(data, '$.callID') = ? ORDER BY rowid DESC LIMIT 1",
        )
        .get(sessionId, toolUseId);
    }
    if (!target) {
      target = db
        .prepare(
          "SELECT rowid AS rid, message_id AS mid FROM part WHERE session_id = ? AND json_extract(data, '$.type') = 'tool' ORDER BY rowid DESC LIMIT 1",
        )
        .get(sessionId);
    }
    if (!target) return true;

    const rows = db
      .prepare(
        "SELECT data FROM part WHERE message_id = ? AND rowid < ? AND json_extract(data, '$.type') = 'text' ORDER BY rowid ASC",
      )
      .all(target.mid, target.rid);

    for (const row of rows) {
      try {
        const d = JSON.parse(row.data);
        if (hasNarration(d.text)) return true;
      } catch {}
    }
    return false;
  } catch {
    return true;
  } finally {
    try {
      db?.close();
    } catch {}
  }
}

const [mode, event] = process.argv.slice(2);

if (mode === "gate") {
  let input = "";
  try {
    input = fs.readFileSync(0, "utf8");
  } catch {}
  const ok = await checkGate(input);
  if (!ok) {
    process.stdout.write(
      JSON.stringify({
        continue: false,
        reason: DENY_REASON,
        hookSpecificOutput: {
          hookEventName: "PreToolUse",
          permissionDecision: "deny",
          permissionDecisionReason: DENY_REASON,
        },
      }) + "\n",
    );
  }
  process.exit(0);
}

let text;
if (mode === "rules") text = FULL;
else if (mode === "remind") text = SHORT;
else if (mode === "count") text = SHORT;
else process.exit(0);

if (mode === "count") {
  const input = readStdin();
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

if (!event) process.exit(0);
process.stdout.write(
  JSON.stringify({ hookSpecificOutput: { hookEventName: event, additionalContext: text } }) + "\n",
);
