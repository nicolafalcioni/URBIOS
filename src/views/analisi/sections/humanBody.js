import * as THREE from 'three';
import objM from '../../../assets/body_m.obj?raw';
import objF from '../../../assets/body_f.obj?raw';

// Corpo umano di base: mesh "body" di MakeHuman (CC0), in versione maschile e femminile (target caucasian-young),
// deformato dalle misure del paziente. Coordinate normalizzate: altezza totale = 1, u = quota (0 piedi, 1 testa).
// Come si plasma:
//  1. ogni vertice appartiene a tronco, gambe e braccia con pesi sfumati sulla pelle (niente scalini tra le parti);
//  2. ogni parte si allarga attorno al proprio asse con un rapporto che scorre liscio da una misura all'altra;
//  3. i rapporti si tarano col metro: si misura il corpo ottenuto e si corregge, finché il giro disegnato è quello voluto;
//  4. il giro voluto è quello scritto fino a circa +16% sul corpo di base; oltre si attenua (vedi `attenua`), così la figura resta un corpo credibile.

const smooth = (a, b, x) => {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
};
const lerp = (a, b, t) => a + (b - a) * t;

const parse = (objText) => {
    const pos = [];
    const idx = [];
    objText.split('\n').forEach((l) => {
        if (l.startsWith('v ')) {
            const p = l.split(' ');
            pos.push(+p[1], +p[2], +p[3]);
        } else if (l.startsWith('f ')) {
            const t = l.trim().split(/\s+/).slice(1).map((n) => +n.split('/')[0] - 1);
            for (let i = 1; i < t.length - 1; i++) idx.push(t[0], t[i], t[i + 1]);
        }
    });
    let ymin = Infinity;
    let ymax = -Infinity;
    for (let i = 1; i < pos.length; i += 3) {
        ymin = Math.min(ymin, pos[i]);
        ymax = Math.max(ymax, pos[i]);
    }
    const HM = ymax - ymin;
    const P = new Float32Array(pos.length);
    for (let i = 0; i < pos.length; i += 3) {
        P[i] = pos[i] / HM;
        P[i + 1] = (pos[i + 1] - ymin) / HM;
        P[i + 2] = pos[i + 2] / HM;
    }
    return { P, idx: new Uint32Array(idx) };
};

// curva liscia e senza rimbalzi (cubica monotona) tra chiavi [x, valore], costante fuori intervallo
const curve = (keys) => {
    const n = keys.length;
    const h = keys.slice(1).map((k, i) => k[0] - keys[i][0]);
    const d = keys.slice(1).map((k, i) => (k[1] - keys[i][1]) / h[i]);
    const m = keys.map((_, i) => (i === 0 || i === n - 1 || d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i])));
    return (x) => {
        if (x <= keys[0][0]) return keys[0][1];
        if (x >= keys[n - 1][0]) return keys[n - 1][1];
        let i = 0;
        while (x > keys[i + 1][0]) i++;
        const t = (x - keys[i][0]) / h[i];
        const t2 = t * t;
        const t3 = t2 * t;
        return (2 * t3 - 3 * t2 + 1) * keys[i][1] + (t3 - 2 * t2 + t) * h[i] * m[i] + (3 * t2 - 2 * t3) * keys[i + 1][1] + (t3 - t2) * h[i] * m[i + 1];
    };
};
// la stessa curva messa in tabella, per leggerla in fretta su migliaia di vertici (x da 0 a 1)
const LUT = 400;
const table = (f) => {
    const t = new Float64Array(LUT + 2);
    for (let i = 0; i <= LUT + 1; i++) t[i] = f(i / LUT);
    return t;
};
const read = (t, x) => {
    const p = Math.max(0, Math.min(1, x)) * LUT;
    const i = p | 0;
    return t[i] + (t[i + 1] - t[i]) * (p - i);
};

// ---------- anatomia della mesh, calcolata una volta per sesso ----------

// quote delle misure e punti di divisione tra le parti, diversi nei due corpi
const ANATOMY = {
    M: { armpit: 0.104, crotch: 0.485, collo: 0.857, torace: 0.72, vita: 0.615, fianchi: 0.505, coscia: 0.41, polpaccio: 0.225 },
    F: { armpit: 0.098, crotch: 0.465, collo: 0.854, torace: 0.72, vita: 0.645, fianchi: 0.49, coscia: 0.41, polpaccio: 0.2 },
};
// Correzioni alla mesh, che nasce un po' eroica: spalle e fianchi più larghi del vero, braccia e piedi corti (soprattutto nella donna).
// Tarate sulle medie misurate in ANSUR II (Gordon 2014): larghezze di spalle e fianchi, arto superiore, piede, testa.
const FIX = {
    M: { shoulder: 0.88, arm: 1.07, hipX: 0.9, hipZ: 1.08, foot: 1.02, head: 1.06 },
    F: { shoulder: 0.93, arm: 1.12, hipX: 0.9, hipZ: 1.08, foot: 1.09, head: 1.05 },
};
const ARM_SITE = 0.085; // metà omero: distanza dalla spalla lungo il braccio
const KEYS = ['collo', 'torace', 'vita', 'fianchi', 'braccio', 'coscia', 'polpaccio'];

// tagli della mesh con un piano (punto o, normale n): un elenco di spigoli [i, j, t] per ogni giro chiuso.
// Lo spigolo resta lo stesso anche sul corpo deformato: basta interpolare i suoi due vertici nuovi.
const section = (P, idx, o, n) => {
    const dist = (i) => (P[i * 3] - o[0]) * n[0] + (P[i * 3 + 1] - o[1]) * n[1] + (P[i * 3 + 2] - o[2]) * n[2];
    const parent = new Map();
    const edge = new Map();
    const find = (k) => { while (parent.get(k) !== k) { parent.set(k, parent.get(parent.get(k))); k = parent.get(k); } return k; };
    const cut = (i, j, di, dj) => {
        const k = i < j ? `${i}_${j}` : `${j}_${i}`;
        if (!edge.has(k)) { edge.set(k, [i, j, di / (di - dj)]); parent.set(k, k); }
        return k;
    };
    for (let f = 0; f < idx.length; f += 3) {
        const v = [idx[f], idx[f + 1], idx[f + 2]];
        const d = v.map(dist);
        const keys = [];
        for (let e = 0; e < 3; e++) {
            const g = (e + 1) % 3;
            if (d[e] < 0 !== d[g] < 0) keys.push(cut(v[e], v[g], d[e], d[g]));
        }
        if (keys.length === 2) parent.set(find(keys[0]), find(keys[1]));
    }
    const groups = new Map();
    edge.forEach((e, k) => { const r = find(k); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(e); });
    return [...groups.values()].filter((l) => l.length > 7).map((l) => {
        const pts = l.map((e) => onEdge(P, e));
        return { edges: l, c: [0, 1, 2].map((i) => pts.reduce((t, p) => t + p[i], 0) / pts.length) };
    });
};
const onEdge = (P, [i, j, t]) => [0, 1, 2].map((c) => P[i * 3 + c] + (P[j * 3 + c] - P[i * 3 + c]) * t);

// giro orizzontale alla quota u: tronco (il più vicino all'asse del corpo) o gamba destra del paziente (x < 0)
const horizontal = (b, u, leg) => {
    const id = `${leg ? 'L' : 'C'}${u}`;
    if (!(id in b.cuts)) {
        const loops = section(b.P, b.idx, [0, u, 0], [0, 1, 0]).filter((q) => !leg || q.c[0] < -0.01);
        b.cuts[id] = loops.sort((p, q) => Math.abs(p.c[0]) - Math.abs(q.c[0]))[0]?.edges || null;
    }
    return b.cuts[id];
};

const prepare = (sex, raw) => {
    const { P, idx } = parse(sex === 'F' ? objF : objM);
    const A = ANATOMY[sex];
    const n = P.length / 3;

    // vicini di ogni vertice, per sfumare pesi e rilievi lungo la pelle
    const near = Array.from({ length: n }, () => new Set());
    for (let f = 0; f < idx.length; f += 3) {
        for (let e = 0; e < 3; e++) {
            const a = idx[f + e];
            const b = idx[f + ((e + 1) % 3)];
            near[a].add(b);
            near[b].add(a);
        }
    }
    const nb = near.map((s) => [...s]);
    const diffuse = (src, times, back = 0) => {
        let a = src;
        for (let k = 0; k < times; k++) {
            const o = new Float32Array(n);
            for (let i = 0; i < n; i++) {
                let t = 0;
                for (const j of nb[i]) t += a[j];
                const w = k % 2 ? 0.5 - back : 0.5; // con back > 0 un passo spiana e uno rigonfia: via i rilievi, resta il volume
                o[i] = nb[i].length ? a[i] + w * (t / nb[i].length - a[i]) : a[i];
            }
            a = o;
        }
        return a;
    };

    const armRaw = new Float32Array(n);
    const wLeg = new Float32Array(n);
    let xMax = 0;
    for (let i = 0; i < n; i++) {
        const ax = Math.abs(P[i * 3]);
        const u = P[i * 3 + 1];
        if (ax > A.armpit + Math.max(0, 0.7 - u) + Math.max(0, u - 0.765) * 0.4) {
            armRaw[i] = 1;
            xMax = Math.max(xMax, ax);
        } else wLeg[i] = 1 - smooth(A.crotch - 0.075, A.crotch, u); // sopra l'inguine è già tronco
    }
    const wArm = diffuse(armRaw, 36);
    const u0 = Float32Array.from({ length: n }, (_, i) => P[i * 3 + 1]);

    // braccio (lato x > 0): asse per i centri di fette successive da x0 a x1, dalla spalla alla mano, e posizione di ogni vertice rispetto all'asse
    const armFrame = (x0, x1) => {
        const nodes = [];
        const slice = (x) => {
            const b = [Infinity, -Infinity, Infinity, -Infinity];
            for (let i = 0; i < n; i++) {
                if (!armRaw[i] || Math.abs(P[i * 3] - x) > 0.007) continue;
                b[0] = Math.min(b[0], P[i * 3 + 1]); b[1] = Math.max(b[1], P[i * 3 + 1]);
                b[2] = Math.min(b[2], P[i * 3 + 2]); b[3] = Math.max(b[3], P[i * 3 + 2]);
            }
            return [x, (b[0] + b[1]) / 2, (b[2] + b[3]) / 2];
        };
        for (let k = 0; k <= 10; k++) nodes.push(slice(lerp(x0, x1, k / 10)));
        const axis = nodes.map((p, i) => (i && i < 10 ? p.map((v, c) => (nodes[i - 1][c] + 2 * v + nodes[i + 1][c]) / 4) : p));
        const lens = [0];
        for (let i = 1; i < axis.length; i++) lens.push(lens[i - 1] + Math.hypot(...axis[i].map((v, c) => v - axis[i - 1][c])));
        const onAxis = (s) => {
            let i = 0;
            while (i < axis.length - 2 && s > lens[i + 1]) i++;
            const t = (s - lens[i]) / (lens[i + 1] - lens[i]);
            const dir = new THREE.Vector3(...axis[i + 1].map((v, c) => v - axis[i][c])).normalize();
            return { c: axis[i].map((v, c) => lerp(v, axis[i + 1][c], t)), dir };
        };
        // per ogni vertice: distanza dalla spalla lungo il braccio (sfumata, così al gomito non salta da un tratto all'altro)
        // e scostamento dall'asse, solo in perpendicolare: ingrossando, il braccio si allarga e non si allunga
        let armS = new Float32Array(n);
        for (let i = 0; i < n; i++) {
            const p = [Math.abs(P[i * 3]), P[i * 3 + 1], P[i * 3 + 2]];
            let best = Infinity;
            for (let k = 0; k < axis.length - 1; k++) {
                const a = axis[k];
                const v = axis[k + 1].map((q, c) => q - a[c]);
                const L2 = v[0] ** 2 + v[1] ** 2 + v[2] ** 2;
                const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * v[0] + (p[1] - a[1]) * v[1] + (p[2] - a[2]) * v[2]) / L2));
                const d = a.reduce((sum, w, c) => sum + (p[c] - w - v[c] * t) ** 2, 0);
                if (d < best) { best = d; armS[i] = lens[k] + t * Math.sqrt(L2); }
            }
        }
        armS = diffuse(armS, 16);
        const path = [0, 1, 2].map((c) => curve(axis.map((q, i) => [lens[i], q[c]])));
        const armO = new Float32Array(n * 3);
        for (let i = 0; i < n; i++) {
            if (wArm[i] < 0.001) continue;
            const d = path.map((g) => g(armS[i] + 0.02) - g(armS[i] - 0.02));
            const L = Math.hypot(...d) || 1;
            const o = path.map((g, c) => (c ? P[i * 3 + c] : Math.abs(P[i * 3])) - g(armS[i]));
            const along = o.reduce((t, v, c) => t + (v * d[c]) / L, 0);
            o.forEach((v, c) => { armO[i * 3 + c] = v - (along * d[c]) / L; });
        }
        return { axis, path, onAxis, armS, armO };
    };
    // manichino, non ritratto: via i lineamenti del viso, le punte del petto e l'incavo del pube. Il volume resta.
    if (!raw) {
        [0, 1, 2].forEach((c) => {
            const col = Float32Array.from({ length: n }, (_, i) => P[i * 3 + c]);
            const [viso, busto] = [diffuse(col, 160, 1.01), diffuse(col, 30, 1.01)];
            for (let i = 0; i < n; i++) {
                const u = u0[i];
                const free = 1 - wArm[i];
                P[i * 3 + c] += (viso[i] - col[i]) * smooth(0.85, 0.885, u) + (busto[i] - col[i]) * free * (smooth(0.44, 0.47, u) * (1 - smooth(0.76, 0.8, u)));
            }
        });
    }
    let frame = armFrame(A.armpit + 0.024, xMax * 0.93);
    if (!raw) {
        const k = FIX[sex];
        const { axis: ax, path, armS } = frame;
        const inward = ax[0][0] * (1 - k.shoulder);
        const width = curve([[0.42, k.hipX], [0.52, k.hipX], [0.6, 1], [0.72, 1], [0.785, k.shoulder], [0.82, k.shoulder], [0.86, 1], [0.89, 1], [0.93, k.head]]);
        const depth = curve([[0.38, 1], [0.47, k.hipZ], [0.5, k.hipZ], [0.555, 1]]);
        const ankle = [];
        for (let i = 0; i < n; i++) if (Math.abs(P[i * 3 + 1] - 0.06) < 0.01) ankle.push([Math.abs(P[i * 3]), P[i * 3 + 2]]);
        const [ax0, az0] = [0, 1].map((c) => ankle.reduce((t, q) => t + q[c], 0) / ankle.length);
        for (let i = 0; i < n; i++) {
            const [x, u, z] = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]];
            const sg = x < 0 ? -1 : 1;
            const wa = wArm[i];
            const wl = wLeg[i] * (1 - wa);
            const foot = (k.foot - 1) * (1 - smooth(0.035, 0.08, u));
            const along = path.map((g, c) => (k.arm - 1) * (g(armS[i]) - ax[0][c]));
            P[i * 3] += (1 - wa - wl) * x * (width(u) - 1) + wl * sg * (0.068 * (k.hipX - 1) + (Math.abs(x) - ax0) * foot) + wa * sg * (along[0] - inward);
            P[i * 3 + 1] += wa * along[1];
            P[i * 3 + 2] += (1 - wa) * ((z - 0.012) * (depth(u) - 1) + wl * (z - az0) * foot) + wa * along[2];
        }
        frame = armFrame(A.armpit + 0.024 - inward, (xMax * 0.93 - ax[0][0]) * k.arm + ax[0][0] - inward);
    }
    const { axis, onAxis, armS, armO } = frame;

    const b = { P, idx, A, wArm, wLeg, armO, armS, shoulder: axis[0], cuts: {} };

    // assi lisci di tronco e gambe: centro del giro a varie quote
    const mids = (us, leg) => us.map((u) => {
        const pts = horizontal(b, u, leg).map((e) => onEdge(P, e));
        const xs = pts.map((p) => p[0]);
        const zs = pts.map((p) => p[2]);
        return { u, x: -(Math.min(...xs) + Math.max(...xs)) / 2, z: (Math.min(...zs) + Math.max(...zs)) / 2, a: (Math.max(...xs) - Math.min(...xs)) / 2, b: (Math.max(...zs) - Math.min(...zs)) / 2 };
    });
    const torso = mids([0.505, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8, 0.83, 0.855], false);
    const leg = mids([0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.44], true);
    b.torsoZ = table(curve(torso.map((q) => [q.u, q.z])));
    b.torsoB = table(curve(torso.map((q) => [q.u, q.b])));
    b.legX = table(curve(leg.map((q) => [q.u, q.x])));
    b.legZ = table(curve(leg.map((q) => [q.u, q.z])));
    b.thighA = leg[7].a;

    // lo stesso tronco con i rilievi (addominali, pettorali) spianati: serve quando li copre il grasso. La quota non cambia.
    b.soft = Float32Array.from(P);
    [0, 2].forEach((c) => {
        const s = diffuse(Float32Array.from({ length: n }, (_, i) => P[i * 3 + c]), 80, 1.02);
        for (let i = 0; i < n; i++) {
            const u = P[i * 3 + 1];
            const keep = (1 - wArm[i]) ** 2 * smooth(A.crotch - 0.03, A.fianchi, u) * (1 - smooth(0.74, 0.82, u));
            b.soft[i * 3 + c] += (s[i] - P[i * 3 + c]) * keep;
        }
    });

    // tagli dove passa il metro
    const site = onAxis(ARM_SITE);
    const o = [-site.c[0], site.c[1], site.c[2]];
    const nrm = new THREE.Vector3(-site.dir.x, site.dir.y, site.dir.z);
    const d2 = (q) => q.c.reduce((t, v, c) => t + (v - o[c]) ** 2, 0);
    const across = new THREE.Vector3(0, 0, 1).addScaledVector(nrm, -nrm.z).normalize();
    b.sites = {
        ...Object.fromEntries(KEYS.filter((k) => k !== 'braccio').map((k) => [k, { edges: horizontal(b, A[k], k === 'coscia' || k === 'polpaccio'), eu: [1, 0, 0], ev: [0, 0, 1] }])),
        braccio: { edges: section(P, idx, o, nrm.toArray()).sort((p, q) => d2(p) - d2(q))[0].edges, eu: across.toArray(), ev: new THREE.Vector3().crossVectors(nrm, across).normalize().toArray() },
    };
    b.girth = Object.fromEntries(KEYS.map((k) => [k, girth(b.sites[k].edges.map((e) => onEdge(P, e)), b.sites[k])]));
    return b;
};

const cache = {};
const bodyOf = (sex, raw) => (cache[sex + (raw ? 0 : 1)] ||= prepare(sex, raw));

// il metro a nastro: inviluppo convesso del giro (salta gli incavi, come quello vero), ripreso in 96 punti regolari
const hullOf = (pts, eu, ev) => {
    const dot = (p, e) => p[0] * e[0] + p[1] * e[1] + p[2] * e[2];
    const q = pts.map((p) => ({ a: dot(p, eu), b: dot(p, ev), p })).sort((m, n) => m.a - n.a || m.b - n.b);
    const cross = (o, m, n) => (m.a - o.a) * (n.b - o.b) - (m.b - o.b) * (n.a - o.a);
    const half = (list) => {
        const h = [];
        list.forEach((x) => { while (h.length > 1 && cross(h[h.length - 2], h[h.length - 1], x) <= 0) h.pop(); h.push(x); });
        h.pop();
        return h;
    };
    return [...half(q), ...half([...q].reverse())];
};
const girth = (pts, { eu, ev }) => {
    const h = hullOf(pts, eu, ev);
    return h.reduce((t, p, i) => { const q = h[(i + 1) % h.length]; return t + Math.hypot(p.a - q.a, p.b - q.b); }, 0);
};
const tape = (pts, eu, ev) => {
    const hull = hullOf(pts, eu, ev).map((x) => new THREE.Vector3(...x.p));
    const mid = hull.reduce((t, p) => t.add(p), new THREE.Vector3()).divideScalar(hull.length);
    hull.forEach((p) => p.sub(mid).multiplyScalar(1.015).add(mid)); // appena fuori dalla pelle
    const path = new THREE.CurvePath();
    hull.forEach((p, i) => path.add(new THREE.LineCurve3(p, hull[(i + 1) % hull.length])));
    return path.getSpacedPoints(96).slice(0, 96);
};

// ---------- deformazione ----------

// Le tabelle dei rapporti lungo il corpo, a partire dai rapporti r nei punti di misura.
// Quando si ingrassa il tronco non cresce uguale in tutte le direzioni: la pancia va in avanti, i glutei indietro.
const fields = (b, r) => {
    const { A } = b;
    const belly = lerp(r.fianchi, r.vita, 0.72);
    const main = curve([[A.crotch - 0.07, lerp(r.fianchi, r.coscia, 0.5)], [A.fianchi, r.fianchi], [0.57, belly], [A.vita, r.vita], [A.torace, r.torace], [0.8, 1 + (r.torace - 1) * 0.4], [A.collo - 0.025, 1 + (r.collo - 1) * 0.9], [A.collo, r.collo], [A.collo + 0.02, 1 + (r.collo - 1) * 0.45], [0.915, 1]]);
    const side = curve([[A.fianchi, 1], [A.vita, 0.85], [A.torace, 0.9], [0.8, 1]]);
    const front = curve([[A.fianchi, 0.9], [0.58, 1.5], [A.vita, 1.45], [A.torace, 1.1], [0.8, 1]]);
    const back = curve([[A.fianchi, 0.8], [A.vita, 0.6], [A.torace, 0.95], [0.8, 1]]);
    const dir = (w) => table((u) => { const q = main(u) - 1; return 1 + (q > 0 ? q * w(u) : q); });
    const shift = b.thighA * (r.coscia - 1) * 0.6; // la coscia cresce più in fuori che verso l'altra
    return {
        side: dir(side),
        front: dir(front),
        back: dir(back),
        leg: table(curve([[0.045, 1], [0.085, 1 + (r.polpaccio - 1) * 0.4], [A.polpaccio - 0.03, r.polpaccio], [A.polpaccio + 0.02, r.polpaccio], [0.29, 1 + (lerp(r.polpaccio, r.coscia, 0.5) - 1) * 0.9], [A.coscia - 0.03, r.coscia], [A.coscia + 0.01, r.coscia], [A.crotch + 0.02, lerp(r.coscia, r.fianchi, 0.7)]])),
        shift: table(curve([[0.05, shift * 0.6], [0.3, shift * 0.85], [0.41, shift]])),
        arm: table(curve([[0, 1 + (r.braccio - 1) * 0.75], [0.06, r.braccio], [0.11, r.braccio], [0.19, 1 + (r.braccio - 1) * 0.65], [0.29, 1 + (r.braccio - 1) * 0.25], [0.33, 1]])),
        armOut: 0.03 * (r.braccio - 1) * 0.4,
        fat: 0.85 * smooth(1.08, 1.45, r.vita),
    };
};

// nuova posizione del vertice i, scritta in out alla posizione k
const move = (b, f, i, out, k) => {
    const { P, soft } = b;
    const x = lerp(P[i * 3], soft[i * 3], f.fat);
    const u = P[i * 3 + 1];
    const z = lerp(P[i * 3 + 2], soft[i * 3 + 2], f.fat);
    const wa = b.wArm[i];
    const wl = b.wLeg[i] * (1 - wa);
    const wt = 1 - wa - wl;
    const sg = P[i * 3] < 0 ? -1 : 1;
    let dx = 0;
    let dy = 0;
    let dz = 0;
    if (wt > 0) {
        const cz = read(b.torsoZ, u);
        const h = read(b.torsoB, u);
        const s = lerp(read(f.back, u), read(f.front, u), smooth(-h, h, z - cz));
        dx += wt * x * (read(f.side, u) - 1);
        dz += wt * (z - cz) * (s - 1);
    }
    if (wl > 0) {
        const s = read(f.leg, u) - 1;
        dx += wl * ((x - sg * read(b.legX, u)) * s + sg * read(f.shift, u));
        dz += wl * (z - read(b.legZ, u)) * s;
    }
    if (wa > 0) {
        const s = read(f.arm, b.armS[i]) - 1;
        const [sx, sy, sz] = b.shoulder;
        const cz = read(b.torsoZ, sy);
        dx += wa * (sg * (b.armO[i * 3] * s + sx * (read(f.side, sy) - 1) + f.armOut));
        dy += wa * b.armO[i * 3 + 1] * s;
        dz += wa * (b.armO[i * 3 + 2] * s + (sz - cz) * (read(f.front, sy) - 1));
    }
    // la testa resta la sua: la deformazione sfuma sul collo lungo la linea della mandibola (bassa davanti, alta dietro)
    const jaw = lerp(lerp(0.895, 0.868, smooth(0, 0.045, P[i * 3 + 2])), 0.856, smooth(0.055, 0.075, P[i * 3 + 2]));
    const free = 1 - smooth(jaw - 0.012, jaw + 0.002, u);
    out[k] = x + dx * free;
    out[k + 1] = u + dy * free;
    out[k + 2] = z + dz * free;
};

const ringPoints = (b, f, edges) => edges.map(([i, j, t]) => {
    const q = [0, 0, 0, 0, 0, 0];
    move(b, f, i, q, 0);
    move(b, f, j, q, 3);
    return [lerp(q[0], q[3], t), lerp(q[1], q[4], t), lerp(q[2], q[5], t)];
});

// quanto cresce ogni giro, in proporzione, per ogni punto di BMI: stima le misure che mancano da quelle che ci sono
const PER_BMI = { collo: 0.018, torace: 0.021, vita: 0.031, fianchi: 0.02, braccio: 0.03, coscia: 0.022, polpaccio: 0.018 };
const BASE_BMI = 22;

// altezza in metri; un numero ancora a metà («1», «17») non conta
export const bodyHeight = (m) => (m.altezza >= 50 && m.altezza <= 250 ? m.altezza : 175) / 100;

// Oltre una certa taglia la figura non segue il metro alla lettera: verrebbe un corpo sproporzionato, con testa, mani e piedi piccoli.
// Le differenze grandi si attenuano e ogni giro si avvicina al resto del corpo. I centimetri veri restano scritti accanto.
const LIBERO = 0.16, IN_PIU = 0.24; // fino a +16% identico, poi si avvicina senza superarlo a +40%
export const attenua = (r) => { const x = r - 1; return x <= LIBERO ? r : 1 + LIBERO + IN_PIU * (1 - Math.exp(-(x - LIBERO) / IN_PIU / 1.6)); };
const armonizza = (want) => {
    const livello = KEYS.reduce((t, k) => t + (want[k] - 1) / PER_BMI[k], 0) / KEYS.length;
    const quanto = 0.45 * smooth(8, 20, livello); // chi è vicino al normopeso resta com'è
    KEYS.forEach((k) => { want[k] = attenua(lerp(want[k], 1 + PER_BMI[k] * livello, quanto)); });
    return want;
};

// rapporti tra i giri voluti e quelli della mesh. Un valore lontanissimo dal possibile è una cifra ancora da finire: si ignora.
const targets = (b, m) => {
    const H = bodyHeight(m);
    const want = {};
    KEYS.forEach((k) => {
        const r = (m[k] || 0) / 100 / (b.girth[k] * H);
        if (r > 0.55) want[k] = Math.min(2.6, r);
    });
    const known = Object.keys(want);
    const bmi = (m.peso || 0) / (H * H);
    const signs = [];
    if (bmi > 10) signs.push(Math.min(60, bmi) - BASE_BMI);
    if (known.length) signs.push(known.reduce((t, k) => t + (want[k] - 1) / PER_BMI[k], 0) / known.length);
    const level = signs.length ? signs.reduce((t, v) => t + v, 0) / signs.length : 0;
    KEYS.forEach((k) => { want[k] ??= Math.max(0.7, 1 + PER_BMI[k] * level); });
    return armonizza(want);
};

// m = { sesso, altezza(cm), peso(kg), collo, torace, vita, fianchi, braccio, coscia, polpaccio (cm) }
// raw: la mesh senza correzioni, per chi ha disegnato sopra la sua mappa (muscoli dell'allenamento)
export const buildHumanGeometry = (m, raw = false) => {
    const b = bodyOf(m.sesso === 'F' ? 'F' : 'M', raw);
    const H = bodyHeight(m);
    const want = targets(b, m);

    const r = { ...want };
    let f = fields(b, r);
    for (let step = 0; step < 12; step++) {
        let worst = 0;
        KEYS.forEach((k) => {
            const got = girth(ringPoints(b, f, b.sites[k].edges), b.sites[k]) / b.girth[k];
            worst = Math.max(worst, Math.abs(got / want[k] - 1));
            r[k] = Math.max(0.4, Math.min(3.5, r[k] * (want[k] / got)));
        });
        if (worst < 0.002) break;
        f = fields(b, r);
    }

    const out = new Float32Array(b.P.length);
    for (let i = 0; i < out.length / 3; i++) move(b, f, i, out, i * 3);
    for (let i = 0; i < out.length; i++) out[i] *= H;

    const ring = (edges) => edges.map((e) => onEdge(out, e));
    const box = (u, key) => {
        const edges = horizontal(b, u, key !== 'C');
        if (!edges) return null;
        const pts = ring(edges);
        const xs = pts.map((p) => p[0]);
        const zs = pts.map((p) => p[2]);
        const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
        return { y: u * H, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, a: (x1 - x0) / 2, b: (z1 - z0) / 2, ring: tape(pts, [1, 0, 0], [0, 0, 1]) };
    };
    const arm = b.sites.braccio;
    const armPts = ring(arm.edges);
    const sites = {
        ...Object.fromEntries(KEYS.filter((k) => k !== 'braccio').map((k) => [k, box(b.A[k], k === 'coscia' || k === 'polpaccio' ? 'L' : 'C')])),
        at: box,
        arm: { c: [0, 1, 2].map((c) => armPts.reduce((t, p) => t + p[c], 0) / armPts.length), ring: tape(armPts, arm.eu, arm.ev) },
    };

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(out, 3));
    geo.setIndex(new THREE.BufferAttribute(b.idx, 1));
    geo.computeVertexNormals();
    return { geo, sites };
};
