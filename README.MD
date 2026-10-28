# AI Jobs Dashboard - MicroK8s HA Cluster

Application de tableau de bord de recrutement IA déployée sur un cluster MicroK8s à 2 nœuds (Master + Worker) configuré pour la Haute Disponibilité (HA).

## 📐 Architecture du Cluster

- **k8s-master** (`192.168.56.10`) : Control Plane + Nœud d'exécution (`role=app-worker`)
- **k8s-worker1** (`192.168.56.11`) : Nœud d'exécution (`role=app-worker`)
- **Infrastructures K8s** : 
  - `Deployment` : 2 réplicas avec anti-affinité stricte (`requiredDuringSchedulingIgnoredDuringExecution`).
  - `Service` : NodePort sur le port `30080`.
  - `Ingress` : Routage par nom d'hôte HTTP (`ai-jobs-a.local`).

---

## 🚀 Structure du Projet

```text
.
├── Dockerfile
├── .dockerignore
├── requirements.txt
├── app.py
├── k8s/
│   └── base/
│       ├── namespace.yaml
│       ├── deployment.yaml
│       ├── service.yaml
│       └── ingress.yaml
├── scripts/
│   ├── 01-setup-cluster.sh
│   ├── 02-deploy.sh
│   └── test_resilience.py
└── README.md