import SwiftUI

struct MessageBubble: View {
    let message: Message
    
    var body: some View {
        HStack {
            if message.sender == .user {
                Spacer()
            }
            
            VStack(alignment: message.sender == .user ? .trailing : .leading, spacing: 4) {
                // 消息内容
                switch message.type {
                case .text:
                    Text(message.content)
                        .padding(.horizontal, 14)
                        .padding(.vertical, 10)
                        .background(message.sender == .user ? Color.blue : Color(.systemGray5))
                        .foregroundColor(message.sender == .user ? .white : .primary)
                        .cornerRadius(18)
                    
                case .voice:
                    // 语音播放器
                    HStack(spacing: 8) {
                        Image(systemName: "play.circle.fill")
                            .font(.title2)
                            .foregroundColor(.blue)
                        
                        VStack(alignment: .leading, spacing: 2) {
                            Text("语音消息")
                                .font(.caption)
                                .foregroundColor(.secondary)
                            if let duration = message.metadata?.duration {
                                Text(String(format: "%.0f秒", duration))
                                    .font(.caption2)
                                    .foregroundColor(.secondary)
                            }
                        }
                    }
                    .padding(.horizontal, 14)
                    .padding(.vertical, 10)
                    .background(Color(.systemGray5))
                    .cornerRadius(18)
                    
                case .file:
                    // 文件卡片
                    VStack(alignment: .leading, spacing: 6) {
                        HStack {
                            Image(systemName: "doc.fill")
                                .foregroundColor(.blue)
                            
                            VStack(alignment: .leading, spacing: 2) {
                                Text(message.metadata?.fileName ?? "文件")
                                    .font(.subheadline)
                                    .lineLimit(1)
                                
                                if let size = message.metadata?.fileSize {
                                    Text(ByteCountFormatter.string(fromByteCount: Int64(size), countStyle: .file))
                                        .font(.caption2)
                                        .foregroundColor(.secondary)
                                }
                            }
                        }
                        
                        HStack(spacing: 12) {
                            Button("预览") { /* TODO */ }
                            Button("保存") { /* TODO */ }
                        }
                        .font(.caption)
                    }
                    .padding(12)
                    .background(Color(.systemGray5))
                    .cornerRadius(12)
                }
                
                // 时间戳
                Text(message.timestamp, style: .time)
                    .font(.caption2)
                    .foregroundColor(.secondary)
            }
            
            if message.sender == .openclaw {
                Spacer()
            }
        }
    }
}

struct SessionBlock: View {
    let session: Session
    let isSelected: Bool
    
    var body: some View {
        VStack(spacing: 4) {
            // 标题
            Text(session.title)
                .font(.subheadline)
                .lineLimit(1)
            
            // 时间
            if let lastTime = session.lastMessageAt {
                Text(lastTime, style: .time)
                    .font(.caption2)
                    .foregroundColor(.secondary)
            }
            
            // 未读标记
            if session.unreadCount > 0 {
                Circle()
                    .fill(Color.red)
                    .frame(width: 8, height: 8)
            }
            
            // 最后消息预览
            if let lastMessage = session.lastMessage {
                Text(lastMessage)
                    .font(.caption2)
                    .foregroundColor(.secondary)
                    .lineLimit(1)
            }
        }
        .frame(width: 80, height: 80)
        .padding(8)
        .background(isSelected ? Color.blue.opacity(0.1) : Color(.systemGray6))
        .cornerRadius(12)
        .overlay(
            RoundedRectangle(cornerRadius: 12)
                .stroke(isSelected ? Color.blue : Color.clear, lineWidth: 2)
        )
    }
}

#Preview {
    VStack {
        MessageBubble(message: Message(
            sessionId: UUID(),
            sender: .user,
            type: .text,
            content: "帮我写个规划"
        ))
        
        MessageBubble(message: Message(
            sessionId: UUID(),
            sender: .openclaw,
            type: .text,
            content: "好的，我建议从以下方面入手..."
        ))
        
        HStack {
            SessionBlock(session: Session(title: "写小说"), isSelected: true)
            SessionBlock(session: Session(title: "编码"), isSelected: false)
        }
    }
    .padding()
}