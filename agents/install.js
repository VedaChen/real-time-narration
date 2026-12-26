// 用法：node plugins/agents/install.js            安装/更新全部工具
//       node plugins/agents/install.js codex kimi  只处理指定工具
//       node plugins/agents/install.js --remove    移除规则块
// 规则以带标记的区块追加到各工具的全局指令文件末尾；重复执行只替换区块，不改动其他内容。
import { readdirSync, readFileSync, writeFileSync, existsSync, mkdirSync, copyFileSync, unlinkSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));

const START = "<!-- narrate-every-step:start -->";
const END = "<!-- narrate-every-step:end -->";
const rule = readFileSync(join(here, "rule.txt"), "utf8").trim();
const block = `\n${START}\n${rule}\n${END}\n`;
const remove = process.argv.includes("--remove");
const only = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const hookScript = join(here, "hook.js").replace(/\\/g, "/");

// 给一个 JSON 配置文件里我们的 hook 做增删；只动 command 含 hook.js 的条目，保留其他内容。
function applyHook(kind, file) {
  const abs = join(homedir(), file.replace(/^~[/\\]/, ""));
  mkdirSync(dirname(abs), { recursive: true });
  const text = existsSync(abs) ? readFileSync(abs, "utf8") : "{}";
  const backup = abs + ".nes.bak";
  if (text.trim() !== "{}" && !existsSync(backup)) copyFileSync(abs, backup);
  const cfg = JSON.parse(text);
  cfg.hooks ??= {};
  // kind=claude：输出 JSON 的 additionalContext；kind=codex：SessionStart/UserPromptSubmit 用纯文本，PostToolUse 需 JSON
  const events =
    kind === "codex"
      ? [["SessionStart", "rules", " --plain"], ["UserPromptSubmit", "remind", " --plain"], ["PostToolUse", "count", ""]]
      : [["SessionStart", "rules", ""], ["UserPromptSubmit", "remind", ""], ["PostToolUse", "count", ""], ["PostToolUseFailure", "count", ""]];
  for (const [event, mode, plain] of events) {
    const command = `node "${hookScript}" ${mode} ${event}${plain}`;
    const kept = (cfg.hooks[event] || []).filter((g) => !JSON.stringify(g).includes("hook.js"));
    if (!remove) kept.push({ hooks: [{ type: "command", command, timeout: 10 }] });
    if (kept.length) cfg.hooks[event] = kept;
    else delete cfg.hooks[event];
  }
  if (!remove && kind === "claude" && file.endsWith("hooks.json")) cfg.enabled = true;
  writeFileSync(abs, JSON.stringify(cfg, null, 2) + "\n");
  console.log(`${remove ? "已移除" : "已装 hook"}  ${file}`);
}

for (const f of readdirSync(here).filter((n) => n.endsWith(".js") && !["install.js", "hook.js"].includes(n))) {
  const { default: agent } = await import(pathToFileURL(join(here, f)).href);
  if (only.length && !only.includes(agent.tool)) continue;
  if (agent.manual || (!agent.files?.length && !agent.hook)) { console.log(`○ ${agent.name}：需手动处理（见 ${f}）`); continue; }
  if (agent.hook) {
    if (agent.hook.plugin) {
      // 插件式 hook（opencode / kilo 风格）：把仓库里的单文件插件复制到目标目录
      const target = join(homedir(), agent.hook.plugin.replace(/^~[/\\]/, ""));
      mkdirSync(dirname(target), { recursive: true });
      if (remove) {
        if (existsSync(target)) unlinkSync(target);
        console.log(`已移除  ${agent.name} → ${target}`);
      } else {
        copyFileSync(join(here, agent.hook.source), target);
        console.log(`已装插件  ${agent.name} → ${target}`);
      }
    } else {
      // JSON 配置式 hook（Claude 系 / Codex）：往工具的 hooks 配置里增删条目
      applyHook(agent.hook.kind, agent.hook.file);
    }
    // keepRule：hook 需要用户手动信任（Codex）或无法脚本验证时，规则文件保留作兜底
    if (agent.hook.keepRule && !remove) continue;
    for (const rel of agent.files ?? []) {
      const file = join(homedir(), rel.replace(/^~[/\\]/, ""));
      if (!existsSync(file)) continue;
      const pattern = new RegExp(`\\n?${START.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[\\s\\S]*?${END.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\n?`, "g");
      writeFileSync(file, readFileSync(file, "utf8").replace(pattern, "").replace(/\n+$/, ""), "utf8");
    }
    continue;
  }
  for (const rel of agent.files) {
    const file = join(homedir(), rel.replace(/^~[/\\]/, ""));
    mkdirSync(dirname(file), { recursive: true });
    let text = existsSync(file) ? readFileSync(file, "utf8") : "";
    const backup = file + ".nes.bak";
    if (text && !existsSync(backup)) copyFileSync(file, backup);
    const pattern = new RegExp(`\\n?${START.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[\\s\\S]*?${END.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\n?`, "g");
    text = text.replace(pattern, "").replace(/\n+$/, "");
    if (!remove) text += block;
    writeFileSync(file, text, "utf8");
    console.log(`${remove ? "已移除" : "已写入"}  ${agent.name} → ${file}`);
  }
}
