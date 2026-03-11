/**
 * OpenClaw Chat Server
 * 
 * 功能：
 * 1. 接收 iPhone App 的 WebSocket 连接
 * 2. 通过 OpenClaw CLI 发送消息
 * 3. 将回复发送回 iPhone App
 * 
 * MVP 版本：使用 openclaw agent 命令
 */

const WebSocket = require('ws');
const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { v4: uuidv4 } = require('uuid');

// 配置
const CONFIG = {
    port: process.env.PORT || 18790,
    openclawPath: process.env.OPENCLAW_PATH || path.join(require('os').homedir(), '.npm-global/bin/openclaw'),
    gatewayPort: process.env.GATEWAY_PORT || 18789,
    gatewayToken: process.env.GATEWAY_TOKEN || '',
    userId: process.env.TELEGRAM_USER_ID || '',  // 用户 Telegram ID
    heartbeatInterval: 30000,
    connectionTimeout: 60000,
    staticDir: process.env.STATIC_DIR || path.join(__dirname, '../web'),
};

// 尝试从配置文件加载
try {
    const configPath = path.join(__dirname, 'config.json');
    if (fs.existsSync(configPath)) {
        const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
        Object.assign(CONFIG, config);
    }
} catch (e) {
    // 配置文件不存在或无效，使用默认值
}

// 客户端连接管理
const clients = new Map();

// MIME 类型
const MIME_TYPES = {
    '.html': 'text/html',
    '.css': 'text/css',
    '.js': 'application/javascript',
    '.json': 'application/json',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
};

// 创建 HTTP 服务器
const server = http.createServer((req, res) => {
    // 静态文件服务
    let filePath = req.url === '/' ? '/index.html' : req.url;
    filePath = path.join(CONFIG.staticDir, filePath);
    
    // 安全检查：防止目录遍历
    if (!filePath.startsWith(CONFIG.staticDir)) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
    }
    
    // 读取文件
    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    
    fs.readFile(filePath, (err, data) => {
        if (err) {
            if (err.code === 'ENOENT') {
                res.writeHead(404);
                res.end('Not Found');
            } else {
                res.writeHead(500);
                res.end('Internal Server Error');
            }
            return;
        }
        
        res.writeHead(200, { 'Content-Type': contentType });
        res.end(data);
    });
});

// 创建 WebSocket 服务器
const wss = new WebSocket.Server({ server });

/**
 * 调用 OpenClaw agent 命令
 */
async function sendToOpenClaw(sessionKey, message) {
    return new Promise((resolve, reject) => {
        const args = [
            'agent',
            '--session-id', sessionKey,
            '--message', message,
        ];
        
        console.log(`[OpenClaw] Calling: openclaw ${args.slice(0, 4).join(' ')}...`);
        
        const proc = spawn(CONFIG.openclawPath, args, {
            env: {
                ...process.env,
                OPENCLAW_GATEWAY_URL: `http://127.0.0.1:${CONFIG.gatewayPort}`,
                OPENCLAW_GATEWAY_TOKEN: CONFIG.gatewayToken,
            },
        });
        
        let stdout = '';
        let stderr = '';
        
        proc.stdout.on('data', (data) => { 
            stdout += data;
            // 实时输出
            process.stdout.write(data);
        });
        
        proc.stderr.on('data', (data) => { 
            stderr += data;
            process.stderr.write(data);
        });
        
        const timeout = setTimeout(() => {
            proc.kill();
            reject(new Error('OpenClaw timeout (60s)'));
        }, 60000);
        
        proc.on('close', (code) => {
            clearTimeout(timeout);
            
            if (code === 0 || stdout) {
                // 成功或有输出
                const content = stdout.trim();
                
                // 尝试解析 JSON（如果有）
                try {
                    const json = JSON.parse(content);
                    resolve(json);
                } catch (e) {
                    // 不是 JSON，返回纯文本
                    resolve({ content });
                }
            } else {
                reject(new Error(stderr || `openclaw exited with code ${code}`));
            }
        });
        
        proc.on('error', (err) => {
            clearTimeout(timeout);
            reject(err);
        });
    });
}

/**
 * 生成唯一客户端 ID
 */
function generateClientId() {
    return `client_${uuidv4().substring(0, 8)}`;
}

/**
 * 处理客户端消息
 */
async function handleMessage(ws, data) {
    try {
        const msg = JSON.parse(data.toString());
        const clientId = ws.clientId;
        
        console.log(`[${new Date().toISOString()}] ${clientId}:`, msg.type, msg.type === 'chat' ? `"${msg.content?.substring(0, 30)}..."` : '');
        
        switch (msg.type) {
            case 'auth':
                // 认证
                ws.isAuthenticated = true;
                
                // 使用配置的用户 ID（从环境变量或配置文件读取）
                // 示例: TELEGRAM_USER_ID=1234567890
                const userId = process.env.TELEGRAM_USER_ID || CONFIG.userId;
                
                if (!userId) {
                    ws.send(JSON.stringify({ 
                        type: 'error', 
                        message: 'Server not configured. Set TELEGRAM_USER_ID in config.json or environment.' 
                    }));
                    ws.close();
                    return;
                }
                
                ws.sessionKey = `agent:main:telegram:direct:${userId}`;
                
                ws.send(JSON.stringify({
                    type: 'auth_success',
                    sessionKey: ws.sessionKey,
                    message: 'Connected to OpenClaw',
                    timestamp: Date.now(),
                }));
                
                console.log(`[${new Date().toISOString()}] ${clientId} authenticated, session: ${ws.sessionKey}`);
                break;
                
            case 'chat':
                if (!ws.isAuthenticated) {
                    ws.send(JSON.stringify({ type: 'error', message: 'Not authenticated' }));
                    return;
                }
                
                if (!msg.content || msg.content.trim() === '') {
                    ws.send(JSON.stringify({ type: 'error', message: 'Empty message' }));
                    return;
                }
                
                // 发送消息到 OpenClaw
                try {
                    const startTime = Date.now();
                    const reply = await sendToOpenClaw(ws.sessionKey, msg.content);
                    const elapsed = Date.now() - startTime;
                    
                    console.log(`[${new Date().toISOString()}] Reply received (${elapsed}ms)`);
                    
                    ws.send(JSON.stringify({
                        type: 'reply',
                        id: uuidv4(),
                        sessionKey: ws.sessionKey,
                        content: reply.content || reply.message || JSON.stringify(reply),
                        timestamp: Date.now(),
                        elapsed: elapsed,
                    }));
                } catch (error) {
                    console.error(`[${new Date().toISOString()}] OpenClaw error:`, error.message);
                    ws.send(JSON.stringify({
                        type: 'error',
                        message: 'Failed to get reply from OpenClaw',
                        error: error.message,
                    }));
                }
                break;
                
            case 'ping':
                ws.send(JSON.stringify({ type: 'pong', timestamp: Date.now() }));
                break;
                
            case 'session_list':
                // 列出会话（可选功能）
                ws.send(JSON.stringify({ 
                    type: 'session_list', 
                    sessions: Array.from(clients.entries()).map(([id, client]) => ({
                        id,
                        sessionKey: client.sessionKey,
                        connected: client.isAuthenticated,
                    }))
                }));
                break;
                
            default:
                ws.send(JSON.stringify({ type: 'error', message: `Unknown type: ${msg.type}` }));
        }
    } catch (error) {
        console.error('Message handling error:', error);
        ws.send(JSON.stringify({ type: 'error', message: 'Invalid message format' }));
    }
}

/**
 * 处理新连接
 */
wss.on('connection', (ws, req) => {
    const clientId = generateClientId();
    ws.clientId = clientId;
    ws.isAuthenticated = false;
    ws.connectedAt = Date.now();
    ws.sessionKey = null;
    
    clients.set(clientId, ws);
    
    const clientIp = req.socket.remoteAddress;
    console.log(`[${new Date().toISOString()}] Client connected: ${clientId} from ${clientIp}`);
    console.log(`Active clients: ${clients.size}`);
    
    // 发送欢迎消息
    ws.send(JSON.stringify({
        type: 'connected',
        clientId: clientId,
        message: 'Welcome to OpenClaw Chat Server',
        timestamp: Date.now(),
    }));
    
    // 心跳
    ws.isAlive = true;
    ws.on('pong', () => { ws.isAlive = true; });
    
    // 消息处理
    ws.on('message', (data) => handleMessage(ws, data));
    
    // 断开连接
    ws.on('close', () => {
        console.log(`[${new Date().toISOString()}] Client disconnected: ${clientId}`);
        clients.delete(clientId);
        console.log(`Active clients: ${clients.size}`);
    });
    
    // 错误处理
    ws.on('error', (error) => {
        console.error(`WebSocket error for ${clientId}:`, error.message);
    });
    
    // 超时检测
    ws.timeoutCheck = setTimeout(() => {
        if (!ws.isAuthenticated) {
            console.log(`Client ${clientId} timeout (not authenticated in 60s)`);
            ws.close();
        }
    }, CONFIG.connectionTimeout);
});

/**
 * 心跳检测
 */
const heartbeatInterval = setInterval(() => {
    wss.clients.forEach((ws) => {
        if (ws.isAlive === false) {
            console.log(`Terminating inactive client: ${ws.clientId}`);
            return ws.terminate();
        }
        ws.isAlive = false;
        ws.ping();
    });
}, CONFIG.heartbeatInterval);

wss.on('close', () => {
    clearInterval(heartbeatInterval);
});

/**
 * 启动服务器
 */
server.listen(CONFIG.port, () => {
    console.log('');
    console.log('╔════════════════════════════════════════╗');
    console.log('║        OpenClaw Chat Server             ║');
    console.log('╠════════════════════════════════════════╣');
    console.log(`║ Port:        ${CONFIG.port.toString().padEnd(27)}║`);
    console.log(`║ Gateway:     http://127.0.0.1:${CONFIG.gatewayPort.toString().padEnd(16)}║`);
    console.log(`║ OpenClaw:    ${CONFIG.openclawPath.substring(0, 27).padEnd(27)}║`);
    console.log('╚════════════════════════════════════════╝');
    console.log('');
    console.log('WebSocket: ws://127.0.0.1:' + CONFIG.port);
    console.log('');
    console.log('Waiting for connections...');
    console.log('');
});

/**
 * 优雅关闭
 */
process.on('SIGTERM', () => {
    console.log('SIGTERM received, shutting down...');
    wss.close(() => {
        server.close(() => process.exit(0));
    });
});

process.on('SIGINT', () => {
    console.log('\nSIGINT received, shutting down...');
    wss.close(() => {
        server.close(() => process.exit(0));
    });
});