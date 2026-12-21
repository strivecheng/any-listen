#!/usr/bin/env bash
set -euo pipefail

# Safely copy official Any-Listen macOS business data (AnyListenDatas/) into Any Listen Plus isolated userData.
# NEVER copies Chromium/Electron runtime locks (SingletonLock/SingletonSocket/SingletonCookie) or browser caches.
# Usage:
#   bash docs/any-listen-plus/migrate-official-data.sh --dry-run
#   bash docs/any-listen-plus/migrate-official-data.sh

SRC_ROOT="$HOME/Library/Application Support/any-listen"
DST_ROOT="$HOME/Library/Application Support/any-listen-plus"
SRC_DATA="$SRC_ROOT/AnyListenDatas"
DST_DATA="$DST_ROOT/AnyListenDatas"
DRY_RUN=false

if [[ "${1:-}" == "--dry-run" ]]; then
  DRY_RUN=true
fi

if [[ ! -d "$SRC_DATA" ]]; then
  echo "未找到官方业务数据目录: $SRC_DATA"
  echo "请确认官方 any-listen 已运行过一次，或检查目录路径。"
  exit 1
fi

echo "源业务数据 (官方): $SRC_DATA"
echo "目标业务数据 (Plus): $DST_DATA"

if [[ "$DRY_RUN" == "true" ]]; then
  echo "[Dry Run] 将仅迁移 AnyListenDatas（跳过 cache/temp），不会复制 Chromium 单实例锁或缓存文件。"
  ls -la "$SRC_DATA"
  exit 0
fi

# 清理目标根目录可能残留的 Electron 单实例锁文件（防止旧版脚本复制导致秒退）
rm -f "$DST_ROOT/SingletonLock" "$DST_ROOT/SingletonSocket" "$DST_ROOT/SingletonCookie"

if [[ -d "$DST_DATA" ]]; then
  BACKUP_DIR="${DST_DATA}.backup.$(date +%Y%m%d_%H%M%S)"
  echo "检测到已有 Plus 业务数据目录，先备份至: $BACKUP_DIR"
  cp -a "$DST_DATA" "$BACKUP_DIR"
fi

mkdir -p "$DST_DATA"
rsync -a --exclude='cache' --exclude='temp' "$SRC_DATA/" "$DST_DATA/"

echo "迁移完成！现在可以打开 Any Listen Plus.app 直接继承官方曲库、歌单、设置与扩展。"
