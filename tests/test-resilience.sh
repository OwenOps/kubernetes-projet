#!/bin/bash
TARGET="http://192.168.56.10:30080/health"
echo "=== Test de résilience continue sur $TARGET (CTRL+C pour arrêter) ==="

while true; do
  DATE=$(date +'%H:%M:%S')
  HTTP_STATUS=$(curl -o /dev/null -s -w "%{http_code}" --max-time 2 "$TARGET")
  
  if [ "$HTTP_STATUS" -eq 200 ]; then
    echo "[$DATE] OK - HTTP 200"
  else
    echo "[$DATE] ÉCHEC - HTTP $HTTP_STATUS (Panne ou délai dépassé)"
  fi
  sleep 0.5
done