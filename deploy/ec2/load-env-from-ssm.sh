#!/bin/bash
# Usage: crm-load-env <region> <parameter-path> <output .env file>
# Option 1 (quick): one SecureString parameter <path>/DOTENV holding the whole
#                   .env file (KEY=value lines).
# Option 2:         one parameter per setting, e.g. <path>/DB_PASSWORD.
# Needs ssm:GetParameter(s)ByPath on that path (granted by the EC2 role).
set -euo pipefail

REGION="$1"
PARAM_PATH="$2"
OUT_FILE="$3"
TMP_FILE="$(mktemp)"

if aws ssm get-parameter --region "$REGION" --name "$PARAM_PATH/DOTENV" \
     --with-decryption --query Parameter.Value --output text > "$TMP_FILE" 2>/dev/null; then
  tr -d '\r' < "$TMP_FILE" > "$OUT_FILE"
  rm -f "$TMP_FILE"
  echo "Wrote settings from $PARAM_PATH/DOTENV to $OUT_FILE"
  exit 0
fi
: > "$TMP_FILE"

aws ssm get-parameters-by-path \
  --region "$REGION" \
  --path "$PARAM_PATH" \
  --with-decryption \
  --recursive \
  --query "Parameters[*].[Name,Value]" \
  --output text |
while IFS=$'\t' read -r name value; do
  key="${name##*/}"
  # single quotes = literal value for dotenv (do not use ' inside values)
  printf "%s='%s'\n" "$key" "$value" >> "$TMP_FILE"
done

if [ ! -s "$TMP_FILE" ]; then
  echo "No parameters found under $PARAM_PATH in $REGION" >&2
  rm -f "$TMP_FILE"
  exit 1
fi

mv "$TMP_FILE" "$OUT_FILE"
echo "Wrote $(wc -l < "$OUT_FILE") settings to $OUT_FILE"
