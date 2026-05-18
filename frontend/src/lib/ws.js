class WebSocketService {
    constructor() {
        this.socket = null;
        this.listeners = new Map();
        this.reconnectTimer = null;
        this.token = null;
        this.pingInterval = null;
    }

    connect(token) {
        this.token = token;
        if (this.socket?.readyState === WebSocket.OPEN) return;
        
        const wsUrl = `${process.env.NEXT_PUBLIC_WS_URL}?token=${token}`;
        console.log('Connecting to WebSocket:', wsUrl);
        this.socket = new WebSocket(wsUrl);

        this.socket.onopen = () => {
            console.log('✅ WebSocket connected');
            this.pingInterval = setInterval(() => {
                if (this.socket?.readyState === WebSocket.OPEN) {
                    this.socket.send(JSON.stringify({ type: 'ping' }));
                }
            }, 30000);
        };

        this.socket.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);
                console.log('📨 WS received:', data.type, data);
                const listeners = this.listeners.get(data.type) || [];
                listeners.forEach(cb => cb(data.payload || data));
            } catch (err) {
                console.error('WebSocket message error:', err);
            }
        };

        this.socket.onclose = () => {
            console.log('❌ WebSocket disconnected');
            if (this.pingInterval) clearInterval(this.pingInterval);
            if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
            this.reconnectTimer = setTimeout(() => this.connect(this.token), 3000);
        };

        this.socket.onerror = (error) => {
            console.error('WebSocket error:', error);
        };
    }

    on(type, callback) {
        if (!this.listeners.has(type)) {
            this.listeners.set(type, []);
        }
        this.listeners.get(type).push(callback);
    }

    off(type, callback) {
        const listeners = this.listeners.get(type);
        if (listeners) {
            this.listeners.set(type, listeners.filter(cb => cb !== callback));
        }
    }

    disconnect() {
        if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
        if (this.pingInterval) clearInterval(this.pingInterval);
        if (this.socket) {
            this.socket.close();
            this.socket = null;
        }
        this.listeners.clear();
    }
}

export const wsService = new WebSocketService();