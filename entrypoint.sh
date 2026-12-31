#!/bin/sh
set -eu

# Validate API_BASE_URL (allow empty when API_SAME_ORIGIN=true for Nginx /api/ reverse-proxy setups)
if [ "${API_SAME_ORIGIN:-false}" = "true" ]; then
  API_BASE_URL="${API_BASE_URL:-}"
  echo "Using same-origin API mode (API_BASE_URL='${API_BASE_URL}')"
elif [ -z "${API_BASE_URL:-}" ]; then
  echo "Error: API_BASE_URL environment variable is not set (or set API_SAME_ORIGIN=true for same-origin proxy)."
  exit 1
else
  echo "Using API_BASE_URL: $API_BASE_URL"
fi

export API_BASE_URL

# Substitute ${API_BASE_URL} across all generated JS chunks (supports lazy-loaded routes)
FOUND=0
for JS_FILE in /usr/share/nginx/html/*.js; do
  [ -f "$JS_FILE" ] || continue
  if grep -q '\${API_BASE_URL}' "$JS_FILE"; then
    TEMP_FILE="${JS_FILE}.tmp"
    envsubst '${API_BASE_URL}' < "$JS_FILE" > "$TEMP_FILE"
    mv "$TEMP_FILE" "$JS_FILE"
    echo "Updated $JS_FILE"
    FOUND=1
  fi
done

if [ "$FOUND" -eq 0 ]; then
  echo "Warning: No JS bundle contained \${API_BASE_URL} placeholder."
fi

echo "Starting Nginx on port 4200..."
exec nginx -g 'daemon off;'
