# OpenClaw Chat Server

与 OpenClaw 直接通信的 WebSocket 服务器。

## 功能

- 接收 iPhone App 连接
- 转发消息到 OpenClaw
- 返回回复到 iPhone App

## 运行

\`\`\`bash
cd ~/projects/openclaw-chat/server
npm install
npm start
\`\`\`

## 配置

环境变量：

- \`PORT\`: 服务器端口 (默认 18790)
- \`GATEWAY_PORT\`: OpenClaw Gateway 端口 (默认 18789)
- \`GATEWAY_TOKEN\`: OpenClaw Gateway Token

## WebSocket 消息格式

### 客户端 → 服务器

**认证：**
\`\`\`json
{"type": "auth", "sessionKey": "可选的会话ID"}
\`\`\`

**发送消息：**
\`\`\`json
{"type": "chat", "sessionKey": "会话ID", "content": "消息内容"}
\`\`\`

**心跳：**
\`\`\`json
{"type": "ping"}
\`\`\`

### 服务器 → 客户端

**连接成功：**
\`\`\`json
{"type": "connected", "clientId": "客户端ID", "message": "Welcome to OpenClaw Chat", "timestamp": 1234567890}
\`\`\`

**认证成功：**
\`\`\`json
{"type": "auth_success", "sessionKey": "会话ID", "message": "Connected to OpenClaw", "timestamp": 1234567890}
\`\`\`

**回复：**
\`\`\`json
{"type": "reply", "id": "消息ID", "sessionKey": "会话ID", "content": "回复内容", "timestamp": 1234567890}
\`\`\`

**错误：**
\`\`\`json
{"type": "error", "message": "错误信息"}
\`\`\`