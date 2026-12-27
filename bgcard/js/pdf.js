/* =========================================
   아주 작은 PDF 만들기 도구 (외부 라이브러리 없음)
   - 페이지마다 JPEG 이미지 1장 + 선(재단 표시)
   - 단위는 mm, 좌표는 왼쪽 위 기준
   ========================================= */

const MM = 72 / 25.4; // mm → pt

function buildPdf(pages) {
    const enc = new TextEncoder();
    const chunks = [];
    let length = 0;
    const offsets = [];

    const push = (data) => {
        const bytes = typeof data === "string" ? enc.encode(data) : data;
        chunks.push(bytes);
        length += bytes.length;
    };

    const n = (v) => (Math.round(v * 1000) / 1000).toString();

    // 페이지마다 이미지 목록: 카드(img + jpeg…) 다음에 extra 띠들
    const imgsOf = (p) => [{ ...p.img, jpeg: p.jpeg, jpegW: p.jpegW, jpegH: p.jpegH }, ...(p.extra || [])];
    // 객체 번호: 1 카탈로그, 2 페이지 목록, 그 뒤로 페이지마다 (페이지, 내용, 이미지들)
    const pageIds = [];
    let next = 3;
    pages.forEach((p) => { pageIds.push(next); next += 2 + imgsOf(p).length; });
    const total = next - 1;

    push("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");

    const obj = (id, body) => {
        offsets[id] = length;
        push(`${id} 0 obj\n`);
        if (Array.isArray(body)) body.forEach(push); else push(body);
        push("\nendobj\n");
    };

    obj(1, "<< /Type /Catalog /Pages 2 0 R >>");
    obj(2, `<< /Type /Pages /Kids [${pageIds.map((i) => `${i} 0 R`).join(" ")}] /Count ${pages.length} >>`);

    pages.forEach((p, i) => {
        const pid = pageIds[i], cid = pid + 1;
        const W = p.pageW * MM, H = p.pageH * MM;
        const imgs = imgsOf(p);

        let s = "";
        // 이미지 (왼쪽 위 기준 → PDF 아래 기준으로 바꿈)
        imgs.forEach((im, k) => {
            const ix = im.x * MM, iw = im.w * MM, ih = im.h * MM;
            const iy = H - (im.y * MM) - ih;
            s += `q ${n(iw)} 0 0 ${n(ih)} ${n(ix)} ${n(iy)} cm /Im${k} Do Q\n`;
        });
        // 선
        if (p.lines && p.lines.length) {
            s += `q 0 0 0 RG ${n(0.25)} w\n`;
            p.lines.forEach(([x1, y1, x2, y2]) => {
                s += `${n(x1 * MM)} ${n(H - y1 * MM)} m ${n(x2 * MM)} ${n(H - y2 * MM)} l S\n`;
            });
            s += "Q\n";
        }
        const content = enc.encode(s);

        obj(pid, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${n(W)} ${n(H)}] ` +
            `/Resources << /XObject << ${imgs.map((_, k) => `/Im${k} ${pid + 2 + k} 0 R`).join(" ")} >> >> /Contents ${cid} 0 R >>`);
        obj(cid, [`<< /Length ${content.length} >>\nstream\n`, content, "\nendstream"]);
        imgs.forEach((im, k) => obj(pid + 2 + k, [
            `<< /Type /XObject /Subtype /Image /Width ${im.jpegW} /Height ${im.jpegH} ` +
            `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${im.jpeg.length} >>\nstream\n`,
            im.jpeg,
            "\nendstream",
        ]));
    });

    const xref = length;
    let x = `xref\n0 ${total + 1}\n0000000000 65535 f \n`;
    for (let id = 1; id <= total; id++) x += `${String(offsets[id]).padStart(10, "0")} 00000 n \n`;
    push(x);
    push(`trailer\n<< /Size ${total + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);

    return new Blob(chunks, { type: "application/pdf" });
}
