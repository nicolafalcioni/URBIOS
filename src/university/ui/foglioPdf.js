import { buildPdf } from '../../dataExchange/pdf';
import { pngDi, testoSvg } from '../../research/ui/charts';

// Legge il foglio che si vede (Risultati.jsx), parola per parola dove il browser l'ha messa. Serve al PDF e alla pagina che si sfoglia (sfoglia.js)
const tela = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), font = (corpo, nero) => `${nero ? 700 : 400} ${corpo}px Arial, Helvetica, sans-serif`;
const largo = (testo, corpo, nero) => { tela.font = font(corpo, nero); return tela.measureText(testo).width; };
// [{ testo, r, spazio }]: `spazio` = dopo la parola ce n'è uno. Una parola a capo a metà si divide per lettere
const parole = (nodo) => {
    const r = document.createRange(), t = nodo.data, out = [], prendi = (a, b) => { r.setStart(nodo, a); r.setEnd(nodo, b); return [...r.getClientRects()].filter((x) => x.width); }, poi = nodo.nextSibling;
    for (const m of t.matchAll(/\S+/g)) {
        const da = m.index, a = da + m[0].length, l = prendi(da, a), spazio = a < t.length || poi?.nodeType !== 3 || /^\s/.test(poi.data);
        if (l.length < 2) { if (l.length) out.push({ testo: m[0], r: l[0], spazio }); continue; }
        for (let i = da; i < a; i += 1) { const q = prendi(i, i + 1)[0], u = out.at(-1); if (!q) continue; if (u?.di === m && Math.abs(u.r.top - q.top) < 1 && Math.abs(u.r.left - q.left) < 700) u.testo += t[i]; else out.push({ testo: t[i], r: q, di: m }); }
        out.at(-1).spazio = spazio;
    }
    return out;
};
// testo = la colonna che scorre, su = l'intestazione, misure = { w, m, su, passo, h }, solo = le pagine che servono (tutte se manca)
// → [{ testi, linee, figure: [{ svg, x, y, w, h }] }] in pixel, per pagina
export const leggiFoglio = ({ testo, su, piede, pagine: quante, misure: A, solo }) => {
    const base = testo.getBoundingClientRect(), scala = base.width / (A.w - 2 * A.m), pagine = Array.from({ length: quante }, () => ({ testi: [], linee: [], figure: [] }));
    const posto = (r) => { const x = (r.left - base.left) / scala, p = Math.max(0, Math.min(quante - 1, Math.floor((x + 2) / A.passo))); return { p, x: x - p * A.passo + A.m, y: (r.top - base.top) / scala + A.su, w: r.width / scala, h: r.height / scala }; };
    const serve = (p) => !solo || solo.includes(p), baseDi = (q, corpo) => q.y + (q.h - corpo * 1.117) / 2 + corpo * 0.905; // la linea di base di Arial dentro il suo rettangolo
    const leggi = (radice, metti) => {
        const g = document.createTreeWalker(radice, 4); // 4 = solo i testi
        for (let nodo = g.nextNode(); nodo; nodo = g.nextNode()) {
            const el = nodo.parentElement; if (el.closest('svg') || !nodo.data.trim()) continue;
            const s = getComputedStyle(el), corpo = parseFloat(s.fontSize), stile = { corpo, nero: Number(s.fontWeight) >= 600, tra: parseFloat(s.letterSpacing) || 0 };
            parole(nodo).forEach((q) => metti(q.r, { ...stile, testo: q.testo, spazio: q.spazio }));
        }
    };
    [...testo.children].filter((b) => !solo || [...b.getClientRects()].some((r) => serve(posto(r).p))).forEach((b) => {
        leggi(b, (r, t) => { const q = posto(r); if (serve(q.p)) pagine[q.p].testi.push({ ...t, x: q.x, y: baseDi(q, t.corpo) }); });
        const t = b.querySelector('table'), svg = b.querySelector('svg.rs-chart');
        if (svg) { const q = posto(svg.getBoundingClientRect()); if (serve(q.p)) pagine[q.p].figure.push({ svg, x: q.x, y: q.y, w: q.w, h: q.h }); }
        if (t) { const linea = (el, sotto) => { const q = posto(el.getBoundingClientRect()); if (serve(q.p)) pagine[q.p].linee.push({ x: q.x, y: q.y + (sotto ? q.h : 0) - 0.6, w: q.w, h: 1.3 }); }, capi = [t.tHead.rows[0], ...t.querySelectorAll('.is-ripresa')]; capi.forEach((c) => { linea(c); linea(c, true); }); linea(t.tBodies[0].rows[t.tBodies[0].rows.length - 1], true); }
    });
    // intestazione e piede, uguali su ogni pagina
    const foglio = su.parentElement.getBoundingClientRect(), sopra = (r) => ({ x: (r.left - foglio.left) / scala, y: (r.top - foglio.top) / scala, w: r.width / scala, h: r.height / scala }), testa = [], titolo = su.lastElementChild, marchio = su.querySelector('svg');
    leggi(su, (r, t) => { const q = sopra(r); if (q.x + q.w <= A.w - A.m + 2) testa.push({ ...t, x: q.x, y: baseDi(q, t.corpo) }); });
    if (titolo.scrollWidth > titolo.clientWidth + 1 && testa.length) { const u = testa.at(-1); testa.push({ ...u, x: u.x + largo(`${u.testo} `, u.corpo), testo: '…' }); }
    const m = { svg: marchio, ...sopra(marchio.getBoundingClientRect()) }, corpo = 11.3, y = A.h - 47;
    pagine.forEach((p, i) => { const n = `Pagina ${i + 1} di ${quante}`; p.testi.unshift(...testa); p.testi.push({ x: A.m, y, corpo, testo: piede, spazio: true }, { x: A.w - A.m - largo(n, corpo), y, corpo, testo: n, spazio: true }); p.figure.unshift(m); });
    return pagine;
};

// le figure del PDF sono immagini a 400 dpi in scala di grigi
const grigi = async (svg, mm) => {
    const { bytes } = await pngDi(svg, (mm * 400) / 600), img = await window.createImageBitmap(new Blob([bytes], { type: 'image/png' })), c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0); img.close();
    const d = x.getImageData(0, 0, c.width, c.height).data, g = new Uint8Array(c.width * c.height); for (let i = 0; i < g.length; i += 1) g[i] = d[i * 4]; // nelle figure rosso, verde e blu sono uguali
    const out = { w: c.width, h: c.height, dati: new Uint8Array(await new Response(new Blob([g]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer()) }; c.width = c.height = 0;
    return out;
};
// stesse pagine e stessi a capo del foglio, con testo vero
export const pdfDelFoglio = async ({ titolo, onPasso, ...foglio }) => {
    const pagine = leggiFoglio(foglio), immagini = [], posti = new Map(), tutte = new Set(pagine.flatMap((p) => p.figure.map((f) => f.svg)));
    for (const f of pagine.flatMap((p) => p.figure)) { if (posti.has(f.svg)) continue; posti.set(f.svg, immagini.length); immagini.push(await grigi(f.svg, Math.max(14, f.w / 3.78))); if (immagini.length > 1) onPasso?.(immagini.length - 1, tutte.size - 1); }
    return buildPdf({ titolo, immagini, largo, pagine: pagine.map((p) => ({ ...p, figure: p.figure.map((f) => ({ ...f, i: posti.get(f.svg) })) })) });
};

// una pagina disegnata su una tela, k pixel veri per ogni pixel del foglio
export const dipingi = async (p, A, k) => {
    const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = Math.round(A.w * k); c.height = Math.round(A.h * k); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); if (!p) return c;
    const figure = await Promise.all(p.figure.map(async (f) => { const i = new Image(); i.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(testoSvg(f.svg, (f.w * k) / f.svg.viewBox.baseVal.width))}`; await i.decode(); return i; }));
    x.scale(k, k); x.fillStyle = '#000';
    p.testi.forEach((t) => { x.font = font(t.corpo, t.nero); if ('letterSpacing' in x) x.letterSpacing = `${t.tra || 0}px`; x.fillText(t.testo, t.x, t.y); });
    p.linee.forEach((l) => x.fillRect(l.x, l.y, l.w, l.h)); p.figure.forEach((f, i) => x.drawImage(figure[i], f.x, f.y, f.w, f.h));
    return c;
};
