# Builds the React app and uploads it to the S3 frontend bucket behind CloudFront.
# Requires the AWS CLI configured with an IAM user in the CRM-FrontendDeployers group
# (never the root account).  Usage:
#   .\deploy\deploy-frontend.ps1 -Bucket crm-frontend-yourgroup -DistributionId E123ABC
param(
  [Parameter(Mandatory = $true)][string]$Bucket,
  [Parameter(Mandatory = $true)][string]$DistributionId
)
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot

Push-Location (Join-Path $root "frontend")
try {
  npm ci
  npm run build   # production build calls the API at /api (same origin via CloudFront)
  if ($LASTEXITCODE -ne 0) { throw "Build failed" }

  # Hashed assets can be cached for a year; index.html must always be fresh
  aws s3 sync dist "s3://$Bucket" --delete --exclude index.html --cache-control "public,max-age=31536000,immutable"
  aws s3 cp dist/index.html "s3://$Bucket/index.html" --cache-control "no-cache"
  aws cloudfront create-invalidation --distribution-id $DistributionId --paths "/index.html" | Out-Null
  Write-Host "Frontend deployed to s3://$Bucket and CloudFront cache refreshed."
}
finally {
  Pop-Location
}
