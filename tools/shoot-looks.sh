#!/bin/bash
# Headless screenshots of every look: desktop hero (dark and light), desktop games (dark), phone hero (dark and light).
OUT="$(cd "$(dirname "$0")/.." && pwd)/work/looks"
shot(){ P=$(mktemp -d /tmp/looks-XXXX); timeout 90 google-chrome --headless=new --no-first-run --hide-scrollbars --user-data-dir="$P" --window-size=$1,$2 --virtual-time-budget=2500 --screenshot="$OUT/$3.png" "http://127.0.0.1:8765/?look=$4&theme=$5&still=1$6" >/dev/null 2>&1; rm -rf -- "$P"; }
for L in ${LOOKS:-arcade pop glass holo studio}; do
  shot 1440 900 $L-desk-dark $L dark
  shot 1440 900 $L-desk-light $L light
  shot 1440 1500 $L-games-dark $L dark "#games"
  shot 390 1700 $L-phone-dark $L dark
  shot 390 1700 $L-phone-light $L light
done
echo done
