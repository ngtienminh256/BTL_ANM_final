
from fastapi import WebSocket
from typing import Dict, List


class QuanLyKetNoi:
    def __init__(self):
        # Lưu danh sách kết nối của từng phòng chat
        self.danh_sach_ket_noi: Dict[str, List[WebSocket]] = {}

    # Tiếp nhận kết nối của người dùng
    async def ket_noi(self, websocket: WebSocket, ma_phong: str):
        await websocket.accept()

        if ma_phong not in self.danh_sach_ket_noi:
            self.danh_sach_ket_noi[ma_phong] = []

        self.danh_sach_ket_noi[ma_phong].append(websocket)

    # Ngắt kết nối của người dùng
    def ngat_ket_noi(self, websocket: WebSocket, ma_phong: str) -> bool:
        da_xoa = False

        if ma_phong in self.danh_sach_ket_noi:
            if websocket in self.danh_sach_ket_noi[ma_phong]:
                self.danh_sach_ket_noi[ma_phong].remove(websocket)
                da_xoa = True

            # Xóa phòng chat nếu không còn người kết nối
            if not self.danh_sach_ket_noi[ma_phong]:
                del self.danh_sach_ket_noi[ma_phong]

        return da_xoa

    # Gửi tin nhắn đến những người khác trong phòng
    async def gui_tin_nhan_den_phong(
        self,
        tin_nhan: str,
        ma_phong: str,
        nguoi_gui: WebSocket
    ):
        if ma_phong not in self.danh_sach_ket_noi:
            return

        # Tạo bản sao danh sách kết nối
        danh_sach = self.danh_sach_ket_noi[ma_phong].copy()

        for ket_noi in danh_sach:

            # Không gửi lại tin nhắn cho người gửi
            if ket_noi is nguoi_gui:
                continue

            try:
                await ket_noi.send_text(tin_nhan)

            except Exception as loi:
                print("Lỗi gửi tin nhắn WebSocket:", loi)

                # Xóa kết nối không còn hoạt động
                self.ngat_ket_noi(ket_noi, ma_phong)


# Khởi tạo đối tượng quản lý kết nối dùng chung
quan_ly_ket_noi = QuanLyKetNoi()
