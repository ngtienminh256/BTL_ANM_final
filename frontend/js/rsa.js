
import {
    xuatKhoaCongKhaiECDH,
    nhapKhoaCongKhaiECDH
} from "./ecdh.js";

// Tạo cặp khóa định danh RSA-PSS 2048-bit
export async function taoCapKhoaRSA() {
    return await crypto.subtle.generateKey(
        {
            name: "RSA-PSS",
            modulusLength: 2048,
            publicExponent: new Uint8Array([1, 0, 1]),
            hash: "SHA-256"
        },
        true,
        ["sign", "verify"]
    );
}

// Xuất khóa công khai RSA sang mảng byte
export async function xuatKhoaCongKhaiRSA(khoaCongKhai) {
    const duLieu = await crypto.subtle.exportKey(
        "spki",
        khoaCongKhai
    );

    return Array.from(new Uint8Array(duLieu));
}

// Nhập khóa công khai RSA từ mảng byte
export async function nhapKhoaCongKhaiRSA(duLieu) {
    return await crypto.subtle.importKey(
        "spki",
        new Uint8Array(duLieu),
        {
            name: "RSA-PSS",
            hash: "SHA-256"
        },
        true,
        ["verify"]
    );
}

// Ký số dữ liệu bằng khóa riêng RSA-PSS
export async function kyDuLieuRSA(khoaRieng, duLieu) {
    return await crypto.subtle.sign(
        {
            name: "RSA-PSS",
            saltLength: 32
        },
        khoaRieng,
        duLieu
    );
}

// Xác minh chữ ký số RSA-PSS bằng khóa công khai
export async function xacMinhChuKyRSA(
    khoaCongKhai,
    chuKy,
    duLieu
) {
    return await crypto.subtle.verify(
        {
            name: "RSA-PSS",
            saltLength: 32
        },
        khoaCongKhai,
        chuKy,
        duLieu
    );
}

// Tạo mã định danh fingerprint từ khóa công khai RSA bằng SHA-256
export async function taoFingerprintRSA(khoaCongKhaiRSA) {
    const duLieu = await crypto.subtle.exportKey(
        "spki",
        khoaCongKhaiRSA
    );

    const hash = await crypto.subtle.digest(
        "SHA-256",
        duLieu
    );

    return Array.from(new Uint8Array(hash))
        .map(byte => byte.toString(16).padStart(2, "0"))
        .join(":");
}

// Chuẩn hóa dữ liệu gói tin để tạo và kiểm tra chữ ký
function taoDuLieuKy(goiTin) {
    const duLieu = {
        protocol: goiTin.protocol,
        roomId: goiTin.roomId,
        senderId: goiTin.senderId,
        ecdhPublicKey: goiTin.ecdhPublicKey,
        rsaPublicKey: goiTin.rsaPublicKey,
        nonce: goiTin.nonce
    };

    return new TextEncoder().encode(
        JSON.stringify(duLieu)
    );
}

// Tạo gói trao đổi khóa kèm chữ ký số RSA-PSS
export async function taoGoiTraoDoiKhoa(
    maPhong,
    maNguoiGui,
    khoaECDH,
    khoaRSA
) {
    // Xuất khóa công khai ECDH
    const khoaCongKhaiECDH = await xuatKhoaCongKhaiECDH(
        khoaECDH.publicKey
    );

    // Xuất khóa công khai RSA
    const khoaCongKhaiRSA = await xuatKhoaCongKhaiRSA(
        khoaRSA.publicKey
    );

    // Tạo giá trị ngẫu nhiên nonce 16 byte
    const nonce = Array.from(
        crypto.getRandomValues(new Uint8Array(16))
    );

    // Tạo gói tin trao đổi khóa
    const goiTin = {
        protocol: "CHAT-E2EE-1",
        roomId: maPhong,
        senderId: maNguoiGui,
        ecdhPublicKey: khoaCongKhaiECDH,
        rsaPublicKey: khoaCongKhaiRSA,
        nonce: nonce
    };

    // Tạo dữ liệu cần ký
    const duLieuKy = taoDuLieuKy(goiTin);

    // Ký bằng khóa riêng RSA
    const chuKy = await kyDuLieuRSA(
        khoaRSA.privateKey,
        duLieuKy
    );

    // Gắn chữ ký vào gói tin
    return {
        ...goiTin,
        signature: Array.from(new Uint8Array(chuKy))
    };
}

// Xác minh gói trao đổi khóa từ đối phương
export async function xacMinhGoiTraoDoiKhoa(
    goiTin,
    maPhong,
    fingerprintTinCay
) {
    // Kiểm tra cấu trúc gói tin
    if (
        !goiTin ||
        goiTin.protocol !== "CHAT-E2EE-1" ||
        goiTin.roomId !== maPhong ||
        typeof goiTin.senderId !== "string" ||
        !Array.isArray(goiTin.ecdhPublicKey) ||
        !Array.isArray(goiTin.rsaPublicKey) ||
        !Array.isArray(goiTin.nonce) ||
        !Array.isArray(goiTin.signature)
    ) {
        throw new Error("Goi trao doi khoa khong hop le!");
    }

    // Nhập khóa công khai RSA từ gói tin
    const khoaRSA = await nhapKhoaCongKhaiRSA(
        goiTin.rsaPublicKey
    );

    // Tính fingerprint của khóa RSA nhận được
    const fingerprintNhanDuoc = await taoFingerprintRSA(
        khoaRSA
    );

    // Đối chiếu fingerprint với giá trị tin cậy
    if (
        typeof fingerprintTinCay !== "string" ||
        fingerprintNhanDuoc.toLowerCase() !==
        fingerprintTinCay.toLowerCase()
    ) {
        throw new Error(
            "Fingerprint RSA khong khop! Tu choi khoa cong khai."
        );
    }

    // Tạo lại dữ liệu đã ký
    const duLieuKy = taoDuLieuKy(goiTin);

    // Xác minh chữ ký RSA-PSS
    const chuKyHopLe = await xacMinhChuKyRSA(
        khoaRSA,
        new Uint8Array(goiTin.signature),
        duLieuKy
    );

    if (!chuKyHopLe) {
        throw new Error(
            "Chu ky RSA khong hop le! Phat hien nguy co gia mao."
        );
    }

    // Chỉ nhập khóa công khai ECDH sau khi xác minh thành công
    const khoaECDH = await nhapKhoaCongKhaiECDH(
        goiTin.ecdhPublicKey
    );

    return {
        senderId: goiTin.senderId,
        khoaCongKhaiECDH: khoaECDH,
        fingerprint: fingerprintNhanDuoc,
        nonce: goiTin.nonce
    };
}