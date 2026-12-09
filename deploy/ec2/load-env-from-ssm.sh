#!/bin/bash
# Usage: crm-load-env <region> <parameter-path> <output .env file>
# Reads every parameter under <parameter-path> (e.g. /crm/prod/DB_PASSWORD)
# from SSM Parameter Store, decrypting SecureStrings, and writes KEY='value'
# lines. Needs ssm:GetParametersByPath on that path (granted by the EC2 role).
set -euo pipefail

REGION="$1"
PARAM_PATH="$2"
OUT_FILE="$3"
TMP_FILE="$(mktemp)"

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
