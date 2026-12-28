// PDF fatto da URBIOS, foglio per foglio, uguale a quello che si vede (iPhone e iPad).
// Serve perché su iPhone window.print() aggiunge a ogni foglio indirizzo del sito, data e numero di pagina,
// e nessun CSS può toglierli. Ogni foglio diventa un'immagine (SVG con dentro l'HTML) e le immagini un PDF A4.
// Nessuna libreria e niente rete: i dati non escono dal telefono.

export const IS_IOS = typeof navigator !== 'undefined' && (/iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.platform || '') && navigator.maxTouchPoints > 1));

const W = 794; // A4 a 96 dpi
const H = 1123;
const NITIDO = 2.3; // circa 220 punti per pollice

const inData = new Map();
const aData = (url) => {
    if (!url || /^(data:|#)/.test(url)) return Promise.resolve(url);
    const abs = new URL(url, document.baseURI).href;
    if (!inData.has(abs)) {
        inData.set(abs, fetch(abs).then((r) => r.blob()).then((b) => new Promise((ok, no) => {
            const f = new FileReader();
            f.onload = () => ok(f.result);
            f.onerror = no;
            f.readAsDataURL(b);
        })).catch(() => { inData.delete(abs); return url; }));
    }
    return inData.get(abs);
};
const urlInData = async (css, base) => {
    const trovati = [...new Set([...css.matchAll(/url\(\s*(["']?)(?!data:|#)([^"')]+)\1\s*\)/g)].map((m) => m[2]))];
    for (const u of trovati) css = css.split(u).join(await aData(new URL(u, base || document.baseURI).href));
    return css;
};

const senzaSpazi = (s) => String(s || '').replace(/["'\s]/g, '').toLowerCase();
const peso = (w) => ({ normal: '400', bold: '700' }[w] || String(w || '400'));
const firma = (fam, w, stile, range) => [fam, peso(w), stile || 'normal', range || 'U+0-10FFFF'].map(senzaSpazi).join('|');

const famiglie = (s) => s.split(',').map((x) => x.trim().replace(/^["']|["']$/g, '').toLowerCase());

// solo le regole che toccano davvero i fogli (o i loro contenitori) e solo i caratteri usati
const stileDei = async (fogli, sopra) => {
    const usati = new Set();
    fogli.forEach((f) => [f, ...f.querySelectorAll('*')].forEach((el) => ['', '::before', '::after'].forEach((p) => {
        const s = getComputedStyle(el, p || null);
        if (!p || (s.content && s.content !== 'none' && s.content !== 'normal')) famiglie(s.fontFamily).forEach((x) => usati.add(x));
    })));
    const tocca = (sel) => {
        const nudo = sel.replace(/::?(before|after|marker|placeholder|selection|first-letter|first-line|-webkit-[\w-]+)(\([^)]*\))?/g, '') || '*';
        if (/:root|(^|[\s,])html/.test(sel)) return true;
        try { return sopra.some((a) => a.matches(nudo)) || fogli.some((f) => f.matches(nudo) || f.querySelector(nudo)); } catch { return true; }
    };
    // dei caratteri bastano i pezzi già aperti a schermo (Google Fonts ne dichiara decine per famiglia)
    const aperti = new Set([...document.fonts].filter((f) => f.status === 'loaded').map((f) => firma(f.family, f.weight, f.style, f.unicodeRange)));
    const aperto = (s) => aperti.has(firma(s.getPropertyValue('font-family'), s.getPropertyValue('font-weight'), s.getPropertyValue('font-style'), s.getPropertyValue('unicode-range')));
    const out = [];
    // gli @import di Google Fonts non si possono leggere da qui: si riscarica il testo (il browser ce l'ha già in memoria)
    const daFuori = async (href) => {
        const testo = await fetch(href).then((r) => r.text());
        const s = document.createElement('style');
        s.media = 'not all';
        s.textContent = testo;
        document.head.appendChild(s);
        try { await giro(s.sheet.cssRules, href); } finally { s.remove(); }
    };
    const giro = async (regole, base) => {
        for (const r of regole) {
            if (r.type === 3) { // @import
                let dentro = null;
                try { dentro = r.styleSheet?.cssRules; } catch { /* di un altro sito */ }
                if (dentro) await giro(dentro, r.styleSheet.href);
                else if (/font/i.test(r.href)) await daFuori(new URL(r.href, base || document.baseURI).href).catch(() => {});
            } else if (r.type === 5) { // @font-face
                if (famiglie(r.style.getPropertyValue('font-family')).some((x) => usati.has(x)) && aperto(r.style)) out.push(await urlInData(r.cssText, base));
            } else if (r.type === 4) { // @media: vale quello che vale adesso a schermo
                if (window.matchMedia(r.media.mediaText).matches) await giro(r.cssRules, base);
            } else if (r.type === 12) { // @supports
                if (CSS.supports(r.conditionText)) await giro(r.cssRules, base);
            } else if (r.type === 1) {
                if (tocca(r.selectorText)) out.push(await urlInData(r.cssText, base));
            } else if (r.cssRules && r.type !== 7) await giro(r.cssRules, base);
        }
    };
    for (const f of document.styleSheets) {
        let regole = null;
        try { regole = f.cssRules; } catch { /* di un altro sito */ }
        if (regole) await giro(regole, f.href || undefined);
        else if (/font/i.test(f.href || '')) await daFuori(f.href).catch(() => {});
    }
    return out.join('\n');
};

const aImmagine = (svg) => new Promise((ok, no) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = () => no(new Error('foglio non disegnato'));
    i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
});

// come in stampa (printCenterStyles.js): la sfumatura ritagliata sul testo non si disegna, i titoli di Energia vanno a tinta unita
const RITOCCHI = `.pc-sheet::after{display:none !important}*{animation:none !important;transition:none !important}
.pc-l-energia .d-title,.pc-l-energia .d-studio,.pc-l-energia .d-day-title,.pc-l-energia .pc-cover-title{background:none !important;color:var(--accent) !important;-webkit-text-fill-color:currentColor !important}`;

const pausa = (ms) => new Promise((r) => setTimeout(r, ms));

// Safari dice «pronto» prima di aver aperto caratteri e immagini dentro l'SVG: si ridisegna finché due prove di fila sono uguali
const disegna = async (cx, img, prova) => {
    const p = prova.getContext('2d', { willReadFrequently: true });
    let prima = '';
    let uguali = 0;
    for (let n = 0; n < 14 && uguali < 2; n++) {
        p.fillStyle = '#fff';
        p.fillRect(0, 0, prova.width, prova.height);
        p.drawImage(img, 0, 0, prova.width, prova.height);
        const ora = prova.toDataURL('image/png');
        uguali = ora === prima ? uguali + 1 : 0;
        prima = ora;
        await pausa(n ? 40 : 90);
    }
    cx.fillStyle = '#fff';
    cx.fillRect(0, 0, cx.canvas.width, cx.canvas.height);
    cx.drawImage(img, 0, 0, cx.canvas.width, cx.canvas.height);
};

const VUOTA = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

// le <img> del foglio, prese da quelle già aperte a schermo e messe allo stesso posto (object-fit compreso)
const posaImmagini = (cx, foglio) => {
    const F = foglio.getBoundingClientRect();
    const k = cx.canvas.width / F.width; // tiene conto dello zoom a schermo
    foglio.querySelectorAll('img').forEach((im) => {
        const r = im.getBoundingClientRect();
        const s = getComputedStyle(im);
        if (!im.naturalWidth || !r.width || !r.height || s.visibility === 'hidden') return;
        let [x, y, w, h] = [(r.left - F.left) * k, (r.top - F.top) * k, r.width * k, r.height * k];
        cx.save();
        cx.beginPath();
        cx.rect(x, y, w, h);
        cx.clip();
        if (s.objectFit === 'contain' || s.objectFit === 'cover') {
            const z = Math[s.objectFit === 'contain' ? 'min' : 'max'](w / im.naturalWidth, h / im.naturalHeight);
            x += (w - im.naturalWidth * z) / 2;
            y += (h - im.naturalHeight * z) / 2;
            w = im.naturalWidth * z;
            h = im.naturalHeight * z;
        }
        cx.globalAlpha = Number(s.opacity) || 1;
        cx.imageSmoothingQuality = 'high';
        cx.drawImage(im, x, y, w, h);
        cx.restore();
    });
};

// PDF minimo: una pagina A4 per immagine JPEG
export const pdfDaJpeg = (pagine, titolo = '') => {
    const enc = new TextEncoder();
    const pezzi = [];
    const inizio = [];
    let lungo = 0;
    const metti = (x) => { const b = typeof x === 'string' ? enc.encode(x) : x; pezzi.push(b); lungo += b.length; };
    const ogg = (n, corpo) => { inizio[n] = lungo; metti(`${n} 0 obj\n`); corpo(); metti('\nendobj\n'); };
    const esa = [...titolo].map((c) => c.charCodeAt(0).toString(16).padStart(4, '0')).join('');
    metti('%PDF-1.4\n');
    ogg(1, () => metti('<</Type/Catalog/Pages 2 0 R>>'));
    ogg(2, () => metti(`<</Type/Pages/Count ${pagine.length}/Kids[${pagine.map((_, i) => `${4 + i * 3} 0 R`).join(' ')}]>>`));
    ogg(3, () => metti(`<</Title<feff${esa}>/Producer(URBIOS)>>`));
    pagine.forEach((g, i) => {
        const n = 4 + i * 3;
        const c = 'q 595.28 0 0 841.89 0 0 cm /I Do Q';
        ogg(n, () => metti(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 595.28 841.89]/Resources<</XObject<</I ${n + 2} 0 R>>>>/Contents ${n + 1} 0 R>>`));
        ogg(n + 1, () => metti(`<</Length ${c.length}>>stream\n${c}\nendstream`));
        ogg(n + 2, () => { metti(`<</Type/XObject/Subtype/Image/Width ${g.w}/Height ${g.h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${g.dati.length}>>stream\n`); metti(g.dati); metti('\nendstream'); });
    });
    const xref = lungo;
    const tot = 4 + pagine.length * 3;
    metti(`xref\n0 ${tot}\n0000000000 65535 f \n${inizio.slice(1).map((o) => String(o).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${tot}/Root 1 0 R/Info 3 0 R>>\nstartxref\n${xref}\n%%EOF`);
    return new Blob(pezzi, { type: 'application/pdf' });
};

// radice: il contenitore del Centro stampa. avanza(fatti, totale). fermato(): true per lasciar perdere
export const pdfDeiFogli = async (radice, { titolo = '', avanza = () => {}, fermato = () => false } = {}) => {
    const fogli = [...radice.querySelectorAll('.pc-pages .pc-sheet')];
    if (!fogli.length) return null;
    const sopra = [];
    for (let e = fogli[0].parentElement; e; e = e.parentElement) sopra.unshift(e); // html, body, …
    const css = await stileDei(fogli, sopra);
    const xml = new XMLSerializer();

    const tela = document.createElement('canvas');
    tela.width = Math.round(W * NITIDO);
    tela.height = Math.round(H * NITIDO);
    const cx = tela.getContext('2d');
    const prova = document.createElement('canvas');
    prova.width = 298;
    prova.height = 421;

    const pagine = [];
    for (const f of fogli) {
        if (fermato()) return null;
        const c = f.cloneNode(true);
        // le immagini si posano dopo, una per una: dentro l'SVG Safari le salta se sono grandi
        const largo = f.getBoundingClientRect().width / W; // zoom a schermo
        const vere = f.querySelectorAll('img');
        c.querySelectorAll('img').forEach((im, i) => {
            const r = vere[i].getBoundingClientRect();
            im.removeAttribute('srcset');
            im.src = VUOTA;
            im.style.cssText += `;box-sizing:border-box;width:${r.width / largo}px !important;height:${r.height / largo}px !important;min-width:0 !important;max-width:none !important;max-height:none !important;`;
        });
        const veri = f.querySelectorAll('canvas');
        c.querySelectorAll('canvas').forEach((x, i) => {
            const im = document.createElement('img');
            im.src = veri[i].toDataURL();
            im.className = x.className;
            im.style.cssText = x.style.cssText + `;width:${veri[i].clientWidth}px;height:${veri[i].clientHeight}px`;
            x.replaceWith(im);
        });
        c.classList.remove('overflow');
        c.style.cssText += ';margin:0;box-shadow:none;';
        // gli stessi contenitori, senza ingombro: così le regole (html[data-look] …, .pc-safari …) valgono come a schermo
        let dentro = c;
        for (const s of [...sopra].reverse()) {
            const g = s.cloneNode(false);
            g.setAttribute('style', [...s.style].filter((k) => k.startsWith('--')).map((k) => `${k}:${s.style.getPropertyValue(k)};`).join('') + 'display:contents !important');
            g.appendChild(dentro);
            dentro = g;
        }
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><style>${css.replace(/&/g, '&amp;').replace(/</g, '&lt;')}\n${RITOCCHI}</style><foreignObject x="0" y="0" width="${W}" height="${H}">${xml.serializeToString(dentro)}</foreignObject></svg>`;
        const img = await aImmagine(svg);
        await disegna(cx, img, prova);
        posaImmagini(cx, f);
        const blob = await new Promise((r) => tela.toBlob(r, 'image/jpeg', 0.88));
        pagine.push({ w: tela.width, h: tela.height, dati: new Uint8Array(await blob.arrayBuffer()) });
        avanza(pagine.length, fogli.length);
    }
    tela.width = tela.height = 0; // Safari tiene la memoria della tela finché non la si svuota
    return pdfDaJpeg(pagine, titolo);
};
