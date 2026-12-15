#!/usr/bin/env bash
# Empaqueta las Lambdas, valida las plantillas y despliega el stack de CloudFormation (SAM).
# Uso: CUYOPS_BUDGET_EMAIL=correo@ejemplo.com scripts/desplegar-infra.sh
# El perfil, la región y el nombre del stack están en infra/samconfig.toml.
set -euo pipefail
: "${CUYOPS_BUDGET_EMAIL:?Falta CUYOPS_BUDGET_EMAIL (correo de la alarma de gasto)}"
export SAM_CLI_TELEMETRY=0

npm run empaquetar-funciones
cd infra
for t in template.yaml stacks/*.yaml; do sam validate --lint --template "$t" >/dev/null; done
# Sin `sam build`: las Lambdas ya están empaquetadas; sam deploy sube el código y las plantillas.
sam deploy --template-file template.yaml --no-confirm-changeset \
  --parameter-overrides "BudgetEmail=$CUYOPS_BUDGET_EMAIL"
