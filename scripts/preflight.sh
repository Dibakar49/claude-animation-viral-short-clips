#!/usr/bin/env bash
# Unified preflight check for insta-short-ai-skill (3D + Remotion + 2D Motion + Asset Sourcing).
# Exits nonzero if any required core tool is missing; optional .env / API keys are informational only.
MISSING=0
ok(){ printf "OK   %-28s %s\n" "$1" "$2"; }
no(){ printf "MISS %-28s %s\n" "$1" "$2"; MISSING=1; }
info(){ printf "INFO %-28s %s\n" "$1" "$2"; }
chk(){ local n="$1"; shift; local out; out=$(set -o pipefail; "$@" 2>/dev/null | head -1) && ok "$n" "$out" || no "$n" "missing"; }

chk "node" node -v
chk "npm" npm -v
chk "python3" python3 --version
chk "ffmpeg" ffmpeg -version
chk "ffprobe" ffprobe -version
python3 -c "import numpy" 2>/dev/null && ok "py:numpy" "installed" || no "py:numpy" "pip install -r scripts/requirements.txt"

if [ -d "templates/node_modules" ] || [ -d "node_modules" ]; then
  NM=$([ -d "templates/node_modules" ] && echo "templates/node_modules" || echo "node_modules")
  for p in remotion @remotion/cli @remotion/three @remotion/transitions three react; do
    [ -d "$NM/$p" ] && ok "npm:$p" "installed" || no "npm:$p" "npm install in templates/"
  done
else
  info "node_modules" "not installed yet (run npm install inside project/templates)"
fi

[ -f .env ] && ok ".env" "present" || info ".env" "optional (run bash scripts/create_env.sh .)"
grep -qsE '(^|/)\*?\.env$|^\.env' .gitignore && ok ".gitignore .env" "ignored" || info ".gitignore .env" "add .env to .gitignore"
for k in PIXABAY_API_KEY FREESOUND_API_KEY PEXELS_API_KEY UNSPLASH_ACCESS_KEY FIRECRAWL_API_KEY ELEVENLABS_API_KEY; do
  grep -qE "^$k=.+" .env 2>/dev/null && ok "key:$k" "set" || true
done

exit "$MISSING"
