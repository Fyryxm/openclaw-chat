import Foundation
import SwiftUI

@MainActor
class ChatViewModel: ObservableObject {
    // 连接状态
    @Published var isConnected: Bool = false
    @Published var isLoading: Bool = false
    @Published var errorMessage: String?
    
    // 会话和消息
    @Published var sessions: [Session] = []
    @Published var currentSession: Session?
    @Published var messages: [Message] = []
    
    // WebSocket
    private var webSocket: URLSessionWebSocketTask?
    private let serverURL: String
    
    // 存储
    private let defaults = UserDefaults.standard
    private let sessionsKey = "openclaw_chat_sessions"
    private let messagesKeyPrefix = "openclaw_chat_messages_"
    
    init(serverURL: String = "ws://127.0.0.1:18790") {
        self.serverURL = serverURL
        loadSessions()
        connect()
    }
    
    // MARK: - 连接
    
    func connect() {
        guard let url = URL(string: serverURL) else {
            self.errorMessage = "Invalid server URL"
            return
        }
        
        let session = URLSession.shared
        webSocket = session.webSocketTask(with: url)
        
        webSocket?.resume()
        
        // 接收消息
        receiveMessage()
        
        // 发送认证
        sendAuth()
    }
    
    private func sendAuth() {
        let authMsg = WSMessage(
            type: "auth",
            sessionKey: currentSession?.id.uuidString
        )
        
        guard let data = try? JSONEncoder().encode(authMsg) else { return }
        
        webSocket?.send(.data(data)) { [weak self] error in
            if let error = error {
                DispatchQueue.main.async {
                    self?.errorMessage = "Auth failed: \(error.localizedDescription)"
                }
            }
        }
    }
    
    private func receiveMessage() {
        webSocket?.receive { [weak self] result in
            switch result {
            case .success(let message):
                self?.handleWebSocketMessage(message)
                self?.receiveMessage() // 继续接收
                
            case .failure(let error):
                DispatchQueue.main.async {
                    self?.isConnected = false
                    self?.errorMessage = "Connection lost: \(error.localizedDescription)"
                    
                    // 尝试重连
                    DispatchQueue.main.asyncAfter(deadline: .now() + 3) {
                        self?.connect()
                    }
                }
            }
        }
    }
    
    private func handleWebSocketMessage(_ message: URLSessionWebSocketTask.Message) {
        switch message {
        case .data(let data):
            guard let wsMsg = try? JSONDecoder().decode(WSMessage.self, from: data) else { return }
            
            DispatchQueue.main.async {
                self.handleServerMessage(wsMsg)
            }
            
        case .string(let text):
            guard let data = text.data(using: .utf8),
                  let wsMsg = try? JSONDecoder().decode(WSMessage.self, from: data) else { return }
            
            DispatchQueue.main.async {
                self.handleServerMessage(wsMsg)
            }
            
        @unknown default:
            break
        }
    }
    
    private func handleServerMessage(_ msg: WSMessage) {
        switch msg.type {
        case "connected":
            print("Connected to server, clientId: \(msg.id ?? "unknown")")
            
        case "auth_success":
            isConnected = true
            errorMessage = nil
            print("Authenticated successfully")
            
        case "reply":
            isLoading = false
            
            if let content = msg.content {
                let reply = Message(
                    sessionId: currentSession?.id ?? UUID(),
                    sender: .openclaw,
                    type: .text,
                    content: content
                )
                messages.append(reply)
                updateSessionLastMessage(content)
                saveMessages()
            }
            
        case "error":
            isLoading = false
            errorMessage = msg.message ?? msg.error ?? "Unknown error"
            
        case "pong":
            // 心跳响应，忽略
            break
            
        default:
            print("Unknown message type: \(msg.type)")
        }
    }
    
    // MARK: - 发送消息
    
    func send(_ text: String) {
        guard isConnected else {
            errorMessage = "Not connected"
            return
        }
        
        // 创建或使用现有会话
        if currentSession == nil {
            createNewSession()
        }
        
        // 添加用户消息
        let userMsg = Message(
            sessionId: currentSession!.id,
            sender: .user,
            type: .text,
            content: text
        )
        messages.append(userMsg)
        updateSessionLastMessage(text)
        saveMessages()
        
        // 发送到服务器
        isLoading = true
        errorMessage = nil
        
        let wsMsg = WSMessage(
            type: "chat",
            sessionKey: currentSession?.id.uuidString,
            content: text
        )
        
        guard let data = try? JSONEncoder().encode(wsMsg) else { return }
        
        webSocket?.send(.data(data)) { [weak self] error in
            if let error = error {
                DispatchQueue.main.async {
                    self?.isLoading = false
                    self?.errorMessage = "Send failed: \(error.localizedDescription)"
                }
            }
        }
    }
    
    // MARK: - 会话管理
    
    func createNewSession(title: String? = nil) {
        let newSession = Session(title: title)
        sessions.insert(newSession, at: 0)
        currentSession = newSession
        messages = []
        saveSessions()
    }
    
    func selectSession(_ session: Session) {
        currentSession = session
        
        // 加载该会话的消息
        if let saved = defaults.data(forKey: messagesKeyPrefix + session.id.uuidString),
           let decoded = try? JSONDecoder().decode([Message].self, from: saved) {
            messages = decoded
        } else {
            messages = []
        }
        
        // 更新未读数为 0
        if let index = sessions.firstIndex(where: { $0.id == session.id }) {
            sessions[index].unreadCount = 0
            saveSessions()
        }
        
        // 重新认证（使用现有会话）
        sendAuth()
    }
    
    func deleteSession(_ session: Session) {
        sessions.removeAll { $0.id == session.id }
        defaults.removeObject(forKey: messagesKeyPrefix + session.id.uuidString)
        
        if currentSession?.id == session.id {
            currentSession = sessions.first
            if let current = currentSession {
                selectSession(current)
            }
        }
        
        saveSessions()
    }
    
    func renameSession(_ session: Session, newTitle: String) {
        if let index = sessions.firstIndex(where: { $0.id == session.id }) {
            sessions[index].title = newTitle
            saveSessions()
        }
    }
    
    private func updateSessionLastMessage(_ text: String) {
        guard let session = currentSession,
              let index = sessions.firstIndex(where: { $0.id == session.id }) else { return }
        
        sessions[index].lastMessage = String(text.prefix(50))
        sessions[index].lastMessageAt = Date()
        saveSessions()
    }
    
    // MARK: - 存储
    
    private func loadSessions() {
        if let data = defaults.data(forKey: sessionsKey),
           let decoded = try? JSONDecoder().decode([Session].self, from: data) {
            sessions = decoded
            currentSession = sessions.first
            
            // 加载当前会话的消息
            if let current = currentSession,
               let msgData = defaults.data(forKey: messagesKeyPrefix + current.id.uuidString),
               let msgDecoded = try? JSONDecoder().decode([Message].self, from: msgData) {
                messages = msgDecoded
            }
        }
    }
    
    private func saveSessions() {
        guard let data = try? JSONEncoder().encode(sessions) else { return }
        defaults.set(data, forKey: sessionsKey)
    }
    
    private func saveMessages() {
        guard let session = currentSession,
              let data = try? JSONEncoder().encode(messages) else { return }
        defaults.set(data, forKey: messagesKeyPrefix + session.id.uuidString)
    }
}