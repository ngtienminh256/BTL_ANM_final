
// ==========================================
// CHAT BAO MAT - MODULE WEBSOCKET
// QUAN LY KET NOI VA TRUYEN NHAN DU LIEU
// ==========================================

// Luu ket noi WebSocket hien tai
let ws = null;

// ==========================================
// 1. KET NOI WEBSOCKET
// ==========================================
export function ketNoiWebSocket(maPhong, callbacks = {}) {
    if (ws !== null) {
        if (
            ws.readyState === WebSocket.CONNECTING ||
            ws.readyState === WebSocket.OPEN
        ) {
            console.log("WebSocket đang kết nối hoặc đã kết nối.");
            return;
        }

        // Ket noi cu dang dong hoac da dong
        ws = null;
    }

    const giaoThuc =
        window.location.protocol === "https:" ? "wss" : "ws";

    const diaChiMayChu = window.location.host;

    const diaChiWebSocket =
        `${giaoThuc}://${diaChiMayChu}/ws/${encodeURIComponent(maPhong)}`;

    ws = new WebSocket(diaChiWebSocket);

    const ketNoiHienTai = ws;

    ketNoiHienTai.onopen = function () {
        if (callbacks.onOpen) {
            callbacks.onOpen();
        }
    };

    ketNoiHienTai.onmessage = function (event) {
        if (callbacks.onMessage) {
            callbacks.onMessage(event.data);
        }
    };

    ketNoiHienTai.onerror = function (event) {
        if (callbacks.onError) {
            callbacks.onError(event);
        }
    };

    ketNoiHienTai.onclose = function () {
        if (ws !== ketNoiHienTai) {
            return;
        }

        ws = null;

        if (callbacks.onClose) {
            callbacks.onClose();
        }
    };
}

// ==========================================
// 2. GUI DU LIEU
// ==========================================
export function guiDuLieu(duLieu) {
    if (ws === null || ws.readyState !== WebSocket.OPEN) {
        throw new Error("WebSocket chưa kết nối!");
    }

    ws.send(duLieu);
}

// ==========================================
// 3. NGAT KET NOI
// ==========================================
export function ngatKetNoiWebSocket() {
    if (ws !== null) {
        ws.close();
    }
}

// ==========================================
// 4. KIEM TRA TRANG THAI KET NOI
// ==========================================
export function kiemTraKetNoi() {
    return ws !== null &&
        ws.readyState === WebSocket.OPEN;
}
