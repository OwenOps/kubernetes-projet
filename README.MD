# AI Jobs Dashboard (MicroK8s)

Petit dashboard Flask qui affiche des stats sur des offres d'emploi IA depuis un fichier CSV.

## Stack

- Python + Flask + pandas
- Docker
- Kubernetes (MicroK8s)

## Fichiers importants

- `app/app.py` : API + rendu HTML
- `data/ai_jobs_market_2025_2026_2.csv` : CSV charge par l'app
- `k8s/base/` : manifests Kubernetes
- `tests/` : scripts de test (endpoints, failover, nettoyage)

## CSV utilise

L'application charge actuellement :

`/app/data/ai_jobs_market_2025_2026_2.csv`

(defini dans `app/app.py`)

## Build image

```bash
docker build -t docker.io/library/ai-jobs-dashboard:1.0 .
docker save docker.io/library/ai-jobs-dashboard:1.0 -o ai-jobs-dashboard.tar
```

Importer ensuite l'image sur chaque noeud MicroK8s :

```bash
microk8s ctr images import /tmp/ai-jobs-dashboard.tar
```

## Deploy Kubernetes

```bash
microk8s kubectl apply -f k8s/base/namespace.yaml
microk8s kubectl apply -f k8s/base/deployment.yaml
microk8s kubectl apply -f k8s/base/service.yaml
microk8s kubectl apply -f k8s/base/ingress.yaml
microk8s kubectl apply -f k8s/base/statefulset.yaml
microk8s kubectl apply -f k8s/base/daemonset.yaml
```

## URL

- Ingress : `http://ai-jobs-a.local/`
- NodePort : `http://192.168.56.10:30080/`

## Endpoints

- `GET /health`
- `GET /api/stats`
- `GET /`
- `POST /api/crash-pod`

## Tests

```bash
bash tests/test-endpoints.sh
bash tests/test-failover.sh
bash tests/test-resilience.sh
bash tests/pods-cleanup.sh
```
