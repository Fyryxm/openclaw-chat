import Foundation

// 消息模型
struct Message: Identifiable, Codable {
    let id: UUID
    let sessionId: UUID
    let timestamp: Date
    let sender: Sender
    let type: MessageType
    let content: String
    var metadata: MessageMetadata?
    
    init(sessionId: UUID, sender: Sender, type: MessageType, content: String, metadata: MessageMetadata? = nil) {
        self.id = UUID()
        self.sessionId = sessionId
        self.timestamp = Date()
        self.sender = sender
        self.type = type
        self.content = content
        self.metadata = metadata
    }
}

enum Sender: String, Codable {
    case user
    case openclaw
}

enum MessageType: String, Codable {
    case text
    case voice
    case file
}

struct MessageMetadata: Codable {
    var fileName: String?
    var fileType: String?
    var fileSize: Int?
    var duration: Double?
}

// 会话模型
struct Session: Identifiable, Codable {
    let id: UUID
    var title: String
    var createdAt: Date
    var lastMessage: String?
    var lastMessageAt: Date?
    var unreadCount: Int
    
    init(title: String? = nil) {
        self.id = UUID()
        self.title = title ?? "新会话"
        self.createdAt = Date()
        self.lastMessage = nil
        self.lastMessageAt = nil
        self.unreadCount = 0
    }
}

// WebSocket 消息协议
struct WSMessage: Codable {
    var type: String
    var sessionKey: String?
    var content: String?
    var id: String?
    var timestamp: Int64?
    var message: String?
    var error: String?
}