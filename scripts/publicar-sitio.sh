#!/usr/bin/env bash
# Compila el juego y lo sube al bucket del sitio, con la caché de CloudFront al día.
# Uso: scripts/publicar-sitio.sh
# Usa su propia variable (CUYOPS_PROFILE) y no AWS_PROFILE, para no publicar por error con el perfil
# que tenga activo la terminal (por ejemplo, el de otra cuenta).
set -euo pipefail

PROFILE="${CUYOPS_PROFILE:-personal}"
REGION="${CUYOPS_REGION:-us-east-1}"
STACK="${CUYOPS_STACK:-cuyops}"

output() {
  aws cloudformation describe-stacks --stack-name "$STACK" --profile "$PROFILE" --region "$REGION" \
    --query "Stacks[0].Outputs[?OutputKey=='$1'].OutputValue" --output text
}

BUCKET="$(output SiteBucketName)"
DISTRIBUTION="$(output DistributionId)"
URL="$(output SiteUrl)"

# Configuración de Cognito para el juego (no son secretos: el app client es público).
VITE_AUTH_DOMAIN="$(output AuthDomain)"
VITE_AUTH_CLIENT_ID="$(output UserPoolClientId)"
VITE_API_URL="$(output ApiUrl)"
export VITE_AUTH_DOMAIN VITE_AUTH_CLIENT_ID VITE_API_URL

npm run build

# Todo con caché corta; index.html sin caché, para que cada publicación se vea al instante.
aws s3 sync dist/ "s3://$BUCKET" --delete --profile "$PROFILE" --region "$REGION" \
  --exclude index.html --cache-control "public,max-age=300"
aws s3 cp dist/index.html "s3://$BUCKET/index.html" --profile "$PROFILE" --region "$REGION" \
  --cache-control "no-cache"

# Una invalidación de "/*" cuenta como una sola ruta (las primeras 1.000 del mes son gratis).
aws cloudfront create-invalidation --distribution-id "$DISTRIBUTION" --paths "/*" \
  --profile "$PROFILE" --query "Invalidation.Id" --output text

echo "Publicado en $URL"
