// Disegni del corpo: somatocarta, somatotipo da BIA, carta della composizione (Hattori), curve di crescita.
// Stessa forma dei riquadri di bivaGrafici.js, stessa grafica: un colore, grigi dal testo, tinte piatte.
import { C, it, n, svg, tinta, txt } from './bivaGrafici.js';
import { stimaBiva } from './biva.js';
import { somatotipoBia } from './somatotipoBia.js';
import { CURVE, FINE_ADULTI, FINE_OMS, PHA_ATLETI, direPercentile, mesiTra, percentile, percentilePhaAtleti, valoreA } from './crescita.js';
import { somatotipoDi, somatotipoCompleto, categoriaSomatotipo } from '../views/analisi/logic/somatotype.js';
import { getComposition } from '../views/analisi/logic/composition.js';

const num = (v) => {
    const x = parseFloat(String(v ?? '').replace(',', '.'));
    return Number.isFinite(x) ? x : 0;
};
const [W, H] = [200, 170];
const ROMBO = (x, y, titolo = '') => `<path d="M${n(x)},${n(y - 6)} l6,6 l-6,6 l-6,-6 Z" style="fill:#fff;stroke:currentColor;stroke-width:1.6">${titolo && `<title>${titolo}</title>`}</path>`;
const segno = (x, y, pieno, titolo) => `<circle cx="${n(x)}" cy="${n(y)}" r="${pieno ? 5 : 3}" style="fill:${pieno ? 'currentColor' : '#fff'};stroke:${pieno ? '#fff' : 'currentColor'};stroke-width:${pieno ? 2 : 1.4}">${titolo ? `<title>${titolo}</title>` : ''}</circle>`;
// Legenda dei segni: dice solo quelli che nei disegni ci sono davvero. Stili scritti qui perché serve uguale in app, stampa e PDF.
export const legendaPunti = (disegni, { ora = 'Questa visita', prima = 'Visite precedenti' } = {}) => {
    const s = [disegni].flat().join('');
    const icona = (w, dentro) => `<svg viewBox="0 0 ${w} 14" style="display:inline-block;flex:none;width:${w / 12}em;height:1.17em;margin:0;overflow:visible" aria-hidden="true">${dentro}</svg>`;
    const voci = [
        [' r="5"', icona(14, segno(7, 7, true)), ora],
        [' r="3"', icona(26, `<path d="M4,7 H22" style="stroke:currentColor;stroke-width:1.3"/>${segno(4, 7)}${segno(22, 7)}`), prima],
        ['l6,6 l-6,6', icona(14, ROMBO(7, 7)), 'Con le pliche'],
    ].filter(([c]) => s.includes(c));
    return voci.length ? `<div class="lg-p" style="display:flex;flex-wrap:wrap;gap:.3em 1.3em;color:inherit">${voci.map(([, i, t]) => `<span style="display:inline-flex;align-items:center;gap:.5em">${i}<span>${t}</span></span>`).join('')}</div>` : '';
};
// percorso dalla visita più vecchia alla più recente (l'ultima piena)
const percorso = (pts) => (pts.length > 1 ? `<path d="${pts.map((p, i) => `${i ? 'L' : 'M'}${n(p.x)},${n(p.y)}`).join(' ')}" style="fill:none;stroke:currentColor;stroke-width:1.3;stroke-linejoin:round"/>` : '') + pts.map((p, i) => segno(p.x, p.y, i === pts.length - 1, p.t)).join('');

// Somatocarta: triangolo di Reuleaux con i vertici 7-1-1, 1-7-1 e 1-1-7. x = ecto - endo, y = 2 meso - (endo + ecto); l'unità di y è 1/√3 di quella di x.
// punti: [{ endo, meso, ecto, nome }] dal più vecchio; confronto: un secondo punto, a rombo
export const somatocartaSvg = (punti, confronto = null) => {
    const co = (s) => [s.ecto - s.endo, (2 * s.meso - (s.endo + s.ecto)) / Math.sqrt(3)];
    const vert = [[-6, -6 / Math.sqrt(3)], [0, 12 / Math.sqrt(3)], [6, -6 / Math.sqrt(3)]];
    const tutti = [...punti, ...(confronto ? [confronto] : [])].map(co);
    const xs = [-7.6, 7.6, ...tutti.map((q) => q[0] - 0.7), ...tutti.map((q) => q[0] + 0.7)];
    const ys = [-5.4, 7.2, ...tutti.map((q) => q[1] - 0.7), ...tutti.map((q) => q[1] + 0.7)];
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const u = Math.min((W - 8) / (x1 - x0), (H - 26) / (y1 - y0));
    const X = (v) => W / 2 + (v - (x0 + x1) / 2) * u;
    const Y = (v) => 14 + (H - 26) / 2 - (v - (y0 + y1) / 2) * u;
    const giro = (k) => {
        const p = vert.map(([a, b]) => `${n(X(a * k))},${n(Y(b * k))}`);
        const r = n(12 * k * u);
        return `M${p[0]} A${r},${r} 0 0 1 ${p[1]} A${r},${r} 0 0 1 ${p[2]} A${r},${r} 0 0 1 ${p[0]} Z`;
    };
    const zone = [[1, 0.1], [2 / 3, 0.12], [1 / 3, 0.16]].map(([k, o]) => `<path d="${giro(k)}" style="fill:${C};fill-opacity:${o};stroke:${C};stroke-opacity:.45;stroke-width:.8"/>`).join('');
    // assi: dal vertice, per il centro, fino all'arco di fronte (distante quanto il lato)
    const assi = vert.map(([a, b]) => { const f = 1 - 12 / Math.hypot(a, b); return `<path d="M${n(X(a))},${n(Y(b))} L${n(X(a * f))},${n(Y(b * f))}" style="stroke:currentColor;stroke-opacity:.22;stroke-width:.8"/>`; }).join('');
    const nomi = txt(X(0), Y(vert[1][1]) - 5, 'Meso', { px: 10, peso: 600 }) + txt(X(-6), Y(vert[0][1]) + 14, 'Endo', { px: 10, peso: 600 }) + txt(X(6), Y(vert[2][1]) + 14, 'Ecto', { px: 10, peso: 600 });
    const pts = punti.map((s) => { const [a, b] = co(s); return { x: X(a), y: Y(b), t: `${s.nome ? `${s.nome}: ` : ''}${it(s.endo)} - ${it(s.meso)} - ${it(s.ecto)}` }; });
    let rombo = '';
    if (confronto) {
        const [a, b] = co(confronto);
        rombo = ROMBO(X(a), Y(b), `${confronto.nome}: ${it(confronto.endo)} - ${it(confronto.meso)} - ${it(confronto.ecto)}`);
    }
    return svg('Somatocarta', zone + assi + nomi + rombo + percorso(pts), W, H);
};

// Carta della composizione (Hattori): massa magra e grassa divise per l'altezza al quadrato. Le linee sono solo aritmetica: BMI = FFMI + FMI.
export const hattoriSvg = (punti) => {
    const m = { l: 26, r: 8, t: 8, b: 26 };
    const [x0, x1] = [Math.min(12, ...punti.map((p) => Math.floor(p.ffmi - 1))), Math.max(26, ...punti.map((p) => Math.ceil(p.ffmi + 1)))];
    const y1 = Math.max(14, ...punti.map((p) => Math.ceil(p.fmi + 1)));
    const [w, h] = [W - m.l - m.r, H - m.t - m.b];
    const X = (v) => ((v - x0) / (x1 - x0)) * w;
    const Y = (v) => h - (v / y1) * h;
    const bmi = (b) => `${n(X(x0))},${n(Y(b - x0))} ${n(X(x1))},${n(Y(b - x1))}`;
    const [g0, g1] = [bmi(18.5), bmi(25).split(' ').reverse().join(' ')];
    const dentro = `<polygon points="${g0} ${g1}" ${tinta(0.16)}/>` +
        [18.5, 25, 30].map((b) => `<polyline points="${bmi(b)}" style="fill:none;stroke:${C};stroke-opacity:.6;stroke-width:1"/>`).join('') +
        [10, 20, 30, 40].map((p) => { const k = p / (100 - p); return `<path d="M${n(X(x0))},${n(Y(x0 * k))} L${n(X(x1))},${n(Y(x1 * k))}" style="stroke:currentColor;stroke-opacity:.3;stroke-width:.8;stroke-dasharray:3 3"/>`; }).join('') +
        percorso(punti.map((p) => ({ x: X(p.ffmi), y: Y(p.fmi), t: `${p.nome ? `${p.nome}: ` : ''}magra ${it(p.ffmi)}, grassa ${it(p.fmi)} kg/m²` })));
    // nomi delle linee: BMI scritto lungo la linea, percentuali a destra (o in alto, se escono prima)
    const giro = n((Math.atan2(h / y1, w / (x1 - x0)) * 180) / Math.PI);
    const nomiBmi = [18.5, 25, 30].map((b) => { const f = Math.min(y1 * 0.8, (b - x0) * 0.62); return `<text transform="translate(${n(m.l + X(b - f))} ${n(m.t + Y(f))}) rotate(${giro})" y="-3" text-anchor="middle" style="font-size:8px;font-weight:500;fill:currentColor;fill-opacity:.65">BMI ${it(b)}</text>`; }).join('') + [15, 20, 25].map((v) => txt(m.l + X(v), m.t + h + 9, v, { px: 8 })).join('');
    const nomiPct = [10, 20, 30, 40].map((p) => { const k = p / (100 - p); const v = x1 * k; return v <= y1 ? txt(W - m.r - 1, m.t + Y(v) - 2, `${p}%`, { px: 8, a: 'end' }) : txt(m.l + X(y1 / k) - 3, m.t + 8, `${p}%`, { px: 8, a: 'end' }); }).join('');
    return svg('Massa magra e massa grassa in rapporto all’altezza',
        `<svg x="${m.l}" y="${m.t}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${dentro}</svg>` +
        `<path d="M${m.l},${m.t} V${m.t + h} H${W - m.r}" style="fill:none;stroke:currentColor;stroke-opacity:.3"/>` + nomiBmi + nomiPct +
        [0, 5, 10].map((v) => txt(m.l - 4, m.t + Y(v) + 3, v, { px: 8, a: 'end' })).join('') +
        txt(m.l + w / 2, H - 5, 'massa magra (kg/m²)', { px: 9 }) + `<text transform="translate(8 ${m.t + h / 2}) rotate(-90)" text-anchor="middle" style="font-size:9px;font-weight:500;fill:currentColor;fill-opacity:.65">massa grassa</text>`, W, H);
};

// Curve del 3, 15, 50, 85 e 97 percentile (OMS fino a 19 anni, poi adulti) con le visite sopra. punti: [{ mesi, v, nome }] dal più vecchio
export const percentiliSvg = (k, sesso, punti) => {
    const ultima = punti[punti.length - 1].mesi;
    const piccolo = ultima < 60;
    const adulto = ultima > FINE_OMS;
    const [a0, a1] = piccolo ? [0, 60] : adulto ? [FINE_OMS + 0.01, FINE_ADULTI - 0.01] : [60, k === 'peso' ? 120 : 228];
    const m = { l: 24, r: 18, t: 8, b: 22 };
    const visti = punti.filter((p) => p.mesi >= a0 && p.mesi <= a1);
    const passi = Array.from({ length: 43 }, (_, i) => a0 + ((a1 - a0) * i) / 42);
    const linee = CURVE.map(([p, z]) => [p, passi.map((t) => valoreA(k, sesso, t, z))]);
    const [y0, y1] = [Math.min(...linee[0][1], ...visti.map((p) => p.v)) * 0.97, Math.max(...linee[4][1], ...visti.map((p) => p.v)) * 1.02];
    const X = (t) => m.l + ((t - a0) / (a1 - a0)) * (W - m.l - m.r);
    const Y = (v) => H - m.b - ((v - y0) / (y1 - y0)) * (H - m.t - m.b);
    const via = (vs) => vs.map((v, i) => `${n(X(passi[i]))},${n(Y(v))}`);
    const fascia = (i, j, o) => `<polygon points="${[...via(linee[i][1]), ...via(linee[j][1]).reverse()].join(' ')}" ${tinta(o)}/>`;
    const passo = [2, 5, 10, 20, 50].find((s) => (y1 - y0) / s <= 5) || 100;
    const tacche = Array.from({ length: 6 }, (_, i) => (Math.ceil(y0 / passo) + i) * passo).filter((v) => v <= y1);
    // i numeri dei percentili a destra restano staccati anche dove le curve sono vicine
    const alto = linee.map(([, vs]) => Y(vs[vs.length - 1]));
    for (const [i, verso] of [[1, 1], [0, 1], [3, -1], [4, -1]]) alto[i] = verso > 0 ? Math.max(alto[i], alto[i + 1] + 8) : Math.min(alto[i], alto[i - 1] - 8);
    const anni = adulto ? [20, 30, 40, 50, 60, 70, 80] : piccolo ? [0, 1, 2, 3, 4, 5] : k === 'peso' ? [5, 6, 7, 8, 9, 10] : [5, 8, 11, 14, 17];
    return svg(`Percentili per età: ${k}`,
        fascia(0, 4, 0.12) + fascia(1, 3, 0.16) +
        linee.map(([p, vs], i) => `<polyline points="${via(vs).join(' ')}" style="fill:none;stroke:${C};stroke-opacity:${p === 50 ? 1 : 0.5};stroke-width:${p === 50 ? 1.5 : 0.8}"/>${txt(W - m.r + 3, alto[i] + 3, p, { px: 8, a: 'start' })}`).join('') +
        `<path d="M${m.l},${m.t} V${H - m.b} H${W - m.r}" style="fill:none;stroke:currentColor;stroke-opacity:.3"/>` +
        tacche.map((v) => txt(m.l - 4, Y(v) + 3, it(v, 0), { px: 8, a: 'end' })).join('') + anni.map((a) => txt(X(a * 12), H - m.b + 10, a, { px: 8 })).join('') + txt(W - m.r, H - 1, 'anni', { px: 8, a: 'end' }) +
        percorso(visti.map((p) => ({ x: X(p.mesi), y: Y(p.v), t: `${p.nome ? `${p.nome}: ` : ''}${it(p.v)}` }))), W, H);
};

// Curva a campana dell'angolo di fase tra gli sportivi, col 5°, 50° e 95° percentile
export const campanaSvg = (sesso, v) => {
    const [a, m, b] = PHA_ATLETI[sesso];
    const sd = (b - a) / 3.28971;
    const [x0, x1] = [Math.min(m - 3.2 * sd, v - 0.3), Math.max(m + 3.2 * sd, v + 0.3)];
    const X = (x) => 10 + ((x - x0) / (x1 - x0)) * (W - 20);
    const Y = (x) => H - 30 - Math.exp(-(((x - m) / sd) ** 2) / 2) * (H - 62);
    const via = (da, al) => Array.from({ length: 41 }, (_, i) => da + ((al - da) * i) / 40).map((x) => `${n(X(x))},${n(Y(x))}`).join(' ');
    const area = (da, al, o) => `<polygon points="${n(X(da))},${H - 30} ${via(da, al)} ${n(X(al))},${H - 30}" ${tinta(o)}/>`;
    return svg('Angolo di fase tra gli sportivi', area(x0, x1, 0.14) + area(a, b, 0.22) + `<polyline points="${via(x0, x1)}" style="fill:none;stroke:${C};stroke-width:1.5"/>` +
        [[a, '5°'], [m, '50°'], [b, '95°']].map(([x, l]) => txt(X(x), H - 17, it(x), { px: 9 }) + txt(X(x), H - 6, l, { px: 8 })).join('') +
        `<path d="M${n(X(v))},${H - 30} V${n(Y(v))}" style="stroke:currentColor;stroke-width:1.5"/>` + segno(X(v), Y(v), true) + txt(X(v), Y(v) - 11, `${it(v)}°`, { px: 11, peso: 600 }), W, H);
};

// ---- dai dati delle visite ai riquadri ----
// una visita: { data (misure), date, nome?, report? } → i numeri che servono ai disegni
export const puntoCorpo = ({ data: d = {}, date, nome = '', report }, p = {}, sessoScelto) => {
    const F = String(sessoScelto || p.sesso || '').toUpperCase().startsWith('F');
    const sesso = p.sesso ? (F ? 'F' : 'M') : sessoScelto || '';
    const mesi = p.dataNascita ? mesiTra(p.dataNascita, date || new Date()) : null;
    const eta = mesi == null || Number.isNaN(mesi) ? null : Math.floor(mesi / 12);
    const b = stimaBiva(d, { sesso, eta });
    const comp = getComposition(d, report || d, sesso, eta);
    const m2 = (num(d.altezza) / 100) ** 2;
    const [fm, ffm] = comp.fmKg > 0 && comp.ffmKg > 0 ? [comp.fmKg, comp.ffmKg] : b?.stime ? [b.stime.fm, b.stime.ffm] : [0, 0];
    const s = somatotipoDi(d);
    return {
        nome, mesi, eta, sesso,
        somato: somatotipoCompleto(s) ? { ...s, nome } : null,
        somatoBia: ((x) => (somatotipoCompleto(x) ? { ...x, nome } : null))(somatotipoBia(d, b, { sesso, eta })),
        hattori: m2 && fm ? { ffmi: ffm / m2, fmi: fm / m2, nome, da: comp.fmKg > 0 && comp.ffmKg > 0 ? 'pliche' : 'bioimpedenza' } : null,
        pha: b?.sport && b.pha > 0 && eta >= 16 ? b.pha : 0,
        altezza: num(d.altezza), peso: num(d.peso), bmi: m2 && num(d.peso) ? num(d.peso) / m2 : 0,
    };
};

// le visite del paziente fino a quella mostrata (compresa), dalla più vecchia: è la strada segnata nei disegni
const breve = (d) => (d ? new Date(d).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' }) : '');
export const storiaCorpo = (p, data, report, date) => {
    const oggi = date || new Date().toISOString().slice(0, 10);
    const prima = (p?.visite || []).filter((v) => new Date(v.data) < new Date(oggi)).sort((a, b) => new Date(a.data) - new Date(b.data));
    return [...prima.map((v) => ({ data: { ...(v.dettagli || {}), peso: v.peso ?? v.dettagli?.peso }, date: v.data, nome: breve(v.data) })), { data: data || {}, report, date: oggi, nome: breve(oggi) }];
};

// una riga con le fonti, per i fogli stampati
export const fontiCorpo = (lista) => { const s = [...new Set(lista.map((g) => g.fonte).filter(Boolean))].join('; '); return `Riferimenti: ${s}.`; };

const CRESCITA = [['altezza', 'Altezza', 'cm'], ['peso', 'Peso', 'kg'], ['bmi', 'BMI', 'kg/m²']];
// visite dalla più vecchia alla più recente; i riquadri parlano dell'ultima
export const graficiCorpo = (visite, p = {}, sessoScelto) => {
    const pt = visite.slice(-8).map((v) => puntoCorpo(v, p, sessoScelto));
    const u = pt[pt.length - 1];
    if (!u) return [];
    const g = [];
    const tre = (s) => [[null, 'Endo', it(s.endo)], [null, 'Meso', it(s.meso)], [null, 'Ecto', it(s.ecto)]];
    if (u.somato) g.push({ k: 'somato', titolo: 'Somatotipo', valore: '', u: '', svg: somatocartaSvg(pt.map((x) => x.somato).filter(Boolean)), voci: [...tre(u.somato), [null, categoriaSomatotipo(u.somato), '']], frase: 'Metodo Heath-Carter, da pliche, diametri e circonferenze. In alto il muscolo, a sinistra il grasso, a destra la linearità.', fonte: 'somatotipo Heath-Carter' });
    if (u.somatoBia) g.push({ k: 'somatobia', titolo: 'Somatotipo da BIA', valore: '', u: '', svg: somatocartaSvg(pt.map((x) => x.somatoBia).filter(Boolean), u.somato && { ...u.somato, nome: 'Con le pliche' }), voci: [...tre(u.somatoBia), [null, categoriaSomatotipo(u.somatoBia), '']], frase: `Equazioni di Bertuccioli e Sisti (2022). ${u.somatoBia.avviso}`.trim(), avviso: u.somatoBia.avviso, fonte: 'somatotipo da bioimpedenza di Bertuccioli e Sisti 2022' });
    if (u.hattori) {
        // solo visite misurate allo stesso modo: pliche e bioimpedenza non si mescolano nello stesso percorso
        const stessi = pt.map((x) => x.hattori).filter((x) => x && x.da === u.hattori.da);
        g.push({ k: 'hattori', titolo: 'Magra e grassa', valore: '', u: '', svg: hattoriSvg(stessi), voci: [[null, 'Magra', `${it(u.hattori.ffmi)} kg/m²`], [null, 'Grassa', `${it(u.hattori.fmi)} kg/m²`], [null, `Dati: ${u.hattori.da}`, '']], frase: 'Carta di Hattori. La fascia colorata è il BMI normale (18,5-25), le linee tratteggiate la percentuale di grasso: dice se il peso viene dal muscolo o dal grasso.', fonte: 'carta della composizione di Hattori' });
    }
    if (u.sesso && u.mesi != null && u.mesi >= 0 && u.mesi < FINE_ADULTI)
        CRESCITA.forEach(([k, titolo, un]) => {
            const c = percentile(k, u.sesso, u.mesi, u[k]);
            if (c == null) return;
            g.push({ k: `oms-${k}`, titolo: `${titolo} per età`, valore: it(u[k]), u: un, svg: percentiliSvg(k, u.sesso, pt.filter((x) => x[k] > 0 && x.mesi >= 0).map((x) => ({ mesi: x.mesi, v: x[k], nome: x.nome }))), voci: [[null, 'Percentile', direPercentile(c)]], frase: u.mesi > FINE_OMS ? 'Curve del 3°, 15°, 50°, 85° e 97° percentile, da 10.894 adulti austriaci. Sono indicative e dicono quanto è comune un valore, non se è sano: per quello restano le soglie 18,5 e 25.' + (u.mesi < 288 ? ' A 19 anni cambiano le persone di confronto: il percentile può spostarsi anche a parità di BMI.' : '') : 'Curve OMS: 3°, 15°, 50°, 85° e 97° percentile. La linea forte è la metà dei coetanei.' + (k !== 'peso' && u.mesi < 60 ? ' Sotto i 2 anni si misura da distesi, dopo in piedi: tra i due modi ci sono circa 0,7 cm.' : ''), fonte: u.mesi > FINE_OMS ? 'percentili indicativi del BMI degli adulti ricavati da media e deviazione standard dello studio LEAD (Ofenheimer 2020)' : 'curve di crescita OMS 2006 e 2007' });
        });
    if (u.sesso && u.pha) g.push({ k: 'phasport', titolo: 'Angolo di fase, sportivi', valore: '', u: '', svg: campanaSvg(u.sesso, u.pha), voci: [[null, 'Percentile', direPercentile(percentilePhaAtleti(u.sesso, u.pha))]], frase: 'Confronto con 2.224 atleti di 22 sport. La fascia più scura contiene nove atleti su dieci.', fonte: 'angolo di fase degli sportivi da Campa 2022' });
    return g;
};
