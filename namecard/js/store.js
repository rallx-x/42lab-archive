// 설정은 localStorage, 그림 · 글꼴 파일은 IndexedDB 에 기억.
window.Store = (() => {
  const KEY = 'namecard.settings.v1';
  const DB = 'namecard';
  let dbp = null;

  function db() {
    if (!dbp) {
      dbp = new Promise((res, rej) => {
        const r = indexedDB.open(DB, 1);
        r.onupgradeneeded = () => r.result.createObjectStore('blobs');
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
      });
    }
    return dbp;
  }
  async function tx(mode, fn) {
    const d = await db();
    return new Promise((res, rej) => {
      const t = d.transaction('blobs', mode);
      const req = fn(t.objectStore('blobs'));
      t.oncomplete = () => res(req && req.result);
      t.onerror = () => rej(t.error);
    });
  }

  return {
    loadSettings() {
      try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch { return null; }
    },
    saveSettings(s) { localStorage.setItem(KEY, JSON.stringify(s)); },
    clearSettings() { localStorage.removeItem(KEY); },
    putBlob: (k, blob) => tx('readwrite', s => s.put(blob, k)).catch(() => {}),
    getBlob: k => tx('readonly', s => s.get(k)).catch(() => null),
    delBlob: k => tx('readwrite', s => s.delete(k)).catch(() => {}),
    clearBlobs: () => tx('readwrite', s => s.clear()).catch(() => {})
  };
})();
