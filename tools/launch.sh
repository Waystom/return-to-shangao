#!/usr/bin/env bash
# Desktop helper for Linux. The Node service also runs by itself on other systems.
set -euo pipefail
cd -- "$(dirname -- "$0")/.."
umask 077
mode="$1"
case "$mode" in local|lan|stop) ;; *) exit 2 ;; esac
export PORT="${PORT:-3125}"
export DATA_DIR="${DATA_DIR:-$PWD/data}"
mkdir -p -- "$DATA_DIR"
state="$DATA_DIR/desktop"
exec 9>"$state.lock"
flock -w 7 9 || { echo '启动器忙，请稍后再试。'; exit 1; }
open_game(){
  echo "打开 $1"
  if [[ "${NO_BROWSER:-0}" != 1 ]] && command -v xdg-open >/dev/null; then
    xdg-open "$1" 9>&- >/dev/null 2>&1 &
  fi
}
# Reuse the LAN origin so repeated launches keep the same login and shareable links.
game_url(){
  local port="$1" mode="$2" lan='' addr=''
  if [[ "$mode" == lan ]]; then
    if command -v ip >/dev/null; then
      while read -r addr; do
        if grep -Fxq "http://$addr:$port" "$state.log"; then
          lan="$addr"
          break
        fi
      done < <(ip -4 -o addr show up scope global | awk '$2 ~ /^wl/ {split($4,v,"/"); print v[1]}')
    fi
    if [[ -z "$lan" ]]; then
      lan=$(grep -m1 -E '^http://(192\.168\.|10\.|172\.(1[6-9]|2[0-9]|3[01])\.)' "$state.log" | cut -d/ -f3 | cut -d: -f1 || true)
    fi
  fi
  [[ -n "$lan" ]] || lan=127.0.0.1
  echo "http://$lan:$port/"
}
managed(){
 [[ "$pid" =~ ^[0-9]+$ ]] && [[ -r "/proc/$pid/cmdline" ]] &&
 [[ "$(readlink "/proc/$pid/cwd")" == "$PWD" ]] &&
 [[ "$(tr '\0' ' ' <"/proc/$pid/cmdline")" == *'node server/start.mjs ' ]] &&
 [[ "$(awk '{print $22}' "/proc/$pid/stat")" == "$born" ]]
}
if [[ -s "$state.pid" ]] && read -r pid born current port <"$state.pid" && managed; then
 if [[ "$mode" != stop ]]; then
  if [[ "$mode" == lan && "$current" == local ]]; then
   echo '本机校园正在运行。请先运行「停止服务.sh」，再启动局域网联机。'
   exit 1
  fi
  echo '重返善高 125 已经在运行。'
  if [[ "$current" == lan ]]; then grep '^http://' "$state.log" || true; fi
  open_game "$(game_url "$port" "$current")"
  exit 0
 fi
 kill -TERM "$pid"
 for ((i=0;i<50;i++)); do
  if ! managed 2>/dev/null; then echo '本机校园已关闭，存档保留在原目录。'; exit 0; fi
  sleep 0.1
 done
 echo '仍在关服，请稍后查看。'
 exit 1
fi
if [[ "$mode" == stop ]]; then echo '此启动器没有正在运行的校园。'; exit 0; fi
bin=''
for candidate in "$HOME"/.nvm/versions/node/v22.*/bin/node "$(command -v node || true)" "$HOME"/.nvm/versions/node/v*/bin/node; do
 if [[ -x "$candidate" ]] && "$candidate" -e 'let [a,b]=process.versions.node.split(".").map(Number);process.exit(a>22||a===22&&b>=16?0:1)'; then
  bin="$candidate"
  break
 fi
done
if [[ -z "$bin" ]]; then echo '请先安装 Node.js 22.16 或更新版本。'; exit 1; fi
export PATH="$(dirname "$bin"):$PATH"
if [[ ! -e node_modules/ws/wrapper.mjs ]]; then npm ci --omit=dev --ignore-scripts --no-audit --no-fund; fi
if [[ ! -e docs/index.html ]]; then echo '缺少游戏文件，请重新解压完整的 125 版。'; exit 1; fi
unset PUBLIC_ORIGIN
if [[ "$mode" == lan ]]; then
 export HOST=0.0.0.0
 echo '将监听本机全部 IPv4 网卡。请仅在可信局域网中使用，使用专用测试密码。'
else
 export HOST=127.0.0.1
fi
setsid -f bash -c 'echo "$$ $(awk "{print \$22}" /proc/$$/stat) $1 $PORT" > "$2.pid"; exec node server/start.mjs' launcher "$mode" "$state" 9>&- </dev/null >"$state.log" 2>&1
for ((i=0;i<95;i++)); do
 if grep -q '多人校园已就绪' "$state.log"; then
  echo '重返善高 125 · 放学别走'
  grep '^http://' "$state.log" || true
  url="$(game_url "$PORT" "$mode")"
  if [[ "$mode" == lan ]]; then
   echo '让同学通过本机的无线网或有线网内网地址进入。'
  fi
  echo '结束时可运行「停止服务.sh」。'
  open_game "$url"
  exit 0
 fi
 sleep 0.1
done
cat "$state.log"
echo '启动未完成，请核对端口和 Node 版本。'
exit 1
