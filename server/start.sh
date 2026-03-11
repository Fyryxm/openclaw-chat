#!/bin/bash
# OpenClaw Chat Server 启动脚本

cd ~/projects/openclaw-chat/server

# 获取 Gateway Token
GATEWAY_TOKEN=$(cat ~/.openclaw/openclaw.json 2>/dev/null | jq -r '.gateway.auth.token // ""')

export GATEWAY_PORT=18789
export GATEWAY_TOKEN="$GATEWAY_TOKEN"

echo "Starting OpenClaw Chat Server..."
echo "Gateway: http://127.0.0.1:$GATEWAY_PORT"
echo ""

node index.js