#!/usr/bin/env bash
# Compila el juego y lo sube al bucket del sitio, con la caché de CloudFront al día.
# Uso: scripts/publicar-sitio.sh   (perfil y región en las variables AWS_PROFILE y AWS_REGION)
set -euo pipefail

PROFILE="${AWS_PROFILE:-personal}"
REGION="${AWS_REGION:-us-east-1}"
STACK="${STACK_NAME:-cuyops}"

output() {
  aws cloudformation describe-stacks --stack-name "$STACK" --profile "$PROFILE" --region "$REGION" \
    --query "Stacks[0].Outputs[?OutputKey=='$1'].OutputValue" --output text
}

BUCKET="$(output SiteBucketName)"
DISTRIBUTION="$(output DistributionId)"
URL="$(output SiteUrl)"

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
