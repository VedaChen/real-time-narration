#!/usr/bin/env bash
# narrate-every-step · 远程安装脚本（无需 clone）
# 用法：curl -fsSL https://raw.githubusercontent.com/VedaChen/real-time-narration/main/install.sh | bash -s <agent>
# 卸载：同上，命令末尾加 --remove，例如 ... | bash -s codex --remove
# agent: opencode | pi | kilo | claude | codebuddy | minimax-code | codex
#        | antigravity | kimi | deepseek-harness | crush | jcode
set -euo pipefail

REPO="VedaChen/real-time-narration"
RAW="https://raw.githubusercontent.com/$REPO/main"
DIR="${NARRATE_HOME:-$HOME/.narrate-every-step}"

agent="${1:-}"
[ -n "$agent" ] || {
  echo "用法: curl -fsSL $RAW/install.sh | bash -s <agent> [--remove]"
  exit 1
}
shift || true
flags=("$@")

fetch_tree() {
  local tmp
  tmp=$(mktemp -d)
  curl -fsSL "https://github.com/$REPO/archive/refs/heads/main.tar.gz" -o "$tmp/repo.tar.gz"
  mkdir -p "$DIR"
  tar -xzf "$tmp/repo.tar.gz" -C "$DIR" --strip-components=1
  rm -rf "$tmp"
}

single_file() {
  # $1 = repo 内文件, $2 = 目标路径, $3 = 展示名
  local src="$1" target="$2" label="$3"
  if [ "${flags[0]:-}" = "--remove" ]; then
    rm -f "$target"
    echo "已移除 $label → $target"
  else
    mkdir -p "$(dirname "$target")"
    curl -fsSL "$RAW/$src" -o "$target"
    echo "已安装 $label → $target"
  fi
}

case "$agent" in
  opencode|opencode2)
    single_file "opencode.js" "$HOME/.config/opencode/plugins/opencode.js" "OpenCode 插件（重启 opencode 生效）"
    ;;
  pi)
    single_file "pi.js" "$HOME/.pi/agent/extensions/pi.js" "pi 扩展（重启 pi 或 /reload 生效）"
    ;;
  kilo)
    single_file "kilo.js" "$HOME/.config/kilo/plugins/narrate-every-step.js" "Kilo 插件（重启 kilo 生效）"
    ;;
  claude|codebuddy|minimax-code|codex|antigravity|kimi|deepseek-harness|crush|jcode)
    fetch_tree
    node "$DIR/agents/install.js" "$agent" ${flags[@]+"${flags[@]}"}
    ;;
  zcode)
    echo "ZCode 无法用脚本安装：插件市场 → 添加 → 添加插件市场，粘贴 GitHub 仓库"
    echo "  https://github.com/$REPO"
    echo "然后在「个人 → 实时解说」里安装。"
    ;;
  workbuddy)
    fetch_tree
    echo "WorkBuddy GUI 需手动：应用内「自定义指令」粘贴下面文件的内容："
    echo "  $DIR/agents/rule.txt"
    ;;
  *)
    echo "未知 agent: $agent"
    echo "可选: opencode pi kilo claude codebuddy minimax-code codex antigravity kimi deepseek-harness crush jcode workbuddy zcode"
    exit 1
    ;;
esac
