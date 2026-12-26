// Tạo cặp khóa ECDH trên đường cong P-256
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

// Xuất khóa công khai ECDH sang mảng byte
export async function xuatKhoaCongKhaiECDH(khoaCongKhai) {
    const duLieu = await crypto.subtle.exportKey(
        "raw",
        khoaCongKhai
    );

    return Array.from(new Uint8Array(duLieu));
}

// Nhập khóa công khai ECDH từ mảng byte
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

// Tạo bí mật chung 256-bit bằng ECDH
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