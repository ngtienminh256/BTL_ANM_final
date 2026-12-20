
// ==========================================
// CHAT BAO MAT - MODULE MA HOA TIN NHAN
// AES-256-GCM
// ==========================================

// ==========================================
// 1. MA HOA TIN NHAN AES-256-GCM
// ==========================================
export async function maHoaTinNhan(khoaAES, noiDung) {
    // Tao IV ngau nhien 12 byte cho moi tin nhan
    const iv = crypto.getRandomValues(
        new Uint8Array(12)
    );

    // Chuyen noi dung thanh mang byte
    const duLieu = new TextEncoder().encode(noiDung);

    // Ma hoa tin nhan
    const banMa = await crypto.subtle.encrypt(
        {
            name: "AES-GCM",
            iv: iv
        },
        khoaAES,
        duLieu
    );

    // Tra ve IV va ban ma de gui qua WebSocket
    return {
        iv: Array.from(iv),
        ciphertext: Array.from(new Uint8Array(banMa))
    };
}

// ==========================================
// 2. GIAI MA TIN NHAN AES-256-GCM
// ==========================================
export async function giaiMaTinNhan(khoaAES, duLieu) {
    // Giai ma ban ma
    const banRo = await crypto.subtle.decrypt(
        {
            name: "AES-GCM",
            iv: new Uint8Array(duLieu.iv)
        },
        khoaAES,
        new Uint8Array(duLieu.ciphertext)
    );

    // Chuyen mang byte thanh chuoi
    return new TextDecoder().decode(banRo);
}