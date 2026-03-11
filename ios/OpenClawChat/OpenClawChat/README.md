# OpenClaw Chat App

与 OpenClaw 通信的 iOS 应用。

## 功能

- 文字消息
- 多会话管理
- 端到端加密（待实现）
- 语音消息（待实现）
- 文件传输（待实现）

## 构建

1. 用 Xcode 打开 \`OpenClawChat.xcodeproj\`
2. 选择目标设备
3. 构建并运行

## 配置

在 Settings 中配置服务器地址：
- 默认：\`ws://127.0.0.1:18790\`
- 如果服务器在远程，改为 \`ws://your-server-ip:18790\`

## 目录结构

\`\`\`
OpenClawChat/
├── OpenClawChatApp.swift   # App 入口
├── ContentView.swift       # 主界面
├── ChatViewModel.swift     # ViewModel
├── Models.swift            # 数据模型
├── Views.swift             # UI 组件
├── SettingsView.swift      # 设置界面
└── Info.plist              # App 配置
\`\`\`

## 代码量

| 文件 | 行数 |
|------|------|
| OpenClawChatApp.swift | ~10 |
| ContentView.swift | ~120 |
| ChatViewModel.swift | ~230 |
| Models.swift | ~50 |
| Views.swift | ~140 |
| SettingsView.swift | ~90 |
| **总计** | **~640 行** |