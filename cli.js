#!/usr/bin/env node
// narrate-every-step · 跨平台安装 CLI（Windows / macOS / Linux，不依赖 sh / curl）
// 用法：
//   npx -y github:VedaChen/real-time-narration <agent>
//   npx -y github:VedaChen/real-time-narration <agent> --remove
// agent: kilo claude codebuddy minimax-code antigravity kimi deepseek-harness crush jcode opencode pi zcode workbuddy
import { cpSync, mkdirSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const agent = args[0];
const flags = args.slice(1);
const remove = flags.includes("--remove");

const usage = () => {
  console.log(
    "用法: npx -y github:VedaChen/real-time-narration <agent> [--remove]\n" +
      "agent: kilo claude codebuddy minimax-code antigravity kimi deepseek-harness crush jcode opencode pi zcode workbuddy",
  );
};

if (!agent || agent === "--help" || agent === "-h") {
  usage();
  process.exit(agent ? 0 : 1);
}

const DIR = join(homedir(), ".narrate-every-step");

function copyTree() {
  mkdirSync(DIR, { recursive: true });
  for (const name of ["agents", "opencode.js", "kilo.js", "pi.js", "package.json", "README.md"]) {
    cpSync(join(root, name), join(DIR, name), { recursive: true });
  }
}

// 单文件安装/移除（opencode / pi 风格）
function singleFile(srcRel, targetRel, label) {
  const target = join(homedir(), targetRel);
  if (remove) {
    rmSync(target, { force: true });
    console.log(`已移除 ${label} → ${target}`);
    return;
  }
  mkdirSync(dirname(target), { recursive: true });
  cpSync(join(root, srcRel), target);
  console.log(`已安装 ${label} → ${target}`);
}

switch (agent) {
  case "opencode":
    singleFile("opencode.js", ".config/opencode/plugins/opencode.js", "OpenCode 插件（重启生效）");
    break;
  case "pi":
    singleFile("pi.js", ".pi/agent/extensions/pi.js", "pi 扩展（重启或 /reload 生效）");
    break;
  case "zcode":
    console.log("ZCode：插件市场 → 添加 → 添加插件市场 → 粘贴 https://github.com/VedaChen/real-time-narration");
    break;
  case "kilo":
  case "claude":
  case "codebuddy":
  case "minimax-code":
  case "antigravity":
  case "kimi":
  case "deepseek-harness":
  case "crush":
  case "jcode":
  case "workbuddy": {
    copyTree();
    const installer = join(DIR, "agents", "install.js");
    const r = spawnSync(process.execPath, [installer, agent, ...flags], { stdio: "inherit" });
    if (r.status !== 0) process.exit(r.status ?? 1);
    if (agent === "workbuddy") {
      console.log(`\n规则文本：${join(DIR, "agents", "rule.txt")}`);
    }
    break;
  }
  default:
    console.error(`未知 agent: ${agent}`);
    usage();
    process.exit(1);
}
