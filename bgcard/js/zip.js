/* =========================================
   아주 작은 ZIP 만들기 도구 (압축 없이 묶기만, 외부 라이브러리 없음)
   - PNG는 이미 압축된 파일이라 그대로 담아도 용량 차이가 거의 없음
   ========================================= */

const CRC_TABLE = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
        let c = n;
        for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
        t[n] = c >>> 0;
    }
    return t;
})();
function crc32(bytes) {
    let c = 0xFFFFFFFF;
    for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 255] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
}

/* files: [{ name, blob }] → zip Blob */
async function buildZip(files) {
    const enc = new TextEncoder();
    const parts = [], central = [];
    let offset = 0;
    const d = new Date();
    const time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
    const date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    for (const f of files) {
        const data = new Uint8Array(await f.blob.arrayBuffer());
        const name = enc.encode(f.name);
        const crc = crc32(data);
        // 공통 머리: 버전, 플래그(0x0800 = 이름이 UTF-8), 방식 0(저장만), 시간, 날짜, CRC, 크기 2번
        const common = (v) => {
            v.setUint16(0, 20, true); v.setUint16(2, 0x0800, true); v.setUint16(4, 0, true);
            v.setUint16(6, time, true); v.setUint16(8, date, true);
            v.setUint32(10, crc, true); v.setUint32(14, data.length, true); v.setUint32(18, data.length, true);
            v.setUint16(22, name.length, true); v.setUint16(24, 0, true);
        };
        const local = new DataView(new ArrayBuffer(30));
        local.setUint32(0, 0x04034B50, true);
        common(new DataView(local.buffer, 4));
        parts.push(new Uint8Array(local.buffer), name, data);

        const cen = new DataView(new ArrayBuffer(46));
        cen.setUint32(0, 0x02014B50, true);
        cen.setUint16(4, 20, true);
        common(new DataView(cen.buffer, 6));
        // 6+26=32부터: 주석 길이, 디스크 번호, 내부·외부 속성, 위치
        cen.setUint16(32, 0, true); cen.setUint16(34, 0, true); cen.setUint16(36, 0, true);
        cen.setUint32(38, 0, true); cen.setUint32(42, offset, true);
        central.push(new Uint8Array(cen.buffer), name);
        offset += 30 + name.length + data.length;
    }
    const cenSize = central.reduce((s, p) => s + p.length, 0);
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054B50, true);
    end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
    end.setUint32(12, cenSize, true); end.setUint32(16, offset, true);
    return new Blob([...parts, ...central, new Uint8Array(end.buffer)], { type: "application/zip" });
}
