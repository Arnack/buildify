#!/bin/bash

# Временное решение для Docker Hub rate limit
# Настраивает зеркало Docker Hub

echo "🔧 Настройка Docker зеркала для обхода rate limit..."

# Создаём конфигурацию daemon.json
mkdir -p /etc/docker

cat > /etc/docker/daemon.json << EOF
{
  "registry-mirrors": [
    "https://mirror.gcr.io"
  ]
}
EOF

echo "✅ Конфигурация создана"

# Перезапускаем Docker daemon
systemctl restart docker

echo "✅ Docker daemon перезапущен"
echo ""
echo "Теперь попробуйте снова:"
echo "  sudo ./deploy-docker.sh"

