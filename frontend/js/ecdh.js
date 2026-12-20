// ==========================================
// CHAT BAO MAT - MODULE TRAO DOI KHOA ECDH
// ECDH P-256
// ==========================================

// ==========================================
// 1. TAO CAP KHOA ECDH
// ==========================================
export async function taoCapKhoaECDH() {
    return await crypto.subtle.generateKey(
        {
            name: "ECDH",
            namedCurve: "P-256"
        },
        true,
        ["deriveBits"]
    );
}

// ==========================================
// 2. XUAT KHOA CONG KHAI ECDH
// ==========================================
export async function xuatKhoaCongKhaiECDH(khoaCongKhai) {
    const duLieu = await crypto.subtle.exportKey(
        "raw",
        khoaCongKhai
    );

    return Array.from(new Uint8Array(duLieu));
}

// ==========================================
// 3. NHAP KHOA CONG KHAI ECDH
// ==========================================
export async function nhapKhoaCongKhaiECDH(duLieu) {
    return await crypto.subtle.importKey(
        "raw",
        new Uint8Array(duLieu),
        {
            name: "ECDH",
            namedCurve: "P-256"
        },
        true,
        []
    );
}

// ==========================================
// 4. TAO BI MAT CHUNG ECDH
// ==========================================
export async function taoBiMatChungECDH(
    khoaRieng,
    khoaCongKhaiDoiPhuong
) {
    return await crypto.subtle.deriveBits(
        {
            name: "ECDH",
            public: khoaCongKhaiDoiPhuong
        },
        khoaRieng,
        256
    );
}