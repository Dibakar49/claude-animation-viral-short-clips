#!/usr/bin/env bash
# Creates <project>/.env with empty API key slots for optional stock/VO/SFX sourcing. Never overwrites existing values.
# Usage: bash scripts/create_env.sh [project_dir]
cd "${1:-.}" || exit 1
touch .env
add(){ grep -qE "^$1=" .env || printf '%s=\n' "$1" >> .env; }
if ! grep -q "insta-short-ai-skill" .env; then
  { printf '# Optional API keys for insta-short-ai-skill (stock B-roll, SFX, VO). Paste key right after "=" and save.\n# Leave unused keys empty. Never commit or print this file.\n'; cat .env; } > .env.tmp && mv .env.tmp .env
fi
for k in PIXABAY_API_KEY FREESOUND_CLIENT_ID FREESOUND_API_KEY PEXELS_API_KEY UNSPLASH_ACCESS_KEY FIRECRAWL_API_KEY ELEVENLABS_API_KEY; do add "$k"; done
for p in .env '*.env'; do grep -qxF "$p" .gitignore 2>/dev/null || echo "$p" >> .gitignore; done
echo "Created/updated: $(pwd)/.env"
for k in $(grep -oE '^[A-Z_]+=' .env | tr -d '='); do grep -qE "^$k=.+" .env && echo "SET   $k" || echo "EMPTY $k"; done
