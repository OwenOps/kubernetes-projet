#!/bin/bash
echo "=== Labellisation des nœuds du cluster ==="

microk8s kubectl label node k8s-master role=app-worker --overwrite
microk8s kubectl label node k8s-worker1 role=app-worker --overwrite

echo -e "\n=== Vérification des labels ==="
microk8s kubectl get nodes --show-labels