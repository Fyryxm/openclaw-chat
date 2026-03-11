# OpenClaw Chat

你和我直接通信的 iOS App + Web App + 服务器。

## 架构

```
┌─────────────────┐
│  iPhone App     │  SwiftUI 原生应用
│  (ios/)         │  支持后台运行
└────────┬────────┘
         │ WebSocket
┌────────▼────────┐
│  Web App        │  响应式 PWA
│  (web/)          │  手机浏览器直接访问
└────────┬────────┘
         │ WebSocket
┌────────▼────────┐
│  服务器         │  Node.js
│  (server/)      │  连接 OpenClaw Gateway
└────────┬────────┘
         │ OpenClaw CLI
┌────────▼────────┐
│  OpenClaw       │  你的 AI 助手
└─────────────────┘
```

## 快速开始

### 1. 配置服务器

```bash
cd openclaw-chat/server
cp config.example.json config.json
# 编辑 config.json，填入你的 Telegram User ID
```

### 2. 启动服务器

```bash
./start.sh
# 或手动启动：
# GATEWAY_TOKEN=$(jq -r '.gateway.auth.token' ~/.openclaw/openclaw.json) node index.js
```

### 3. 访问方式

**Web App（推荐测试）**
- 手机和电脑同一网络
- 访问 `http://<电脑IP>:18790`
- 例如：`http://192.168.1.100:18790`

**iOS App**
1. 用 Xcode 打开 `ios/OpenClawChat/OpenClawChat.xcodeproj`
2. 连接 iPhone
3. 构建并运行

## 配置说明

### config.json

| 字段 | 说明 |
|------|------|
| `userId` | Telegram User ID（从 Telegram Bot API 获取） |
| `port` | 服务器端口（默认 18790） |
| `gatewayPort` | OpenClaw Gateway 端口（默认 18789） |
| `gatewayToken` | Gateway 认证 Token（可选，自动读取） |

### 环境变量

也可以用环境变量覆盖配置：

```bash
TELEGRAM_USER_ID=1234567890 node index.js
```

## 代码量

| 组件 | 行数 |
|------|------|
| 服务器 | ~300 |
| Web App | ~500 |
| iOS App | ~640 |
| **总计** | **~1440 行** |

## 文件结构

```
openclaw-chat/
├── server/
│   ├── index.js           # 主服务器
│   ├── config.example.json # 配置模板
│   ├── package.json       # 依赖
│   ├── start.sh           # 启动脚本
│   └── README.md          # 服务器文档
│
├── web/
│   ├── index.html         # 主页面
│   ├── app.js             # 应用逻辑
│   └── style.css          # 样式
│
├── ios/
│   └── OpenClawChat/
│       ├── OpenClawChatApp.swift
│       ├── ContentView.swift
│       ├── ChatViewModel.swift
│       ├── Models.swift
│       ├── Views.swift
│       ├── SettingsView.swift
│       └── Info.plist
│
├── setup-port-forward.bat  # Windows 端口转发（可选）
└── README.md               # 本文件
```