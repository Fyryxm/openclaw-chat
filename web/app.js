// OpenClaw Chat Web App

class OpenClawChat {
    constructor() {
        // 状态
        this.ws = null;
        this.connected = false;
        this.clientId = null;
        this.sessionKey = null;
        
        // 会话和消息
        this.sessions = this.loadSessions();
        this.currentSessionId = this.sessions[0]?.id || null;
        this.messages = this.loadMessages(this.currentSessionId);
        
        // DOM 元素
        this.elements = {
            statusDot: document.getElementById('status-dot'),
            settingsBtn: document.getElementById('settings-btn'),
            settingsPanel: document.getElementById('settings-panel'),
            closeSettings: document.getElementById('close-settings'),
            serverUrl: document.getElementById('server-url'),
            connectionStatus: document.getElementById('connection-status'),
            connectBtn: document.getElementById('connect-btn'),
            disconnectBtn: document.getElementById('disconnect-btn'),
            sessionList: document.getElementById('session-list'),
            newSessionBtn: document.getElementById('new-session-btn'),
            messages: document.getElementById('messages'),
            loading: document.getElementById('loading'),
            input: document.getElementById('input'),
            sendBtn: document.getElementById('send-btn'),
            attachBtn: document.getElementById('attach-btn'),
            voiceBtn: document.getElementById('voice-btn'),
            sessionsContainer: document.getElementById('sessions-container'),
            addSessionBtn: document.getElementById('add-session-btn'),
            errorToast: document.getElementById('error-toast'),
        };
        
        // 初始化
        this.init();
    }
    
    // 初始化
    init() {
        // 加载保存的服务器地址
        // 自动检测或使用保存的地址
        let savedUrl = localStorage.getItem('serverUrl');
        if (!savedUrl) {
            // 自动检测当前主机
            const host = window.location.hostname || '192.168.10.204';
            savedUrl = `ws://${host}:18790`;
        }
        this.elements.serverUrl.value = savedUrl;
        
        // 绑定事件
        this.bindEvents();
        
        // 渲染会话列表
        this.renderSessions();
        this.renderSessionBlocks();
        
        // 渲染消息
        this.renderMessages();
        
        // 自动连接
        this.connect(savedUrl);
    }
    
    // 绑定事件
    bindEvents() {
        // 设置面板
        this.elements.settingsBtn.addEventListener('click', () => this.toggleSettings(true));
        this.elements.closeSettings.addEventListener('click', () => this.toggleSettings(false));
        
        // 连接
        this.elements.connectBtn.addEventListener('click', () => this.connect(this.elements.serverUrl.value));
        this.elements.disconnectBtn.addEventListener('click', () => this.disconnect());
        
        // 服务器地址变化
        this.elements.serverUrl.addEventListener('change', () => {
            localStorage.setItem('serverUrl', this.elements.serverUrl.value);
        });
        
        // 新建会话
        this.elements.newSessionBtn.addEventListener('click', () => this.createSession());
        this.elements.addSessionBtn.addEventListener('click', () => this.createSession());
        
        // 发送消息
        this.elements.sendBtn.addEventListener('click', () => this.sendMessage());
        this.elements.input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.sendMessage();
            }
        });
        
        // 输入框变化
        this.elements.input.addEventListener('input', () => {
            this.elements.sendBtn.disabled = !this.elements.input.value.trim();
            // 自动调整高度
            this.elements.input.style.height = 'auto';
            this.elements.input.style.height = Math.min(this.elements.input.scrollHeight, 120) + 'px';
        });
    }
    
    // WebSocket 连接
    connect(url) {
        if (this.ws) {
            this.ws.close();
        }
        
        this.setStatus('connecting');
        localStorage.setItem('serverUrl', url);
        
        try {
            this.ws = new WebSocket(url);
            
            this.ws.onopen = () => {
                console.log('WebSocket connected');
                this.setStatus('connected');
                this.connected = true;
                
                // 发送认证
                this.sendAuth();
            };
            
            this.ws.onmessage = (event) => {
                try {
                    const data = JSON.parse(event.data);
                    this.handleMessage(data);
                } catch (e) {
                    console.error('Failed to parse message:', e);
                }
            };
            
            this.ws.onclose = () => {
                console.log('WebSocket disconnected');
                this.setStatus('disconnected');
                this.connected = false;
                
                // 尝试重连
                setTimeout(() => {
                    if (!this.connected) {
                        this.connect(url);
                    }
                }, 3000);
            };
            
            this.ws.onerror = (error) => {
                console.error('WebSocket error:', error);
                this.showError('连接错误');
            };
            
        } catch (e) {
            this.showError('连接失败: ' + e.message);
        }
    }
    
    disconnect() {
        if (this.ws) {
            this.ws.close();
            this.ws = null;
        }
        this.connected = false;
        this.setStatus('disconnected');
    }
    
    // 发送认证
    sendAuth() {
        if (!this.ws || !this.connected) return;
        
        this.ws.send(JSON.stringify({
            type: 'auth',
            sessionKey: this.currentSessionId
        }));
    }
    
    // 处理消息
    handleMessage(data) {
        console.log('Received:', data);
        
        switch (data.type) {
            case 'connected':
                this.clientId = data.clientId;
                break;
                
            case 'auth_success':
                this.sessionKey = data.sessionKey;
                this.setStatus('connected');
                if (!this.currentSessionId) {
                    // 创建默认会话
                    this.createSession();
                }
                break;
                
            case 'reply':
                this.hideLoading();
                if (data.content) {
                    this.addMessage('ai', data.content);
                }
                break;
                
            case 'error':
                this.hideLoading();
                this.showError(data.message || data.error || 'Unknown error');
                break;
                
            case 'pong':
                // 心跳响应，忽略
                break;
                
            default:
                console.log('Unknown message type:', data.type);
        }
    }
    
    // 发送消息
    sendMessage() {
        const text = this.elements.input.value.trim();
        if (!text || !this.connected) return;
        
        // 添加用户消息
        this.addMessage('user', text);
        
        // 清空输入框
        this.elements.input.value = '';
        this.elements.input.style.height = 'auto';
        this.elements.sendBtn.disabled = true;
        
        // 显示加载
        this.showLoading();
        
        // 发送到服务器
        this.ws.send(JSON.stringify({
            type: 'chat',
            sessionKey: this.sessionKey,
            content: text
        }));
    }
    
    // 添加消息
    addMessage(sender, content) {
        const message = {
            id: Date.now().toString(),
            sessionId: this.currentSessionId,
            sender: sender,
            type: 'text',
            content: content,
            timestamp: new Date().toISOString()
        };
        
        this.messages.push(message);
        this.saveMessages();
        this.renderMessages();
        
        // 更新会话预览
        this.updateSessionPreview(content);
        
        // 滚动到底部
        this.scrollToBottom();
    }
    
    // 渲染消息
    renderMessages() {
        const container = this.elements.messages;
        container.innerHTML = '';
        
        for (const msg of this.messages) {
            const div = document.createElement('div');
            div.className = `message ${msg.sender}`;
            
            const time = new Date(msg.timestamp).toLocaleTimeString('zh-CN', {
                hour: '2-digit',
                minute: '2-digit'
            });
            
            div.innerHTML = `
                <div class="message-content">${this.escapeHtml(msg.content)}</div>
                <span class="message-time">${time}</span>
            `;
            
            container.appendChild(div);
        }
    }
    
    // 渲染会话列表
    renderSessions() {
        const container = this.elements.sessionList;
        container.innerHTML = '';
        
        for (const session of this.sessions) {
            const div = document.createElement('div');
            div.className = 'session-item' + (session.id === this.currentSessionId ? ' active' : '');
            div.innerHTML = `
                <div>
                    <div class="session-title">${this.escapeHtml(session.title)}</div>
                    <div class="session-preview">${this.escapeHtml(session.preview || '')}</div>
                </div>
            `;
            div.addEventListener('click', () => this.selectSession(session.id));
            container.appendChild(div);
        }
    }
    
    // 渲染会话块
    renderSessionBlocks() {
        const container = this.elements.sessionsContainer;
        container.innerHTML = '';
        
        for (const session of this.sessions) {
            const div = document.createElement('div');
            div.className = 'session-block' + (session.id === this.currentSessionId ? ' active' : '');
            
            const time = session.lastTime 
                ? new Date(session.lastTime).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
                : '';
            
            div.innerHTML = `
                <span class="title">${this.escapeHtml(session.title)}</span>
                <span class="time">${time}</span>
                ${session.unread > 0 ? '<span class="unread"></span>' : ''}
            `;
            div.addEventListener('click', () => this.selectSession(session.id));
            container.appendChild(div);
        }
    }
    
    // 创建会话
    createSession(title = null) {
        const session = {
            id: Date.now().toString(),
            title: title || '新会话',
            preview: '',
            lastTime: null,
            unread: 0
        };
        
        this.sessions.unshift(session);
        this.currentSessionId = session.id;
        this.messages = [];
        
        this.saveSessions();
        this.saveMessages();
        this.renderSessions();
        this.renderSessionBlocks();
        this.renderMessages();
        
        // 重新认证
        this.sendAuth();
        
        // 关闭设置面板
        this.toggleSettings(false);
    }
    
    // 选择会话
    selectSession(sessionId) {
        this.currentSessionId = sessionId;
        this.messages = this.loadMessages(sessionId);
        
        // 更新未读
        const session = this.sessions.find(s => s.id === sessionId);
        if (session) {
            session.unread = 0;
        }
        
        this.saveSessions();
        this.renderSessions();
        this.renderSessionBlocks();
        this.renderMessages();
        
        // 重新认证
        this.sendAuth();
        
        // 关闭设置面板
        this.toggleSettings(false);
    }
    
    // 更新会话预览
    updateSessionPreview(text) {
        const session = this.sessions.find(s => s.id === this.currentSessionId);
        if (session) {
            session.preview = text.substring(0, 30);
            session.lastTime = Date.now();
            this.saveSessions();
            this.renderSessionBlocks();
        }
    }
    
    // 设置状态
    setStatus(status) {
        const dot = this.elements.statusDot;
        const statusText = this.elements.connectionStatus;
        
        dot.classList.remove('connected', 'connecting');
        
        switch (status) {
            case 'connected':
                dot.classList.add('connected');
                statusText.textContent = '已连接';
                statusText.className = 'status connected';
                this.elements.connectBtn.classList.add('hidden');
                this.elements.disconnectBtn.classList.remove('hidden');
                break;
                
            case 'connecting':
                dot.classList.add('connecting');
                statusText.textContent = '连接中...';
                statusText.className = 'status';
                break;
                
            case 'disconnected':
                statusText.textContent = '未连接';
                statusText.className = 'status disconnected';
                this.elements.connectBtn.classList.remove('hidden');
                this.elements.disconnectBtn.classList.add('hidden');
                break;
        }
    }
    
    // 显示/隐藏设置
    toggleSettings(show) {
        this.elements.settingsPanel.classList.toggle('hidden', !show);
    }
    
    // 显示加载
    showLoading() {
        this.elements.loading.classList.remove('hidden');
    }
    
    // 隐藏加载
    hideLoading() {
        this.elements.loading.classList.add('hidden');
    }
    
    // 显示错误
    showError(message) {
        const toast = this.elements.errorToast;
        toast.textContent = message;
        toast.classList.remove('hidden');
        
        setTimeout(() => {
            toast.classList.add('hidden');
        }, 3000);
    }
    
    // 滚动到底部
    scrollToBottom() {
        const container = this.elements.messages.parentElement;
        container.scrollTop = container.scrollHeight;
    }
    
    // HTML 转义
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
    
    // 存储
    loadSessions() {
        const saved = localStorage.getItem('openclaw_sessions');
        return saved ? JSON.parse(saved) : [];
    }
    
    saveSessions() {
        localStorage.setItem('openclaw_sessions', JSON.stringify(this.sessions));
    }
    
    loadMessages(sessionId) {
        if (!sessionId) return [];
        const saved = localStorage.getItem('openclaw_messages_' + sessionId);
        return saved ? JSON.parse(saved) : [];
    }
    
    saveMessages() {
        if (!this.currentSessionId) return;
        localStorage.setItem('openclaw_messages_' + this.currentSessionId, JSON.stringify(this.messages));
    }
}

// 启动应用
document.addEventListener('DOMContentLoaded', () => {
    window.app = new OpenClawChat();
});