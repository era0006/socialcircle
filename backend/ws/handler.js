const jwt = require('jsonwebtoken');

const onlineUsers = new Map();

function initWebSocket(wss) {
    wss.on('connection', (ws, req) => {
        const url = new URL(req.url, `http://${req.headers.host}`);
        const token = url.searchParams.get('token');
        
        if (!token) {
            ws.close();
            return;
        }
        
        try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            ws.userId = decoded.userId;
            onlineUsers.set(ws.userId, ws);
            broadcastOnlineCount();
            console.log(`✅ User ${ws.userId} connected. Online: ${onlineUsers.size}`);
        } catch (err) {
            console.error('WebSocket auth error:', err);
            ws.close();
            return;
        }
        
        ws.on('close', () => {
            onlineUsers.delete(ws.userId);
            broadcastOnlineCount();
            console.log(`❌ User ${ws.userId} disconnected. Online: ${onlineUsers.size}`);
        });
        
        ws.on('message', (data) => {
            try {
                const msg = JSON.parse(data);
                if (msg.type === 'ping') {
                    ws.send(JSON.stringify({ type: 'pong' }));
                }
            } catch (err) {
            }
        });
    });
}

function broadcastOnlineCount() {
    const message = JSON.stringify({ type: 'online_count', payload: { count: onlineUsers.size } });
    onlineUsers.forEach((ws) => {
        if (ws.readyState === 1) ws.send(message);
    });
}

function broadcastToAll(type, payload) {
    const message = JSON.stringify({ type, payload });
    console.log(`📨 Broadcasting ${type} to ${onlineUsers.size} users, payload:`, payload);
    onlineUsers.forEach((ws, userId) => {
        if (ws.readyState === 1) {
            ws.send(message);
            console.log(`   Sent to ${userId}`);
        }
    });
}

function notifyUser(userId, notification) {
    const ws = onlineUsers.get(userId);
    if (ws && ws.readyState === 1) {
        ws.send(JSON.stringify({ type: 'notification', ...notification }));
    }
}

module.exports = { initWebSocket, onlineUsers, broadcastToAll, notifyUser };