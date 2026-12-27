/* =========================================
   백업: 만든 카드 · 설정 · 이미지를 JSON 파일 하나로 내보내고 다시 넣기
   (42LAB 으로 합칠 때 예전 주소 → 새 주소로 옮기는 데도 씀)
   ========================================= */

const BACKUP_APP = "pnc-bg-card";
const BACKUP_VERSION = 1;

const blobToDataUrl = (blob) => new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = () => rej(r.error);
    r.readAsDataURL(blob);
});
const dataUrlToBlob = async (url) => (await fetch(url)).blob();

async function exportBackup() {
    const btn = document.getElementById("exportBtn");
    busy(btn, true);
    try {
        const data = {};
        store.keys().forEach((k) => (data[k] = store.get(k)));
        const images = {};
        for (const k of await imgDB.keys()) {
            const blob = await imgDB.get(k);
            if (blob) images[k] = await blobToDataUrl(blob);
        }
        const file = { app: BACKUP_APP, version: BACKUP_VERSION, exported: new Date().toISOString(), store: data, images };
        const d = new Date(), pad = (n) => String(n).padStart(2, "0");
        download(new Blob([JSON.stringify(file)], { type: "application/json" }),
            `pnc-bg-card_backup_${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}.json`);
    } finally { busy(btn, false); }
}

async function importBackup(f) {
    let file;
    try { file = JSON.parse(await f.text()); } catch { file = null; }
    if (!file || file.app !== BACKUP_APP || typeof file.store !== "object") { alert(t("importBad")); return; }
    if (!confirm(t("importConfirm"))) return;
    // 설정 · 카드: 지금 것을 지우고 파일 내용으로
    try { store.keys().forEach((k) => localStorage.removeItem(STORE_PREFIX + k)); } catch { /* 무시 */ }
    Object.entries(file.store).forEach(([k, v]) => { if (typeof v === "string") store.set(k, v); });
    // 이미지
    await imgDB.clearAll();
    for (const [k, url] of Object.entries(file.images || {})) {
        if (typeof url !== "string" || !url.startsWith("data:image/")) continue;
        try { await imgDB.putWait(await dataUrlToBlob(url), k); } catch { /* 한 장 실패해도 계속 */ }
    }
    location.reload();
}

document.getElementById("exportBtn").addEventListener("click", exportBackup);
document.getElementById("importBtn").addEventListener("click", () => document.getElementById("importFile").click());
document.getElementById("importFile").addEventListener("change", (e) => {
    const f = e.target.files[0];
    e.target.value = "";
    if (f) importBackup(f);
});
