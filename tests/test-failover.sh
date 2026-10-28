#!/bin/bash
TARGET="http://192.168.56.10:30080/health"

echo "=== Test de résilience en boucle continue sur $TARGET ==="
echo "Pressez [CTRL+C] pour arrêter le test."
echo "--------------------------------------------------------"

while true; do
  DATE=$(date +'%H:%M:%S')
  RESPONSE=$(curl -fsS --max-time 2 $TARGET 2>&1)
  
  if [ $? -eq 0 ]; then
    echo "[$DATE] OK - Réponse : $RESPONSE"
  else
    echo "[$DATE] ECHEC - Service indisponible !"
  fi
  sleep 1
done