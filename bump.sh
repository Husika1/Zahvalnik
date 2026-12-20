#!/bin/sh
# Upotreba: ./bump.sh 1.1.0 "Ime" "Opis izmjene" ["Druga izmjena"]
set -e
V="$1"; shift
[ -n "$V" ] || { echo "Navedi verziju, npr. ./bump.sh 1.1.0 \"Ime\" \"Opis\""; exit 1; }
sed -i "s/window.APP_VERSION = '[^']*'/window.APP_VERSION = '$V'/" index.html
sed -i "s/^const V = '[^']*'/const V = '$V'/" sw.js
python3 - "$V" "$@" <<'PY'
import json, sys
v, name, notes = sys.argv[1], sys.argv[2], sys.argv[3:]
json.dump({"version": v, "name": name, "notes": notes}, open("version.json", "w"), ensure_ascii=False, indent=2)
PY
echo "Verzija $V"
