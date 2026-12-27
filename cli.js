#!/usr/bin/env node
// narrate-every-step · 跨平台安装/卸载 CLI（Windows / macOS / Linux，不依赖 sh / curl）
// 用法：
//   npx -y github:VedaChen/real-time-narration <agent>            安装
//   npx -y github:VedaChen/real-time-narration <agent> --remove   卸载单个
//   npx -y github:VedaChen/real-time-narration uninstall          卸载全部
//   npx -y github:VedaChen/real-time-narration uninstall codex    卸载指定
// agent: opencode pi zcode claude codebuddy codex kilo minimax-code antigravity kimi deepseek-harness crush jcode workbuddy
import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { spawnSync } from "node:child_process";
import { homedir, tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const agent = args[0];
const flags = args.slice(1);
const remove = flags.includes("--remove");

const AGENTS = [
  "opencode",
  "pi",
  "zcode",
  "claude",
  "codebuddy",
  "codex",
  "kilo",
  "minimax-code",
  "antigravity",
  "kimi",
  "deepseek-harness",
  "crush",
  "jcode",
  "workbuddy",
];
const DIRECT_INSTALL_AGENTS = [
  "kilo",
  "claude",
  "codebuddy",
  "minimax-code",
  "antigravity",
  "kimi",
  "deepseek-harness",
  "crush",
  "jcode",
  "workbuddy",
];

const usage = () => {
  console.log(
    "用法:\n" +
      "  npx -y github:VedaChen/real-time-narration <agent>            安装\n" +
      "  npx -y github:VedaChen/real-time-narration <agent> --remove   卸载单个\n" +
      "  npx -y github:VedaChen/real-time-narration uninstall          卸载全部\n" +
      "  npx -y github:VedaChen/real-time-narration uninstall <agent>  卸载指定\n" +
      `agent: ${AGENTS.join(" ")}`,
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

function runTool(cmd, argv) {
  const r = spawnSync(cmd, argv, { stdio: "inherit", shell: process.platform === "win32" });
  return r.status ?? 1;
}

function runInstaller(tool, extraFlags) {
  copyTree();
  const installer = join(DIR, "agents", "install.js");
  const r = spawnSync(process.execPath, [installer, tool, ...extraFlags], { stdio: "inherit" });
  return r.status ?? 1;
}

// 直接改 JSON 配置文件的兜底（工具的卸载命令失败时也能清掉）
function editJsonFile(file, fn) {
  if (!existsSync(file)) return false;
  try {
    const data = JSON.parse(readFileSync(file, "utf8"));
    const changed = fn(data);
    if (changed) writeFileSync(file, JSON.stringify(data, null, 2) + "\n");
    return changed;
  } catch (e) {
    console.error(`处理 ${file} 失败: ${e.message}`);
    return false;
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

// 清理 ZCode 的插件安装状态（enabledPlugins / installed_plugins.json / cache / data）
function uninstallZcode() {
  const cli = join(homedir(), ".zcode", "cli");
  let changed = 0;

  const cfgFile = join(cli, "config.json");
  if (existsSync(cfgFile)) {
    try {
      const cfg = JSON.parse(readFileSync(cfgFile, "utf8"));
      const ep = cfg.plugins && cfg.plugins.enabledPlugins;
      if (ep) {
        for (const k of Object.keys(ep)) {
          if (k.startsWith("narrate-every-step@")) {
            delete ep[k];
            changed++;
          }
        }
        writeFileSync(cfgFile, JSON.stringify(cfg, null, 2) + "\n");
      }
    } catch (e) {
      console.error(`读取 ZCode 配置失败: ${e.message}`);
    }
  }

  const instFile = join(cli, "plugins", "installed_plugins.json");
  if (existsSync(instFile)) {
    try {
      const data = JSON.parse(readFileSync(instFile, "utf8"));
      if (Array.isArray(data.plugins)) {
        const before = data.plugins.length;
        data.plugins = data.plugins.filter((p) => p.name !== "narrate-every-step");
        if (data.plugins.length !== before) {
          writeFileSync(instFile, JSON.stringify(data, null, 2) + "\n");
          changed++;
        }
      }
    } catch (e) {
      console.error(`读取 ZCode 已安装插件记录失败: ${e.message}`);
    }
  }

  const cacheRoot = join(cli, "plugins", "cache");
  if (existsSync(cacheRoot)) {
    for (const m of readdirSync(cacheRoot)) {
      const d = join(cacheRoot, m, "narrate-every-step");
      if (existsSync(d)) {
        rmSync(d, { recursive: true, force: true });
        changed++;
      }
    }
  }

  const dataRoot = join(cli, "plugins", "data");
  if (existsSync(dataRoot)) {
    for (const n of readdirSync(dataRoot)) {
      if (n.startsWith("narrate-every-step@")) {
        rmSync(join(dataRoot, n), { recursive: true, force: true });
        changed++;
      }
    }
  }

  console.log(changed ? "已移除 ZCode 插件（重启 ZCode 生效）" : "ZCode：未发现已安装的 narrate-every-step 插件");
}

// WorkBuddy：写入/清除 app-config 里的 personalization.customPrompt（= 设置里的「给 WorkBuddy 的指令」）
const WORKBUDDY_CONFIG = join(homedir(), ".workbuddy", "app", "app-config.json");

function installWorkbuddy() {
  copyTree();
  const rule = readFileSync(join(DIR, "agents", "rule.txt"), "utf8").trim();
  let cfg = {};
  if (existsSync(WORKBUDDY_CONFIG)) {
    try {
      cfg = JSON.parse(readFileSync(WORKBUDDY_CONFIG, "utf8"));
    } catch {}
  }
  cfg.personalization = {
    ...(cfg.personalization || {}),
    toneStyle: (cfg.personalization && cfg.personalization.toneStyle) || "",
    customPrompt: rule,
  };
  mkdirSync(dirname(WORKBUDDY_CONFIG), { recursive: true });
  writeFileSync(WORKBUDDY_CONFIG, JSON.stringify(cfg, null, 2) + "\n");
  console.log(`已写入 WorkBuddy「给 WorkBuddy 的指令」→ ${WORKBUDDY_CONFIG}（重启 WorkBuddy 生效）`);
}

function uninstallWorkbuddy() {
  if (!existsSync(WORKBUDDY_CONFIG)) {
    console.log("WorkBuddy：未找到 app-config.json");
    return;
  }
  try {
    const cfg = JSON.parse(readFileSync(WORKBUDDY_CONFIG, "utf8"));
    if (cfg.personalization && "customPrompt" in cfg.personalization) {
      delete cfg.personalization.customPrompt;
      if (Object.keys(cfg.personalization).length === 0) delete cfg.personalization;
      writeFileSync(WORKBUDDY_CONFIG, JSON.stringify(cfg, null, 2) + "\n");
      console.log(`已清除 WorkBuddy「给 WorkBuddy 的指令」→ ${WORKBUDDY_CONFIG}（重启 WorkBuddy 生效）`);
    } else {
      console.log("WorkBuddy：未发现已写入的指令");
    }
  } catch (e) {
    console.error(`处理 ${WORKBUDDY_CONFIG} 失败: ${e.message}`);
  }
}

function cleanupCommon() {
  rmSync(DIR, { recursive: true, force: true });
  try {
    for (const f of readdirSync(tmpdir())) {
      if (f.startsWith("narrate-every-step-")) rmSync(join(tmpdir(), f), { force: true });
    }
  } catch {}
}

function uninstallAgent(tool) {
  switch (tool) {
    case "opencode":
      runTool("opencode", ["plugin", "remove", "github:VedaChen/real-time-narration"]);
      if (
        editJsonFile(join(homedir(), ".config/opencode/opencode.json"), (cfg) => {
          if (!Array.isArray(cfg.plugins)) return false;
          const before = cfg.plugins.length;
          cfg.plugins = cfg.plugins.filter((p) => !String(p).includes("real-time-narration"));
          return cfg.plugins.length !== before;
        })
      )
        console.log("已从 opencode.json 移除插件配置");
      rmSync(join(homedir(), ".config/opencode/plugins/opencode.js"), { force: true });
      break;
    case "pi":
      runTool("pi", ["remove", "git:github.com/VedaChen/real-time-narration"]);
      if (
        editJsonFile(join(homedir(), ".pi/agent/settings.json"), (s) => {
          if (!Array.isArray(s.packages)) return false;
          const before = s.packages.length;
          s.packages = s.packages.filter((p) => !String(p).includes("real-time-narration"));
          return s.packages.length !== before;
        })
      )
        console.log("已从 pi settings.json 移除包配置");
      rmSync(join(homedir(), ".pi/agent/extensions/pi.js"), { force: true });
      break;
    case "claude":
      runTool("claude", ["plugin", "uninstall", "narrate-every-step@narrate-every-step"]);
      runTool("claude", ["plugin", "marketplace", "remove", "narrate-every-step"]);
      runInstaller("claude", ["--remove"]);
      break;
    case "codebuddy":
      runTool("codebuddy", ["plugin", "uninstall", "narrate-every-step@narrate-every-step"]);
      runTool("codebuddy", ["plugin", "marketplace", "remove", "narrate-every-step"]);
      runInstaller("codebuddy", ["--remove"]);
      break;
    case "codex":
      runTool("codex", ["plugin", "remove", "narrate-every-step@narrate-every-step"]);
      runTool("codex", ["plugin", "marketplace", "remove", "narrate-every-step"]);
      runInstaller("codex", ["--remove"]);
      break;
    case "zcode":
      uninstallZcode();
      break;
    case "workbuddy":
      uninstallWorkbuddy();
      break;
    default:
      if (DIRECT_INSTALL_AGENTS.includes(tool)) runInstaller(tool, ["--remove"]);
      else console.error(`未知 agent: ${tool}`);
  }
}

if (agent === "uninstall") {
  const targets = flags.filter((a) => !a.startsWith("--"));
  const list = targets.length ? targets : AGENTS;
  for (const t of list) {
    console.log(`\n--- 卸载 ${t} ---`);
    uninstallAgent(t);
  }
  if (!targets.length) cleanupCommon();
  process.exit(0);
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
  case "workbuddy":
    installWorkbuddy();
    break;
  default:
    if (DIRECT_INSTALL_AGENTS.includes(agent)) {
      if (runInstaller(agent, flags) !== 0) process.exit(1);
      if (agent === "workbuddy") console.log(`\n规则文本：${join(DIR, "agents", "rule.txt")}`);
    } else {
      console.error(`未知 agent: ${agent}`);
      usage();
      process.exit(1);
    }
}
