// Lo storico della spesa (`tools.buys`): voci spuntate (`lista`) e prodotti scansionati, con prezzo e negozio se il paziente li scrive.
// Resta sul telefono. { id, k: voce della lista, name, g: quanto ne serviva, at, ean, price, store, conf: grammi della confezione }
import { arr, ymd } from './logic.js';

const senza = (t, k) => arr(t.buys).filter((b) => !(b.lista && b.k === k && ymd(b.at) === ymd()));
const scrivi = (t, b) => { t.shop[b.k] = 1; t.buys = [{ id: Date.now() + Math.random(), at: Date.now(), ...b }, ...senza(t, b.k)].slice(0, 600); };
// spuntare una voce la segna come presa oggi, toglierla in giornata la cancella; un prodotto letto prende il posto della voce spuntata
export const prendi = (t, x) => scrivi(t, { k: x.k, name: x.n, g: x.g || 0, lista: 1 });
export const compra = scrivi;
export const lascia = (t, k) => { delete t.shop[k]; t.buys = senza(t, k); };
// corregge una riga dello storico, che resta nel suo giorno; col prezzo non dipende più dalla spunta
export const correggi = (buys, id, nuovo) => arr(buys).map((b) => { if (b.id !== id) return b; const x = { ...b, ...nuovo }; if (x.price > 0) delete x.lista; return x; });

export const qty = (g) => (!g ? '' : g >= 1000 ? String(Math.round(g / 100) / 10).replace('.', ',') + ' kg' : g + ' g');
export const eur = (n) => (n || 0).toFixed(2).replace('.', ',') + ' €';
const somma = (l) => l.reduce((t, b) => t + (b.price || 0), 0);
const stesso = (t) => String(t || '').trim().toLowerCase();
const gruppi = (l, chiave) => [...l.reduce((m, b) => m.set(chiave(b), [...(m.get(chiave(b)) || []), b]), new Map())];

// una spesa = un giorno in un negozio, dalla più recente: [{ id, d, negozio, l, speso }]. Le voci senza negozio vanno con l'unico di quel giorno, se è uno solo
export const spese = (buys) => gruppi([...arr(buys)].sort((a, b) => b.at - a.at), (b) => ymd(b.at)).flatMap(([d, l]) => {
    const neg = new Set(l.map((b) => stesso(b.store)).filter(Boolean)), solo = neg.size === 1 ? [...neg][0] : '';
    return gruppi(l, (b) => stesso(b.store) || solo).map(([n, x]) => ({ id: d + '|' + n, d, negozio: (x.find((b) => b.store) || {}).store || '', l: x, speso: somma(x) }));
});

// una voce della dieta ha per chiave «piano|nome»; ciò che il paziente aggiunge ha «altro|…», gli acquisti di prima possono non averla
export const diSuo = (k) => String(k).startsWith('altro|');
const dellaDieta = (b) => !!b.k && !diSuo(b.k);

// I periodi: 7 e 30 giorni compreso oggi, 365 = questo mese e gli undici prima
const inizio = (gg, ora) => { const d = new Date(ora); d.setHours(0, 0, 0, 0); if (gg === 365) { d.setDate(1); d.setMonth(d.getMonth() - 11); } else d.setDate(d.getDate() - gg + 1); return d; };
const prima = (t, gg) => { const d = new Date(t); if (gg === 365) d.setFullYear(d.getFullYear() - 1); else d.setDate(d.getDate() - gg); return d.getTime(); };
const tra = (buys, da, a) => arr(buys).filter((b) => b.price > 0 && b.at >= da && b.at <= a);

// quanto si è speso: in tutto, per la dieta, per il resto, nei negozi; `diff` = % rispetto al periodo prima (null se non c'era niente)
export const riassunto = (buys, gg, ora = Date.now()) => {
    const da = inizio(gg, ora).getTime(), l = tra(buys, da, ora), speso = somma(l), p = somma(tra(buys, prima(da, gg), prima(ora, gg))), volte = spese(l).length;
    return { speso, dieta: somma(l.filter(dellaDieta)), resto: somma(l.filter((b) => !dellaDieta(b))), volte, media: volte ? speso / volte : 0, diff: p > 0 ? Math.round((speso / p - 1) * 100) : null,
        negozi: gruppi(l.filter((b) => stesso(b.store)), (b) => stesso(b.store)).map(([, x]) => ({ n: x[0].store.trim(), speso: somma(x) })).sort((a, b) => b.speso - a.speso) };
};
// le colonne del grafico: 7 giorni, 5 gruppi da 6 giorni, 12 mesi
export const colonne = (buys, gg, ora = Date.now()) => {
    const da = inizio(gg, ora), passo = (i) => { const d = new Date(da); if (gg === 365) d.setMonth(d.getMonth() + i); else d.setDate(d.getDate() + i * (gg === 7 ? 1 : 6)); return d; };
    return Array.from({ length: gg === 7 ? 7 : gg === 30 ? 5 : 12 }, (_, i) => ({ da: passo(i).getTime(), a: passo(i + 1).getTime() - 1, speso: somma(tra(buys, passo(i).getTime(), passo(i + 1).getTime() - 1)) }));
};

// La stessa cosa in negozi diversi: gli alimenti della dieta al chilo, se si conosce la confezione; il resto a parità di codice a barre, o di nome
const cosa = (b) => { const nome = dellaDieta(b) ? b.k.split('|').slice(1).join('|') : b.name;
    return dellaDieta(b) && b.conf > 0 ? { k: 'v:' + nome, nome, v: b.price / b.conf * 1000, kg: true } : { k: b.ean ? 'e:' + b.ean : 'n:' + stesso(b.name), nome: b.name, v: b.price, kg: false }; };
// ogni cosa comprata col suo prezzo, dalla più costosa in tutto: { k, nome, kg, dieta, speso, l: [{ at, store, v }] dal più recente }
export const prodotti = (buys, ora = Date.now(), giorni = 180) => gruppi(tra(buys, ora - giorni * 86400000, ora).sort((a, b) => b.at - a.at), (b) => cosa(b).k)
    .map(([k, l]) => ({ k, nome: cosa(l[0]).nome, kg: cosa(l[0]).kg, dieta: dellaDieta(l[0]), speso: somma(l), l: l.map((b) => ({ id: b.id, at: b.at, store: String(b.store || '').trim(), v: cosa(b).v })) })).sort((a, b) => b.speso - a.speso);
// l'ultimo prezzo di una cosa in ogni negozio: Map(negozio → prezzo)
const ultimi = (p) => p.l.reduce((m, x) => (x.store && !m.has(stesso(x.store)) ? m.set(stesso(x.store), x.v) : m), new Map());

// → { negozio, meno: % in meno rispetto agli altri, su: quanti prodotti } oppure null: servono almeno due prodotti confrontabili, negli ultimi sei mesi
export const conviene = (buys, dieta, ora = Date.now()) => {
    const punti = new Map(), nomi = new Map([...arr(buys)].sort((x, y) => x.at - y.at).map((b) => [stesso(b.store), String(b.store || '').trim()]));   // il nome come l'ha scritto l'ultima volta
    for (const p of prodotti(buys, ora)) {
        const m = ultimi(p); if (p.dieta !== dieta || m.size < 2) continue;
        for (const [n, v] of m) { const altri = [...m].filter(([x]) => x !== n).map(([, y]) => y); punti.set(n, [...(punti.get(n) || []), 1 - v / (altri.reduce((a, y) => a + y, 0) / altri.length)]); }
    }
    const [primo] = [...punti].filter(([, l]) => l.length >= 2).map(([n, l]) => ({ negozio: nomi.get(n), meno: Math.round(l.reduce((a, y) => a + y, 0) / l.length * 100), su: l.length })).sort((a, b) => b.meno - a.meno);
    return primo && primo.meno > 0 ? primo : null;
};
// due negozi fianco a fianco, solo sulle cose prese in tutti e due: { righe: [{ k, nome, kg, a, b }], a, b: il totale delle stesse cose }
export const confronto = (buys, a, b, ora = Date.now()) => {
    const righe = prodotti(buys, ora).flatMap((p) => { const m = ultimi(p), x = m.get(stesso(a)), y = m.get(stesso(b)); return x && y ? [{ k: p.k, nome: p.nome, kg: p.kg, a: x, b: y }] : []; });
    return { righe, a: righe.reduce((t, r) => t + r.a, 0), b: righe.reduce((t, r) => t + r.b, 0) };
};
