# OpenClaw Chat

你和我直接通信的 iOS App + 服务器。

## 架构

```
iPhone App (SwiftUI)
     ↓ WebSocket
服务器 (Node.js)
     ↓ OpenClaw CLI
OpenClaw (你的电脑)
```

## 快速开始

### 1. 启动服务器

```bash
cd ~/projects/openclaw-chat/server
./start.sh
```

### 2. 构建 iOS App

1. 用 Xcode 打开 `ios/OpenClawChat/OpenClawChat.xcodeproj`
2. 连接 iPhone
3. 构建并运行

### 3. 使用

- App 启动后自动连接服务器
- 输入消息发送给我
- 我回复的消息会显示在聊天窗口

## 代码量

| 组件 | 行数 |
|------|------|
| 服务器 | ~240 |
| iOS App | ~640 |
| **总计** | **~880 行** |

## 待实现

### Phase 2：端到端加密
- X25519 密钥交换
- ChaCha20-Poly1305 加密
- Keychain 安全存储

### Phase 3：语音消息
- Opus 编码
- 录制/播放 UI
- 分块传输

### Phase 4：文件传输
- 文件选择
- 分块上传
- 预览功能

## 文件结构

```
openclaw-chat/
├── server/
│   ├── index.js          # 主服务器
│   ├── package.json      # 依赖
│   ├── start.sh          # 启动脚本
│   └── README.md         # 服务器文档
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
└── README.md              # 本文件
```