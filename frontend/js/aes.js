
// Mã hóa tin nhắn bằng AES-256-GCM
export async function maHoaTinNhan(khoaAES, noiDung) {
    // Tạo vector khởi tạo IV ngẫu nhiên 12 byte
    const iv = crypto.getRandomValues(
        new Uint8Array(12)
    );

    // Chuyển chuỗi tin nhắn thành mảng byte
    const duLieu = new TextEncoder().encode(noiDung);

    // Mã hóa dữ liệu và gắn thẻ xác thực
    const banMa = await crypto.subtle.encrypt(
        {
            name: "AES-GCM",
            iv: iv
        },
        khoaAES,
        duLieu
    );

    return {
        iv: Array.from(iv),
        ciphertext: Array.from(new Uint8Array(banMa))
    };
}

// Giải mã tin nhắn bằng AES-256-GCM
export async function giaiMaTinNhan(khoaAES, duLieu) {
    // Giải mã bản mã và kiểm tra tính toàn vẹn
    const banRo = await crypto.subtle.decrypt(
        {
            name: "AES-GCM",
            iv: new Uint8Array(duLieu.iv)
        },
        khoaAES,
        new Uint8Array(duLieu.ciphertext)
    );

    // Chuyển mảng byte thành chuỗi văn bản
    return new TextDecoder().decode(banRo);
}