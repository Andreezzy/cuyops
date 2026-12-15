"""Diagrama de arquitectura de CuyOps en AWS, con los íconos oficiales (librería `diagrams`).

Uso (desde la raíz del repositorio, con graphviz instalado):
    python -m venv .venv && .venv/bin/pip install diagrams
    .venv/bin/python docs/diagramas/arquitectura.py
Genera docs/img/arquitectura.png.
"""

from diagrams import Cluster, Diagram, Edge
from diagrams.aws.compute import Lambda
from diagrams.aws.cost import Budgets
from diagrams.aws.database import Dynamodb
from diagrams.aws.management import Cloudformation, Cloudwatch
from diagrams.aws.network import APIGateway, CloudFront
from diagrams.aws.security import IAM, Cognito
from diagrams.aws.storage import SimpleStorageServiceS3
from diagrams.onprem.client import User

GRAPH = {
    "fontsize": "26",
    "fontname": "Helvetica-Bold",
    "labelloc": "t",
    "pad": "0.6",
    "nodesep": "0.55",
    "ranksep": "1.2",
    "bgcolor": "white",
}
NODE = {"fontsize": "14", "fontname": "Helvetica"}
EDGE = {"fontsize": "13", "fontname": "Helvetica", "color": "#545b64"}
HIDDEN = {"style": "invis"}

with Diagram(
    "CuyOps en AWS",
    filename="docs/img/arquitectura",
    outformat="png",
    show=False,
    direction="LR",
    graph_attr=GRAPH,
    node_attr=NODE,
    edge_attr=EDGE,
):
    player = User("Jugador\n(navegador con el\nmotor del juego)")

    with Cluster("AWS · us-east-1"):
        with Cluster("Sitio estático"):
            cdn = CloudFront("CloudFront\nHTTPS y caché")
            site = SimpleStorageServiceS3("S3 privado\narchivos del juego")

        auth = Cognito("Cognito\ncuentas e inicio de sesión")

        with Cluster("API serverless"):
            api = APIGateway("API Gateway\nHTTP API\nvalida el token (JWT)")
            with Cluster("Lambda · Node.js 22"):
                save_run = Lambda("save-run\nvuelve a jugar la\npartida y la valida")
                leaderboard = Lambda("leaderboard\ntabla de líderes")
                progress = Lambda("progress\navance en la nube")
            table = Dynamodb("DynamoDB\nranking, mejor partida\ny avance")

        with Cluster("Operación y seguridad"):
            iac = Cloudformation("CloudFormation\nSAM, stacks anidados")
            iam = IAM("IAM\nun rol mínimo\npor función")
            logs = Cloudwatch("CloudWatch\nlogs de 14 días")
            budget = Budgets("AWS Budgets\nalarma de USD 5")

    player >> Edge(label="HTTPS") >> cdn >> Edge(label="solo vía OAC") >> site
    player >> Edge(label="inicia sesión (PKCE)") >> auth
    player >> Edge(label="llamadas con token") >> api
    api >> [save_run, leaderboard, progress]
    [save_run, leaderboard, progress] >> table

    # Fila de operación al pie, sin flechas: aplica a todo el stack.
    player >> Edge(**HIDDEN) >> iac >> Edge(**HIDDEN) >> iam >> Edge(**HIDDEN) >> logs >> Edge(**HIDDEN) >> budget
