// 빌드 코드: 인형 · 육성 상태 · 알고리즘 배치를 짧은 글자로 (계산기 ↔ 42lab · pnc-chara · PNC-wiki)
// 형식: 'P1' + base64url(deflate-raw(JSON))  — 압축을 못 쓰는 브라우저는 'P0' + base64url(JSON)
// JSON (짧은 키):
//   v 버전(1) · h 인형 번호 · s [성급(rank 2~10), 레벨, 재능돌파, 패시브, 자동, 궁극기, 친밀도, 각인]
//   e 효율 단계(1~11) · w 전자대항('n' 없음 · 'x' MAX · 'm' 내 계정)
//   z 구역 3개 [공격성, 안정성, 특이성] = [주 옵션 attr, 주 등급 'b'|'p'|'o', 부 옵션1 affix, 부 옵션2 affix, 부 등급 1|3|4|5, 알고리즘[]]
//     알고리즘 = [세트 id(0 = 단일), 조각 번호, 칸(1|2), (따로 설정한 옵션 [주, 등급, 부1, 부2, 부 등급])]
const b64u = bytes => { let s = ''; for (const b of bytes) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64u = str => { const s = atob(str.replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(s, c => c.charCodeAt(0)); };
const canZip = typeof CompressionStream !== 'undefined';
const pipe = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());

export async function encodeBuild(obj) {
  const raw = new TextEncoder().encode(JSON.stringify(obj));
  if (canZip) { try { return 'P1' + b64u(await pipe(raw, new CompressionStream('deflate-raw'))); } catch { /* 아래로 */ } }
  return 'P0' + b64u(raw);
}
export async function decodeBuild(code) {
  const c = String(code || '').trim().replace(/^.*[?&]b=/, '').replace(/[&#].*$/, '');   // 링크를 통째로 붙여 넣어도 됨
  const ver = c.slice(0, 2), body = unb64u(c.slice(2));
  const raw = ver === 'P1' ? await pipe(body, new DecompressionStream('deflate-raw')) : ver === 'P0' ? body : null;
  if (!raw) throw new Error('빌드 코드가 아니에요');
  const o = JSON.parse(new TextDecoder().decode(raw));
  if (o.v !== 1 || !o.h) throw new Error('지원하지 않는 빌드 코드 버전');
  return o;
}
// 계산기 배치 (구역 { opt, list }) ↔ 코드
const optArr = o => [o.main ? +o.main : 0, o.g || 'o', o.s1 ? +o.s1 : 0, o.s2 ? +o.s2 : 0, o.sq || 5];
const arrOpt = a => ({ main: a[0] ? String(a[0]) : '', g: a[1] || 'o', s1: a[2] ? String(a[2]) : '', s2: a[3] ? String(a[3]) : '', sq: a[4] || 5 });
export const packLoadout = L => L.map(z => [...optArr(z.opt), z.list.map(x => { const it = [x.suit ? +x.suit : 0, x.piece || 0, +x.size]; if (x.opt) it.push(optArr(x.opt)); return it; })]);
export const unpackLoadout = Z => [0, 1, 2].map(i => { const z = Z[i] || [0, 'o', 0, 0, 5, []];
  return { opt: arrOpt(z), list: (z[5] || []).map(it => ({ suit: it[0] ? String(it[0]) : '', piece: it[1] || 0, size: it[2] === 1 ? 1 : 2, opt: it[3] ? arrOpt(it[3]) : null })) }; });
