import { dipingi, leggiFoglio } from './foglioPdf';

// La pagina che si volta come in un libro. Sotto, il foglio vero è già sulla pagina nuova; sopra, un foglio di strisce incernierate l'una all'altra si piega e gira.
// Le pagine in movimento sono disegni (foglioPdf.js): costano uguale con dieci pagine o con trecento
const STRISCE = 22, SOPRA = 0.8, DURATA = 900, dolce = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
const el = (css, ...figli) => { const d = document.createElement('div'); d.style.cssText = css; d.append(...figli); return d; };
const fetta = (tela, x, largo, A) => { const c = document.createElement('canvas'), k = tela.width / A.w; c.width = Math.ceil(largo * k); c.height = tela.height; c.getContext('2d').drawImage(tela, -x * k, 0); c.style.cssText = `position:absolute;top:0;left:0;width:${c.width / k}px;height:100%`; return c; };

// piano = il foglio rimpicciolito; da, a = pagina di sinistra, prima e dopo. → { parti(cambia): gira da sola · tieni(cambia), segui(dx, presa), lascia(gira, torna): la muove il mouse · fine(): chiude subito }
export const sfoglia = async ({ piano, da, a, foglio }) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
    const A = foglio.misure, avanti = a > da, k = Math.min(2, (piano.getBoundingClientRect().height / A.h) * window.devicePixelRatio), H = A.h, W = A.w;
    const quali = avanti ? [da, da + 1, a] : [da + 1, da, a + 1], lette = leggiFoglio({ ...foglio, solo: quali }); // ferma sopra, davanti, dietro
    const [ferma, davanti, dietro] = await Promise.all(quali.map((n) => dipingi(lette[n], A, k)));
    const verso = avanti ? -1 : 1, sw = W / STRISCE, cerniera = verso < 0 ? W : W - sw - SOPRA, largo = sw + SOPRA, faccia = 'position:absolute;inset:0;overflow:hidden;backface-visibility:hidden;-webkit-backface-visibility:hidden;background:#fff;';
    const strisce = Array.from({ length: STRISCE }, (_, i) => {
        // ogni striscia copre di poco la successiva (SOPRA), dal lato opposto alla cerniera
        const dentro = verso < 0 ? i * sw : W - (i + 1) * sw - SOPRA, fuori = verso < 0 ? W - (i + 1) * sw - SOPRA : i * sw, ombre = [0, 1].map(() => el('position:absolute;inset:0;background:#000;opacity:0'));
        return { ombre, d: el(`position:absolute;top:0;left:${i ? -verso * sw : cerniera}px;width:${largo}px;height:${H}px;transform-style:preserve-3d;transform-origin:${verso < 0 ? 'left' : 'right'} center`, el(faccia, fetta(davanti, dentro, largo, A), ombre[0]), el(`${faccia}transform:rotateY(180deg)`, fetta(dietro, fuori, largo, A), ombre[1])) };
    });
    strisce.forEach((s, i) => i && strisce[i - 1].d.append(s.d));
    const gira = el('position:absolute;inset:0;perspective:5200px;perspective-origin:50% 45%', strisce[0].d), sopra = el('position:absolute;inset:0;z-index:3;pointer-events:none', gira); sopra.setAttribute('aria-hidden', 'true');
    ferma.style.cssText = `position:absolute;top:0;left:${avanti ? 0 : W}px;width:${W}px;height:${H}px`; sopra.prepend(ferma);
    // il bordo libero parte per primo e la cerniera lo segue: è questo che piega la carta. t va da 0 a 1
    const angoli = (t) => { const bordo = 180 * dolce(t * 1.22), base = 180 * dolce((t - 0.18) / 0.82); return { base, piega: (bordo - base) / (STRISCE - 1) }; };
    let ora = 0, finito = false;
    const posa = (t) => { ora = t; const { base, piega } = angoli(t); strisce.forEach((s, i) => { s.d.style.transform = `rotateY(${verso * (i ? piega : base)}deg)`; const luce = Math.sin(((base + piega * i) * Math.PI) / 180); s.ombre[0].style.opacity = luce * 0.12; s.ombre[1].style.opacity = luce * 0.2; }); };
    const fine = () => { finito = true; sopra.remove(); };
    const anima = (a, durata, poi) => { const da0 = ora, t0 = performance.now(), chiudi = () => { if (!finito) poi(); }, passo = (adesso) => { if (finito) return; const t = Math.max(0, adesso - t0) / durata; if (t >= 1) chiudi(); else { posa(da0 + (a - da0) * t); requestAnimationFrame(passo); } }; requestAnimationFrame(passo); setTimeout(chiudi, durata + 400); };
    const tieni = (cambia) => { posa(0); piano.append(sopra); cambia(); };
    // dove si trova, rispetto alla cerniera, il punto della pagina afferrato a distanza `presa`
    const punto = (t, presa) => { const { base, piega } = angoli(t); let x = 0; for (let i = 0; i * sw < presa; i += 1) x += Math.min(sw, presa - i * sw) * Math.cos(((base + piega * i) * Math.PI) / 180); return x; };
    const segui = (dx, presa) => { const voluto = presa - dx; let a = 0, b = 1; for (let i = 0; i < 18; i += 1) { const m = (a + b) / 2; if (punto(m, presa) > voluto) a = m; else b = m; } posa(dx <= 0 ? 0 : a); return ora; };
    const lascia = (gira2, torna) => anima(gira2 ? 1 : 0, 160 + 520 * (gira2 ? 1 - ora : ora), () => { if (!gira2) torna(); fine(); });
    return { parti: (cambia) => { tieni(cambia); anima(1, DURATA, fine); }, tieni, segui, lascia, fine };
};

// Afferrare la pagina: a destra si volta avanti, a sinistra indietro. Segue la mano e, lasciata, finisce il giro o torna giù
export const afferra = (e, { piano, pagina, pagine, foglio, vaiA, giro }) => {
    if (e.button || !piano) return;
    const r = piano.getBoundingClientRect(), k = r.height / foglio.misure.h, W = foglio.misure.w, x0 = e.clientX, el0 = e.currentTarget, id = e.pointerId, presa = Math.max(W * 0.5, Math.min(W, Math.abs(x0 - (r.left + r.width / 2)) / k));
    let dir = 0, moto = null, x = x0, veloce = 0, prima = [x0, performance.now()], giu = true, chiusa = false;
    const dx = () => (-dir * (x - x0)) / k, molla = () => { const v = -dir * veloce; moto.lascia(v > 0.35 || (v > -0.35 && moto.segui(dx(), presa) > 0.5), () => vaiA(pagina)); };
    const comincia = async () => {
        const a = pagina + dir * 2; if (a < 0 || a >= pagine) { smetti(); return; }
        giro.current?.fine?.(); const io = giro.current = {}, pronto = await sfoglia({ piano, da: pagina, a, foglio }).catch((x1) => { console.error(x1); return null; });
        if (giro.current !== io) return;
        giro.current = pronto; if (!pronto) { vaiA(a); return; }
        moto = pronto; moto.tieni(() => vaiA(a)); moto.segui(dx(), presa); if (!giu) molla();
    };
    const muovi = (ev) => {
        x = ev.clientX; const t = performance.now(); if (t - prima[1] > 24) { veloce = (x - prima[0]) / (t - prima[1]); prima = [x, t]; }
        if (!dir) { if (Math.abs(x - x0) < 5) return; dir = x0 > r.left + r.width / 2 ? 1 : -1; comincia(); } else moto?.segui(dx(), presa);
    };
    const smetti = () => { if (chiusa) return; chiusa = true; giu = false; if (performance.now() - prima[1] > 120) veloce = 0; el0.removeEventListener('pointermove', muovi); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((n) => el0.removeEventListener(n, smetti)); if (moto) molla(); };
    el0.setPointerCapture?.(id); el0.addEventListener('pointermove', muovi); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((n) => el0.addEventListener(n, smetti));
};
