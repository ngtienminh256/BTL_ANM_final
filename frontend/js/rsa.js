
 // ==========================================
 // CHAT BAO MAT - MODULE XAC THUC DANH TINH
 // RSA-PSS + SHA-256
 // ==========================================

import {
    xuatKhoaCongKhaiECDH,
    nhapKhoaCongKhaiECDH
} from "./ecdh.js";

// ==========================================
// 1. TAO CAP KHOA RSA-PSS
// ==========================================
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

// ==========================================
// 2. XUAT KHOA CONG KHAI RSA
// ==========================================
export async function xuatKhoaCongKhaiRSA(khoaCongKhai) {
    const duLieu = await crypto.subtle.exportKey(
        "spki",
        khoaCongKhai
    );

    return Array.from(new Uint8Array(duLieu));
}

// ==========================================
// 3. NHAP KHOA CONG KHAI RSA
// ==========================================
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

// ==========================================
// 4. KY DU LIEU BANG RSA-PSS
// ==========================================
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

// ==========================================
// 5. XAC MINH CHU KY RSA-PSS
// ==========================================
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

// ==========================================
// 6. TAO FINGERPRINT KHOA CONG KHAI RSA
// ==========================================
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

// ==========================================
// 7. TAO DU LIEU KY
// ==========================================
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

// ==========================================
// 8. TAO GOI TRAO DOI KHOA CO CHU KY RSA
// ==========================================
export async function taoGoiTraoDoiKhoa(
    maPhong,
    maNguoiGui,
    khoaECDH,
    khoaRSA
) {
    // Xuat khoa cong khai ECDH
    const khoaCongKhaiECDH = await xuatKhoaCongKhaiECDH(
        khoaECDH.publicKey
    );

    // Xuat khoa cong khai RSA
    const khoaCongKhaiRSA = await xuatKhoaCongKhaiRSA(
        khoaRSA.publicKey
    );

    // Tao nonce ngau nhien
    const nonce = Array.from(
        crypto.getRandomValues(new Uint8Array(16))
    );

    // Tao goi trao doi
    const goiTin = {
        protocol: "CHAT-E2EE-1",
        roomId: maPhong,
        senderId: maNguoiGui,
        ecdhPublicKey: khoaCongKhaiECDH,
        rsaPublicKey: khoaCongKhaiRSA,
        nonce: nonce
    };

    // Tao du lieu can ky
    const duLieuKy = taoDuLieuKy(goiTin);

    // Ky bang khoa rieng RSA
    const chuKy = await kyDuLieuRSA(
        khoaRSA.privateKey,
        duLieuKy
    );

    // Them chu ky vao goi tin
    return {
        ...goiTin,
        signature: Array.from(new Uint8Array(chuKy))
    };
}

// ==========================================
// 9. XAC MINH GOI TRAO DOI KHOA
// ==========================================
export async function xacMinhGoiTraoDoiKhoa(
    goiTin,
    maPhong,
    fingerprintTinCay
) {
    // Kiem tra cau truc goi tin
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

    // Nhap khoa cong khai RSA
    const khoaRSA = await nhapKhoaCongKhaiRSA(
        goiTin.rsaPublicKey
    );

    // Tinh fingerprint RSA nhan duoc
    const fingerprintNhanDuoc = await taoFingerprintRSA(
        khoaRSA
    );

    // Doi chieu fingerprint voi gia tri tin cay
    if (
        typeof fingerprintTinCay !== "string" ||
        fingerprintNhanDuoc.toLowerCase() !==
        fingerprintTinCay.toLowerCase()
    ) {
        throw new Error(
            "Fingerprint RSA khong khop! Tu choi khoa cong khai."
        );
    }

    // Tao lai du lieu ky
    const duLieuKy = taoDuLieuKy(goiTin);

    // Xac minh chu ky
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

    // Chi nhap khoa ECDH sau khi xac minh thanh cong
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