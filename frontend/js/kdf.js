// ==========================================
// CHAT BAO MAT - MODULE DAN XUAT KHOA
// HKDF-SHA256
// ==========================================

// ==========================================
// 1. SINH KHOA AES-256 BANG HKDF
// ==========================================
export async function taoKhoaAES(biMatChung, salt) {
    // Nhap bi mat chung ECDH lam khoa dau vao HKDF
    const khoaDauVao = await crypto.subtle.importKey(
        "raw",
        biMatChung,
        "HKDF",
        false,
        ["deriveKey"]
    );

    // Dan xuat khoa AES-256
    return await crypto.subtle.deriveKey(
        {
            name: "HKDF",
            hash: "SHA-256",
            salt: salt,
            info: new TextEncoder().encode("ChatBaoMat-E2EE")
        },
        khoaDauVao,
        {
            name: "AES-GCM",
            length: 256
        },
        false,
        ["encrypt", "decrypt"]
    );
}