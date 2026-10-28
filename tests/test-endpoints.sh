#!/bin/bash
MASTER_IP="192.168.56.10"
WORKER_IP="192.168.56.11"
DOMAIN="ai-jobs-a.local"

echo "=== 1. Test Ingress via Master ($MASTER_IP) ==="
curl -i -H "Host: $DOMAIN" http://$MASTER_IP/health

echo -e "\n\n=== 2. Test Ingress via Worker ($WORKER_IP) ==="
curl -i -H "Host: $DOMAIN" http://$WORKER_IP/health

echo -e "\n\n=== 3. Test NodePort direct (Port 30080) ==="
curl -s http://$MASTER_IP:30080/api/stats | head -n 5

echo -e "\n\n=== 4. Test de la répartition de charge (6 requêtes) ==="
for i in {1..6}; do
  curl -s -H "Host: $DOMAIN" http://$MASTER_IP/ | grep -o "Pod: [^|]*" || echo "Erreur de réponse"
  sleep 0.5
done