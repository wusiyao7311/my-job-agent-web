#!/bin/bash
# Run before every git push: confirms no secrets or personal data would
# be committed. Scans ONLY the files git would actually track (respecting
# .gitignore) -- gitignored files are allowed to contain real values.
set -euo pipefail
cd "$(dirname "$0")"

echo "=== 1. Files that would be tracked ==="
FILES=$(git add -A -n 2>/dev/null | sed "s/^add '//;s/'\$//")
echo "$FILES"
FOUND=0

echo
echo "=== 2. Secret values ==="
# Only .env keys that look sensitive (KEY/SECRET/TOKEN/PASSWORD) -- not
# every config value, since things like LLM_MODEL are meant to appear in
# .env.example and the code as defaults.
SECRETS=$(grep -viE '^\s*#' backend/.env 2>/dev/null | grep -iE '(KEY|SECRET|TOKEN|PASSWORD|PWD)=' | cut -d= -f2- | grep -v '^\s*$' || true)
while IFS= read -r value; do
  [ -z "$value" ] && continue
  for f in $FILES; do
    if grep -Fq -- "$value" "$f" 2>/dev/null; then
      echo "FOUND: a secret value from backend/.env appears in $f"
      FOUND=1
    fi
  done
done <<< "$SECRETS"
[ "$FOUND" -eq 0 ] && echo "clean"

echo
echo "=== 3. Personal info ==="
# Pulled dynamically from every profile's resume.txt (email/phone
# patterns), plus your OS username/home path -- not hardcoded, so this
# stays useful as profiles are added/removed and their data changes.
PERSONAL=$(
  { for resume in backend/profiles/*/resume.txt; do
      [ -f "$resume" ] || continue
      grep -oE '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}' "$resume" 2>/dev/null
      grep -oE '\+?[0-9][0-9 .-]{7,}[0-9]' "$resume" 2>/dev/null
    done
    echo "$(whoami)"
    echo "/Users/$(whoami)"; } | sort -u
)
FOUND2=0
while IFS= read -r pattern; do
  [ -z "$pattern" ] && continue
  for f in $FILES; do
    if grep -Fq -- "$pattern" "$f" 2>/dev/null; then
      echo "FOUND: '$pattern' appears in $f"
      FOUND2=1
    fi
  done
done <<< "$PERSONAL"
[ "$FOUND2" -eq 0 ] && echo "clean"

echo
echo "=== 4. Tracked application / cover letter data ==="
# tracked_applications.json now carries drafted cover letters (which can
# quote resume details) in addition to job data -- make sure the file
# itself isn't about to be committed.
FOUND3=0
for f in $FILES; do
  case "$f" in
    *tracked_applications.json)
      echo "FOUND: $f would be committed -- this holds your tracked jobs and drafted cover letters."
      FOUND3=1
      ;;
  esac
done
[ "$FOUND3" -eq 0 ] && echo "clean"

echo
if [ "$FOUND" -eq 1 ] || [ "$FOUND2" -eq 1 ] || [ "$FOUND3" -eq 1 ]; then
  echo "Do not push until resolved."
  exit 1
fi
echo "All checks passed."
