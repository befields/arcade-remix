#!/usr/bin/env bash
# Screenshots of the redesigns: DESIGNS="cabinets console" tools/shoot-designs.sh  -> work/designs/<id>-<variant>.jpg
set -euo pipefail
cd "$(dirname "$0")/.."
OUT=work/designs; mkdir -p "$OUT"
P=$(mktemp -d /tmp/designs-XXXX)
shot() { # id query w h name
  google-chrome --headless=new --disable-gpu --hide-scrollbars --no-first-run --user-data-dir="$P/prof" \
    --virtual-time-budget=4000 --window-size="$3,$4" --screenshot="$P/s.png" "http://127.0.0.1:8765/$1.html?$2" >/dev/null 2>&1
  magick "$P/s.png" -resize '1000x>' -quality 82 "$OUT/$1-$5.jpg"
}
for d in ${DESIGNS:-cabinets console console-neon console-glass console-neonglass console-showcase bento map magazine}; do
  shot "$d" "theme=dark&still=1" 1440 900 desk-dark
  shot "$d" "theme=light&still=1" 1440 900 desk-light
  shot "$d" "theme=dark&still=1" 390 1600 phone-dark
  [ -n "${FULL:-}" ] && shot "$d" "theme=dark&still=1" 1440 2400 tall-dark
  [ -n "${FULL:-}" ] && shot "$d" "theme=light&still=1" 390 1600 phone-light
done
rm -rf -- "$P"
