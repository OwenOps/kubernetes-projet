#!/bin/bash
echo "=== Nettoyage des pods bloqués dans le namespace ai-jobs ==="

# Supprime tous les pods qui ne sont pas en état Running
microk8s kubectl get pods -n ai-jobs | grep -E 'Terminating|Unknown|ContainerCreating' | awk '{print $1}' | xargs -r microk8s kubectl delete pod -n ai-jobs --force --grace-period=0

echo -e "\n=== État actuel des pods ==="
microk8s kubectl get pods -n ai-jobs -o wide