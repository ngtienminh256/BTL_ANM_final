// ==========================================
// IMPORT CAC MODULE
// ==========================================

import {
    taoCapKhoaRSA,
    taoFingerprintRSA,
    taoGoiTraoDoiKhoa,
    xacMinhGoiTraoDoiKhoa,
    nhapKhoaCongKhaiRSA
} from "./rsa.js";

import {
    taoCapKhoaECDH,
    taoBiMatChungECDH
} from "./ecdh.js";

import {
    taoKhoaAES
} from "./kdf.js";

import {
    maHoaTinNhan,
    giaiMaTinNhan
} from "./aes.js";

import {
    ketNoiWebSocket,
    guiDuLieu,
    ngatKetNoiWebSocket
} from "./websocket.js";
// ==========================================
// HAM KIEM TRA TRANG THAI CHAT (DEBUG)
// ==========================================
window.kiemTraTrangThaiChat = function () {
    console.log("========== TRANG THAI CHAT ==========");

    console.log(
        "Đã xác thực đối phương:",
        danhTinhDoiPhuongDaXacThuc
    );

    console.log(
        "Đã có khóa AES:",
        khoaAES !== null
    );

    console.log(
        "ID người đối phương:",
        maNguoiDungDoiPhuong
    );

    console.log(
        "Fingerprint đối phương:",
        fingerprintDoiPhuong
    );

    console.log("=====================================");
};
// ==========================================
// 1. LAY CAC PHAN TU HTML
// ==========================================
const roomInput = document.getElementById("roomInput");
const connectButton = document.getElementById("connectButton");
const disconnectButton = document.getElementById("disconnectButton");

const messageInput = document.getElementById("messageInput");
const sendButton = document.getElementById("sendButton");

const messages = document.getElementById("messages");
const connectionStatus = document.getElementById("connectionStatus");

const myFingerprint = document.getElementById("myFingerprint");
const peerFingerprintInput = document.getElementById("peerFingerprintInput");
const verifyFingerprintButton = document.getElementById("verifyFingerprintButton");
const identityStatus = document.getElementById("identityStatus");

// ==========================================
// 2. KHAI BAO BIEN
// ==========================================

// Danh tinh RSA cua nguoi dung
let khoaRSA = null;
let fingerprintRSA = null;

// Khoa ECDH cua phien hien tai
let khoaECDH = null;

// Danh tinh va khoa cua doi phuong
let maNguoiDung = crypto.randomUUID();
let maNguoiDungDoiPhuong = null;

let khoaAES = null;
let danhTinhDoiPhuongDaXacThuc = false;
window.kiemTraTrangThaiXacThuc = function () {
    console.log(
        "Trạng thái xác thực:",
        danhTinhDoiPhuongDaXacThuc
    );
};
window.datTrangThaiXacThuc = function (trangThai) {
    danhTinhDoiPhuongDaXacThuc = trangThai;
};

// ==========================================
// QUAN LY PHIEN TRAO DOI KHOA
// ==========================================

// Goi trao doi khoa cua minh
let goiTraoDoiCuaMinh = null;
let daGuiGoiTraoDoiKhoa = false;
let dangTaoGoiTraoDoiKhoa = null;
let canLamMoiKhoaECDH = false;

// Goi trao doi khoa cua doi phuong
let goiTraoDoiChoXacThuc = null;

// Fingerprint cua doi phuong
let fingerprintDoiPhuong = null;

// Ma phong hien tai
let maPhongHienTai = null;

// Khoa cong khai ECDH cua doi phuong
let khoaCongKhaiECDHDoiPhuong = null;

// Tien to thong diep he thong
const TIEN_TO_HE_THONG = "__CHAT_CONTROL__:";

// ==========================================
// 3. KHOI TAO DANH TINH VA KHOA ECDH
// ==========================================
async function khoiTaoDanhTinh() {
    try {
        myFingerprint.textContent =
            "Đang tạo cặp khóa RSA...";

        // Tao cap khoa RSA
        khoaRSA = await taoCapKhoaRSA();

        // Tao fingerprint RSA
        fingerprintRSA = await taoFingerprintRSA(
            khoaRSA.publicKey
        );

        // Tao cap khoa ECDH
        khoaECDH = await taoCapKhoaECDH();

        myFingerprint.textContent = fingerprintRSA;

        identityStatus.textContent =
            "Đã khởi tạo danh tính RSA và khóa ECDH thành công. Chưa xác thực đối phương.";

        console.log("RSA KEY PAIR: THANH CONG");
        console.log("ECDH KEY PAIR: THANH CONG");
        console.log("RSA FINGERPRINT:", fingerprintRSA);

        connectButton.disabled = false;

    } catch (loi) {
        console.error("Loi khoi tao danh tinh:", loi);

        myFingerprint.textContent =
            "Không thể khởi tạo danh tính.";

        identityStatus.textContent =
            "Khởi tạo danh tính thất bại.";

        connectButton.disabled = true;
    }
}

// ==========================================
// 4. HIEN THI THONG BAO HE THONG
// ==========================================
function hienThiThongBao(noiDung) {
    const thongBao = document.createElement("p");

    thongBao.className = "system-message";
    thongBao.textContent = noiDung;

    messages.appendChild(thongBao);
    messages.scrollTop = messages.scrollHeight;
}

// ==========================================
// 5. HIEN THI TIN NHAN
// ==========================================
function hienThiTinNhan(noiDung, loaiTinNhan) {
    const tinNhan = document.createElement("p");

    tinNhan.classList.add("message", loaiTinNhan);
    tinNhan.textContent = noiDung;

    messages.appendChild(tinNhan);
    messages.scrollTop = messages.scrollHeight;
}

// ==========================================
// 6. CAP NHAT TRANG THAI KET NOI
// ==========================================
function capNhatTrangThai(daKetNoi) {
    messageInput.disabled = !daKetNoi;
    sendButton.disabled = !daKetNoi;
    connectButton.disabled = daKetNoi;
    disconnectButton.disabled = !daKetNoi;
    roomInput.disabled = daKetNoi;
}

// ==========================================
// 7. GUI THONG DIEP HE THONG
// ==========================================
function guiThongDiepHeThong(duLieu) {
    const thongDiep =
        TIEN_TO_HE_THONG + JSON.stringify(duLieu);

    guiDuLieu(thongDiep);
}

// ==========================================
// 8. RESET TRANG THAI BAO MAT PHIEN
// ==========================================
function resetTrangThaiBaoMat(thongBaoTrangThai) {
    khoaAES = null;
    danhTinhDoiPhuongDaXacThuc = false;
    maNguoiDungDoiPhuong = null;
    khoaCongKhaiECDHDoiPhuong = null;
    fingerprintDoiPhuong = null;
    goiTraoDoiChoXacThuc = null;

    peerFingerprintInput.value = "";
    verifyFingerprintButton.disabled = true;

    if (thongBaoTrangThai) {
        identityStatus.textContent = thongBaoTrangThai;
    }
}

// ==========================================
// 9. TAO VA GUI GOI TRAO DOI KHOA
// ==========================================
async function guiGoiTraoDoiKhoa(lamMoiECDH = false) {

    // Neu goi khoa dang duoc tao, cho ket qua hien tai
    if (dangTaoGoiTraoDoiKhoa !== null) {
        await dangTaoGoiTraoDoiKhoa;
        return;
    }

    // Neu da gui goi khoa va khong can lam moi thi bo qua
    if (daGuiGoiTraoDoiKhoa && !lamMoiECDH) {
        console.log("Goi trao doi khoa da duoc gui truoc do.");
        return;
    }

    const phongMucTieu = maPhongHienTai;

    if (!phongMucTieu) {
        return;
    }

    // Danh dau dang tao goi khoa
    daGuiGoiTraoDoiKhoa = true;

    dangTaoGoiTraoDoiKhoa = (async function () {
        try {
            // Tao cap khoa ECDH moi neu can lam moi phien
            if (lamMoiECDH || !khoaECDH) {
                khoaECDH = await taoCapKhoaECDH();
            }

            if (maPhongHienTai !== phongMucTieu) {
                return;
            }

            const goiTin = await taoGoiTraoDoiKhoa(
                phongMucTieu,
                maNguoiDung,
                khoaECDH,
                khoaRSA
            );

            if (maPhongHienTai !== phongMucTieu) {
                return;
            }

            // Luu goi trao doi cua chinh minh
            goiTraoDoiCuaMinh = goiTin;
            canLamMoiKhoaECDH = false;

            // Gui goi khoa
            guiThongDiepHeThong({
                type: "key_exchange",
                goiTin: goiTin
            });

            console.log("DA GUI GOI TRAO DOI KHOA");
            console.log("GOI TRAO DOI KHOA:", goiTin);

        } catch (loi) {
            daGuiGoiTraoDoiKhoa = false;

            console.error("Loi gui goi trao doi khoa:", loi);

            hienThiThongBao(
                "Không thể gửi gói trao đổi khóa."
            );
        } finally {
            dangTaoGoiTraoDoiKhoa = null;
        }
    })();

    await dangTaoGoiTraoDoiKhoa;
}

// ==========================================
// 10. XU LY YEU CAU KHOA CONG KHAI
// ==========================================
async function xuLyYeuCauKhoa(duLieu) {

    if (duLieu.roomId !== maPhongHienTai) {
        return;
    }

    if (duLieu.senderId === maNguoiDung) {
        return;
    }

    // Neu chua co goi khoa hoac can lam moi phien thi tao cap khoa ECDH + goi moi
    if (canLamMoiKhoaECDH || goiTraoDoiCuaMinh === null) {
        await guiGoiTraoDoiKhoa(canLamMoiKhoaECDH);
        return;
    }

    // Neu da co trong cung phien khoi tao thi gui lai goi khoa hien tai
    guiThongDiepHeThong({
        type: "key_exchange",
        goiTin: goiTraoDoiCuaMinh
    });

    console.log("DA GUI LAI GOI TRAO DOI KHOA HIEN TAI");
}

// ==========================================
// 11. XU LY DOI PHUONG NGAT KET NOI
// ==========================================
function xuLyDoiPhuongNgatKetNoi(duLieu) {

    if (duLieu.roomId !== maPhongHienTai) {
        return;
    }

    resetTrangThaiBaoMat(
        "Đối phương đã ngắt kết nối khỏi phòng chat.\n" +
        "Đang chờ đối phương kết nối lại để thiết lập phiên mới."
    );

    // Huy goi khoa cu de tao khoa ECDH va nonce moi khi doi phuong quay lai
    goiTraoDoiCuaMinh = null;
    daGuiGoiTraoDoiKhoa = false;
    canLamMoiKhoaECDH = true;

    hienThiThongBao(
        "Đối phương đã ngắt kết nối khỏi phòng chat. Khóa phiên cũ đã được hủy."
    );

    console.log("DOI PHUONG DA NGAT KET NOI - DA RESET TRANG THAI PHIEN");
}

// ==========================================
// 12. XU LY GOI TRAO DOI KHOA NHAN DUOC
// ==========================================
async function xuLyGoiTraoDoiKhoa(duLieu) {
    try {
        const goiTin = duLieu.goiTin;

        if (!goiTin) {
            throw new Error("Không tìm thấy gói trao đổi khóa.");
        }

        if (goiTin.senderId === maNguoiDung) {
            return;
        }

        if (goiTin.roomId !== maPhongHienTai) {
            return;
        }

        const laKetNoiLai = goiTraoDoiChoXacThuc !== null;

        // Kiem tra goi trao doi khoa co trung lap hay khong
        if (laKetNoiLai) {
            const goiCu = goiTraoDoiChoXacThuc;

            const cungGoi =
                goiCu.senderId === goiTin.senderId &&
                JSON.stringify(goiCu.nonce) === JSON.stringify(goiTin.nonce) &&
                JSON.stringify(goiCu.signature) === JSON.stringify(goiTin.signature);

            // Neu dung la goi cu thi bo qua
            if (cungGoi) {
                console.log("Goi trao doi khoa trung lap. Bo qua.");
                return;
            }

            console.log("Nhan duoc goi trao doi khoa moi tu phien ket noi lai.");
        }

        // Reset trang thai bao mat khi nhan mot goi khoa moi
        resetTrangThaiBaoMat("Đang xử lý gói trao đổi khóa từ đối phương...");

        // Truong hop doi phuong ket noi lai ma khong kip nhan peer_disconnected
        if (laKetNoiLai) {
            goiTraoDoiCuaMinh = null;
            daGuiGoiTraoDoiKhoa = false;
            canLamMoiKhoaECDH = true;
        }

        // Luu goi trao doi khoa moi
        goiTraoDoiChoXacThuc = goiTin;

        // Nhap khoa RSA cong khai va tinh fingerprint
        const khoaCongKhai = await nhapKhoaCongKhaiRSA(
            goiTin.rsaPublicKey
        );

        const fingerprintMoi = await taoFingerprintRSA(
            khoaCongKhai
        );

        // Bo qua neu trong luc xu ly da co goi khoa moi hon hoac da ngat ket noi
        if (goiTraoDoiChoXacThuc !== goiTin) {
            return;
        }

        fingerprintDoiPhuong = fingerprintMoi;
        verifyFingerprintButton.disabled = false;

        identityStatus.textContent =
            "Đã nhận gói trao đổi khóa từ đối phương.\n" +
            "Fingerprint: " + fingerprintDoiPhuong +
            "\nHãy đối chiếu fingerprint qua kênh đáng tin cậy.";

        hienThiThongBao(
            laKetNoiLai
                ? "Đối phương đã gửi gói trao đổi khóa mới. Vui lòng đối chiếu và xác thực lại fingerprint để tiếp tục nhắn tin."
                : "Đã nhận gói trao đổi khóa từ đối phương. Vui lòng đối chiếu và xác thực fingerprint."
        );

        console.log("DA NHAN GOI TRAO DOI KHOA");
        console.log("FINGERPRINT DOI PHUONG:", fingerprintDoiPhuong);

    } catch (loi) {
        console.error("Loi xu ly goi trao doi khoa:", loi);

        identityStatus.textContent =
            "Không thể xử lý gói trao đổi khóa.";
    }
}
// ==========================================
// 13. XU LY THONG DIEP HE THONG
// ==========================================
async function xuLyThongDiepHeThong(chuoiDuLieu) {
    try {
        const duLieu = JSON.parse(chuoiDuLieu);

        if (duLieu.type === "identity_request") {
            await xuLyYeuCauKhoa(duLieu);
            return;
        }

        if (duLieu.type === "key_exchange") {
            await xuLyGoiTraoDoiKhoa(duLieu);
            return;
        }

        if (duLieu.type === "peer_disconnected") {
            xuLyDoiPhuongNgatKetNoi(duLieu);
            return;
        }

    } catch (loi) {
        console.error("Loi thong diep he thong:", loi);
    }
}

// ==========================================
// 12. XAC THUC FINGERPRINT
// ==========================================
function chuanHoaFingerprint(fingerprint) {
    return fingerprint
        .replace(/:/g, "")
        .replace(/\s/g, "")
        .toLowerCase();
}
// TAO SALT HKDF CHO PHIEN CHAT
function taoSaltHKDF(goiCuaMinh, goiDoiPhuong) {
    if (!goiCuaMinh || !goiDoiPhuong) {
        throw new Error("Thiếu gói trao đổi khóa!");
    }

    if (
        !Array.isArray(goiCuaMinh.nonce) ||
        !Array.isArray(goiDoiPhuong.nonce) ||
        goiCuaMinh.nonce.length !== 16 ||
        goiDoiPhuong.nonce.length !== 16
    ) {
        throw new Error("Nonce không hợp lệ!");
    }

    // Sap xep theo senderId de hai may co cung thu tu
    const haiGoi = [
        goiCuaMinh,
        goiDoiPhuong
    ].sort((a, b) =>
        a.senderId.localeCompare(b.senderId)
    );

    // Ket hop hai nonce
    return new Uint8Array([
        ...haiGoi[0].nonce,
        ...haiGoi[1].nonce
    ]);
}

async function xacThucFingerprint() {
    // Luu lai goi khoa cua phien dang xac thuc
    const goiTinDangXacThuc = goiTraoDoiChoXacThuc;

    try {
        if (!goiTinDangXacThuc) {
            alert("Chưa nhận được gói trao đổi khóa!");
            return;
        }

        if (!goiTraoDoiCuaMinh) {
            alert("Gói trao đổi khóa của bạn chưa sẵn sàng!");
            return;
        }

        if (!fingerprintDoiPhuong) {
            alert("Chưa nhận được fingerprint đối phương!");
            return;
        }

        const fingerprintNhap = chuanHoaFingerprint(
            peerFingerprintInput.value
        );

        const fingerprintNhan = chuanHoaFingerprint(
            fingerprintDoiPhuong
        );

        if (!/^[0-9a-f]{64}$/.test(fingerprintNhap)) {
            identityStatus.textContent =
                "Fingerprint không đúng định dạng.";
            return;
        }

        if (fingerprintNhap !== fingerprintNhan) {
            danhTinhDoiPhuongDaXacThuc = false;
            khoaAES = null;

            identityStatus.textContent =
                "FINGERPRINT KHÔNG KHỚP!";

            console.error("FINGERPRINT KHONG KHOP");
            return;
        }

        // Xac minh fingerprint va chu ky RSA-PSS
        const ketQua = await xacMinhGoiTraoDoiKhoa(
            goiTinDangXacThuc,
            maPhongHienTai,
            fingerprintDoiPhuong
        );

        // Kiem tra goi khoa co con la phien hien tai
        if (goiTraoDoiChoXacThuc !== goiTinDangXacThuc) {
            console.warn("Bo qua ket qua xac thuc cua phien cu.");
            return;
        }

        maNguoiDungDoiPhuong = ketQua.senderId;
        khoaCongKhaiECDHDoiPhuong = ketQua.khoaCongKhaiECDH;

        // Tao bi mat chung bang ECDH
        const biMatChung = await taoBiMatChungECDH(
            khoaECDH.privateKey,
            khoaCongKhaiECDHDoiPhuong
        );

        // Kiem tra lai phien truoc khi dan xuat khoa
        if (goiTraoDoiChoXacThuc !== goiTinDangXacThuc) {
            console.warn("Phien da thay doi. Huy dan xuat khoa AES.");
            return;
        }

        const salt = taoSaltHKDF(
            goiTraoDoiCuaMinh,
            goiTinDangXacThuc
        );

        const khoaAESMoi = await taoKhoaAES(
            biMatChung,
            salt
        );

        // Khong cho phep khoa cua phien cu ghi de phien moi
        if (goiTraoDoiChoXacThuc !== goiTinDangXacThuc) {
            console.warn("Bo qua khoa AES cua phien cu.");
            return;
        }

        khoaAES = khoaAESMoi;
        danhTinhDoiPhuongDaXacThuc = true;

        identityStatus.textContent =
            "XÁC THỰC FINGERPRINT VÀ CHỮ KÝ RSA-PSS THÀNH CÔNG!\n" +
            "ĐÃ THIẾT LẬP KHÓA AES-256-GCM!";

        hienThiThongBao(
            "Đã xác thực fingerprint và thiết lập khóa phiên AES-256-GCM thành công!"
        );

        console.log("AES-256-GCM KEY:", khoaAES);
        console.log("AES KEY ESTABLISHED:", khoaAES !== null);
        console.log("FINGERPRINT: THANH CONG");
        console.log("RSA-PSS SIGNATURE: THANH CONG");
        console.log(
            "ECDH PUBLIC KEY:",
            khoaCongKhaiECDHDoiPhuong
        );

    } catch (loi) {
        // Chi xoa trang thai neu loi thuoc phien hien tai
        if (goiTraoDoiChoXacThuc === goiTinDangXacThuc) {
            danhTinhDoiPhuongDaXacThuc = false;
            khoaAES = null;
            khoaCongKhaiECDHDoiPhuong = null;

            console.error("LOI XAC THUC:", loi);

            identityStatus.textContent =
                "Xác thực thất bại: " + loi.message;
        }
    }
}
// ==========================================
// KIEM TRA FINGERPRINT KHOA AES
// ==========================================

async function kiemTraFingerprintAES() {
    if (!khoaAES) {
        console.warn("Chua thiet lap khoa AES.");
        return;
    }

    console.log("AES KEY DA DUOC TAO:", true);
    console.log("ALGORITHM:", khoaAES.algorithm.name);
    console.log("KEY LENGTH:", khoaAES.algorithm.length);
    console.log("EXTRACTABLE:", khoaAES.extractable);
    console.log("KEY USAGES:", khoaAES.usages);

    return {
        daTao: true,
        algorithm: khoaAES.algorithm.name,
        length: khoaAES.algorithm.length,
        extractable: khoaAES.extractable,
        usages: khoaAES.usages
    };
}

window.kiemTraFingerprintAES = kiemTraFingerprintAES;


// ==========================================
// 13. KET NOI PHONG CHAT
// ==========================================
async function ketNoiPhongChat() {
    const maPhong = roomInput.value.trim();

    if (maPhong === "") {
        alert("Vui lòng nhập mã phòng!");
        return;
    }

    if (!khoaRSA || !khoaECDH) {
        alert("Danh tính chưa được khởi tạo!");
        return;
    }

    maPhongHienTai = maPhong;

    // Tao cap khoa ECDH moi cho phien ket noi
    khoaECDH = await taoCapKhoaECDH();

    // Khoi tao trang thai trao doi khoa cho phien moi
    daGuiGoiTraoDoiKhoa = false;
    dangTaoGoiTraoDoiKhoa = null;
    canLamMoiKhoaECDH = false;
    goiTraoDoiCuaMinh = null;

    resetTrangThaiBaoMat("Chưa xác thực đối phương.");

    connectionStatus.textContent = "Đang kết nối...";
    connectButton.disabled = true;
    roomInput.disabled = true;

    ketNoiWebSocket(maPhong, {
        onOpen: async function () {
            connectionStatus.textContent =
                "Đã kết nối phòng: " + maPhong;

            capNhatTrangThai(true);

            hienThiThongBao(
                "Đã kết nối phòng chat thành công!"
            );

            // Cho tao va gui xong goi trao doi khoa moi cua minh truoc
            await guiGoiTraoDoiKhoa();

            if (maPhongHienTai !== maPhong || !goiTraoDoiCuaMinh) {
                return;
            }

            // Sau do moi yeu cau doi phuong gui goi trao doi khoa
            guiThongDiepHeThong({
                type: "identity_request",
                roomId: maPhong,
                senderId: maNguoiDung
            });
        },

        onMessage: async function (duLieu) {
            if (duLieu.startsWith(TIEN_TO_HE_THONG)) {
                const noiDung = duLieu.substring(
                    TIEN_TO_HE_THONG.length
                );

                xuLyThongDiepHeThong(noiDung);
                return;
            }


            // Xu ly tin nhan ma hoa nhan duoc
            try {
                const goiTin = JSON.parse(duLieu);

                // Chi xu ly goi tin ma hoa
                if (goiTin.type === "encrypted_message") {

                    // Kiem tra phong chat
                    if (goiTin.roomId !== maPhongHienTai) {
                        return;
                    }

                    // Kiem tra nguoi gui
                    if (goiTin.senderId !== maNguoiDungDoiPhuong) {
                        console.warn("Tin nhan tu nguoi gui chua xac thuc.");
                        return;
                    }

                    // Kiem tra khoa AES
                    if (
                        !danhTinhDoiPhuongDaXacThuc ||
                        !khoaAES
                    ) {
                        console.warn("Chua co khoa AES de giai ma.");
                        return;
                    }

                    // Giai ma tin nhan
                    const noiDungGiaiMa = await giaiMaTinNhan(
                        khoaAES,
                        {
                            iv: goiTin.iv,
                            ciphertext: goiTin.ciphertext
                        }
                    );

                    // Hien thi noi dung da giai ma
                    hienThiTinNhan(
                        "Người khác: " + noiDungGiaiMa,
                        "received-message"
                    );
                }

            } catch (loi) {
                console.error("Loi xu ly tin nhan ma hoa:", loi);
            }

        },

        onError: function (loi) {
            console.error("Loi WebSocket:", loi);

            connectionStatus.textContent =
                "Lỗi kết nối WebSocket.";
        },

        onClose: function () {
            connectionStatus.textContent =
                "Đã ngắt kết nối.";

            capNhatTrangThai(false);

            maPhongHienTai = null;
            goiTraoDoiCuaMinh = null;

            // Dat lai trang thai gui goi trao doi khoa
            daGuiGoiTraoDoiKhoa = false;
            dangTaoGoiTraoDoiKhoa = null;
            canLamMoiKhoaECDH = false;

            resetTrangThaiBaoMat("Chưa xác thực đối phương.");

            hienThiThongBao(
                "Đã ngắt kết nối khỏi phòng chat."
            );
        }
    });
}

// ==========================================
// 14. NGAT KET NOI
// ==========================================
function ngatKetNoiPhongChat() {
    ngatKetNoiWebSocket();
}

// ==========================================
// 15. GUI TIN NHAN
// ==========================================

async function guiTinNhan() {
    const noiDung = messageInput.value.trim();

    if (noiDung === "") {
        return;
    }

    // Kiem tra trang thai xac thuc va khoa AES
    if (
        !danhTinhDoiPhuongDaXacThuc ||
        !khoaAES
    ) {
        alert(
            "Bạn cần xác thực danh tính đối phương trước khi gửi tin nhắn!"
        );
        return;
    }

    try {
        // Ma hoa noi dung bang AES-256-GCM
        const banMa = await maHoaTinNhan(
            khoaAES,
            noiDung
        );

        // Tao goi tin ma hoa
        const goiTin = {
            type: "encrypted_message",
            roomId: maPhongHienTai,
            senderId: maNguoiDung,
            iv: banMa.iv,
            ciphertext: banMa.ciphertext
        };

        // Gui goi tin qua WebSocket
        guiDuLieu(JSON.stringify(goiTin));

        // Hien thi noi dung tren may gui
        hienThiTinNhan(
            "Bạn: " + noiDung,
            "sent-message"
        );

        messageInput.value = "";
        messageInput.focus();

    } catch (loi) {
        console.error("Loi gui tin nhan ma hoa:", loi);

        alert(
            "Không thể mã hóa hoặc gửi tin nhắn: " + loi.message
        );
    }
}


// ==========================================
// 16. GAN SU KIEN
// ==========================================
connectButton.addEventListener(
    "click",
    ketNoiPhongChat
);

disconnectButton.addEventListener(
    "click",
    ngatKetNoiPhongChat
);

sendButton.addEventListener(
    "click",
    guiTinNhan
);

messageInput.addEventListener("keydown", function(event) {
    if (event.key === "Enter") {
        guiTinNhan();
    }
});

verifyFingerprintButton.addEventListener(
    "click",
    xacThucFingerprint
);

// ==========================================
// 17. KHOI TAO BAN DAU
// ==========================================
capNhatTrangThai(false);
connectButton.disabled = true;
verifyFingerprintButton.disabled = true;

khoiTaoDanhTinh();
// CHO PHEP KIEM THU AES TU CONSOLE
window.maHoaTinNhan = maHoaTinNhan;
window.giaiMaTinNhan = giaiMaTinNhan;
window.guiTinNhan = guiTinNhan;
// CHO PHEP KIEM THU KHOA AES TU CONSOLE
Object.defineProperty(window, "khoaAES", {
    get: function () {
        return khoaAES;
    }
});