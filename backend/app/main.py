import json
from pathlib import Path
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.staticfiles import StaticFiles
from app.connection_manager import quan_ly_ket_noi

TIEN_TO_HE_THONG = "__CHAT_CONTROL__:"
THU_MUC_FRONTEND = Path(__file__).resolve().parent.parent.parent / "frontend"
# Khởi tạo ứng dụng FastAPI
app = FastAPI(
    title="Chat Bao Mat",
    description="He thong chat bao mat dau cuoi E2EE",
    version="1.0.0"
)

# API kiểm tra trạng thái máy chủ
@app.get("/api/status")
def trang_chu():
    return {
        "message": "May chu Chat Bao Mat dang hoat dong!",
        "status": "success"
    }

# API kiểm tra trạng thái máy chủ
@app.get("/health")
def kiem_tra_may_chu():
    return {
        "status": "healthy"
    }

# WebSocket: Kết nối vào phòng chat
@app.websocket("/ws/{ma_phong}")
async def ket_noi_phong_chat(websocket: WebSocket, ma_phong: str):

    # Tiếp nhận kết nối
    await quan_ly_ket_noi.ket_noi(websocket, ma_phong)

    try:
        while True:

            # Nhận tin nhắn từ người dùng
            tin_nhan = await websocket.receive_text()

            # Chuyển tiếp tin nhắn đến những người khác trong phòng
            await quan_ly_ket_noi.gui_tin_nhan_den_phong(
                tin_nhan,
                ma_phong,
                websocket
            )

    except WebSocketDisconnect:
        print(f"WebSocket ngắt kết nối khỏi phòng: {ma_phong}")

    except Exception as loi:
        print(f"Lỗi WebSocket phòng {ma_phong}: {loi}")

    finally:
        # Luôn dọn dẹp kết nối khi kết thúc
        da_xoa = quan_ly_ket_noi.ngat_ket_noi(
            websocket,
            ma_phong
        )

        # Thông báo cho người còn lại trong phòng biết đối phương đã rời phòng
        if da_xoa and ma_phong in quan_ly_ket_noi.danh_sach_ket_noi:
            thong_bao_ngat_ket_noi = TIEN_TO_HE_THONG + json.dumps({
                "type": "peer_disconnected",
                "roomId": ma_phong
            })

            await quan_ly_ket_noi.gui_tin_nhan_den_phong(
                thong_bao_ngat_ket_noi,
                ma_phong,
                websocket
            )

        print(f"Đã dọn dẹp kết nối phòng: {ma_phong}")

# Phục vụ giao diện frontend cùng một cổng với WebSocket
app.mount(
    "/",
    StaticFiles(directory=str(THU_MUC_FRONTEND), html=True),
    name="frontend"
)

# Hiển thị các đường dẫn truy cập trên Terminal
print("\n========== MAY CHU CHAT BAO MAT ==========")
print("Giao dien:    http://127.0.0.1:8000/")
print("Trang thai:   http://127.0.0.1:8000/api/status")
print("Kiem tra:     http://127.0.0.1:8000/health")
print("Tai lieu API: http://127.0.0.1:8000/docs")
print("==========================================\n")