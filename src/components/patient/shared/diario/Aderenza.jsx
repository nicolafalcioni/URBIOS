import { useMemo, useState } from 'react';
import { Cruscotto } from '../../diet/analysis/Cruscotto';
import { Hills, Plate, num } from '../../diet/analysis/IndicesArt';
import { aderenza, inOre } from '../aderenza';
import { breve } from '../datiPaziente';
import { Ciotola, Griglia, Orologi, Profilo, Scambi, Scarti } from './disegni';
import { corto, giorno, migliaia } from './pezzi';

// Quanto ha seguito la dieta: lo stesso cruscotto degli indici, un disegno per dato. Il tocco ingrandisce e spiega.
const Niente = ({ children }) => <p className="ad-niente">{children}</p>;
const media = (l) => l.reduce((t, x) => t + x, 0) / (l.length || 1);
const COLORI = [['g', 'come da piano'], ['y', 'cambiato']];

// fino a sette giorni uno per uno, poi a settimane
const scarti = (interi) => {
    const d = (x) => x.kcal - x.piano, vicino = (s, p) => Math.abs(s) <= p * 0.1;
    if (interi.length <= 7) return interi.map((x) => ({ nome: `${giorno(x.data)} ${+x.data.slice(8)}`, d: d(x), vicino: vicino(d(x), x.piano) }));
    const gruppi = [];
    for (let i = interi.length; i > 0 && gruppi.length < 7; i -= 7) gruppi.unshift(interi.slice(Math.max(0, i - 7), i));
    return gruppi.map((l) => { const s = media(l.map(d)); return { nome: `dal ${breve(l[0].data)}`, d: s, vicino: vicino(s, media(l.map((x) => x.piano))) }; });
};

const riquadri = (a, kg) => {
    const interi = a.kcal.filter((x) => x.intero && x.piano > 0), diversi = a.ritocco + a.cambio, conOre = a.righe.filter((r) => r.ore), q = a.quantita[0];
    const sbalzo = interi.length ? media(interi.map((x) => x.kcal - x.piano)) : 0, delta = kg.length > 1 ? kg.at(-1).kg - kg[0].kg : 0;
    return [
        {
            id: 'piano', name: 'Seguiti', value: `${a.percento}%`, verdict: `${a.piano} pasti su ${a.segnati}`, legend: [COLORI[0], ['y', 'cambiati']],
            art: <Plate med={a.piano / a.segnati} other={diversi / a.segnati} nomi={['come da piano', 'cambiati']} />,
            about: 'I pasti mangiati come li hai scritti, o con una delle tue alternative. Conta solo i pasti che ha segnato.',
            itemsTitle: 'Come da piano, in %', items: a.righe.filter((r) => r.segnati).map((r) => ({ name: r.nome, value: Math.round((r.piano / r.segnati) * 100) })), itemsUnit: '%',
            data: [a.ritocco && `Altre quantità: ${a.ritocco}.`, a.cambio && `Altri alimenti: ${a.cambio}.`, a.vuoti && `Non segnati: ${a.vuoti}, non vuol dire saltati.`].filter(Boolean).join(' '),
        },
        {
            id: 'kcal', wide: true, name: 'Calorie rispetto al piano', value: interi.length ? migliaia(media(interi.map((x) => x.kcal))) : 'n.d.', unit: 'kcal al giorno',
            second: interi.length ? { value: `${sbalzo >= 0.5 ? '+' : ''}${migliaia(sbalzo)}`, unit: 'sul piano' } : undefined,
            art: interi.length ? <Scarti giorni={scarti(interi)} piano={media(interi.map((x) => x.piano))} /> : <Niente>Serve almeno un giorno segnato per intero.</Niente>,
            about: 'La riga è il piano. Le colonne dicono di quante kcal è andato sopra o sotto. Verde: entro il 10%.',
            itemsTitle: 'kcal per giorno', items: interi.slice(-14).map((x) => ({ name: `${giorno(x.data)} ${breve(x.data)}`, value: x.kcal })),
            data: [interi.length < a.kcal.length && `Restano fuori i giorni segnati a metà: ${a.kcal.length - interi.length}.`, a.extra && `Cibi fuori piano: ${a.extra}, già contati.`].filter(Boolean).join(' '),
        },
        {
            id: 'peso', name: 'Peso', value: kg.length ? `${num(kg.at(-1).kg, 1)} kg` : 'n.d.', verdict: kg.length > 1 ? `${delta > 0.05 ? '+' : ''}${num(delta, 1)} kg` : '',
            art: kg.length > 1 ? <Profilo dati={kg} /> : <Niente>{kg.length ? 'Una sola pesata.' : 'Non ha mandato pesate.'}</Niente>,
            about: 'Le pesate mandate dall’app.', itemsTitle: 'kg', items: [], more: <ul className="ad-elenco">{[...kg].reverse().slice(0, 12).map((x, i) => <li key={i}><span>{breve(x.data)}</span><b>{num(x.kg, 1)} kg</b></li>)}</ul>,
        },
        {
            id: 'pasti', tall: true, name: 'Pasto per pasto', value: `${a.giorniSegnati}`, unit: a.giorniSegnati === 1 ? 'giorno' : 'giorni', legend: [...COLORI, ['v', 'non segnato']],
            art: <Griglia righe={a.righe} date={a.date.slice(-14)} />,
            about: `Una riga per pasto, una colonna per giorno.${a.date.length > 14 ? ' Qui gli ultimi 14 giorni.' : ''}`,
            itemsTitle: 'Pasti cambiati', items: a.righe.filter((r) => r.ritocco + r.cambio).map((r) => ({ name: r.nome, value: r.ritocco + r.cambio })),
        },
        {
            id: 'orari', wide: true, name: 'Orari', value: '', art: conOre.length ? <Orologi righe={conOre} /> : <Niente>L’ora arriva dai prossimi invii.</Niente>,
            about: 'Le lancette segnano l’ora solita. Lo spicchio giallo va dalla volta più presto alla più tardi.',
            more: <ul className="ad-elenco">{conOre.map((r) => <li key={r.k}><span>{r.nome}</span><b>{inOre(r.ore.prima)} - {inOre(r.ore.ultima)}</b></li>)}</ul>,
        },
        {
            id: 'cambi', name: 'Cosa ha cambiato', value: `${a.cambi.length}`, unit: a.cambi.length === 1 ? 'alimento' : 'alimenti', art: a.cambi.length ? <Scambi lista={a.cambi} /> : <Niente>Nessun alimento diverso.</Niente>,
            about: 'A sinistra l’alimento del piano, in giallo quello mangiato. Accanto, quante volte su quanti pasti segnati.',
            itemsTitle: 'Volte', items: a.cambi.map((x) => ({ name: `${x.tipo === 'cambiato' ? `${corto(x.a)} al posto di ${corto(x.da)}` : x.tipo === 'tolto' ? `${corto(x.da)}, non mangiato` : `${corto(x.a)}, in più`} (${x.pasto})`, value: x.n })),
        },
        {
            id: 'perpasto', wide: true, name: 'Calorie per pasto', value: '', art: <Hills meals={a.righe.filter((r) => r.segnati).map((r) => ({ name: r.nome, value: r.kcal }))} />,
            about: 'Quante kcal porta in media ogni pasto, nei giorni in cui l’ha segnato.', itemsTitle: 'kcal in media', items: a.righe.filter((r) => r.kcal > 0).map((r) => ({ name: r.nome, value: r.kcal })),
        },
        {
            id: 'quantita', name: 'Quantità', code: q ? corto(q.nome) : '', value: q ? `${q.g >= q.p ? '+' : ''}${num((q.g / q.p - 1) * 100)}%` : '', unit: q ? 'sul piano' : '',
            art: q ? <Ciotola g={q.g} p={q.p} nome={q.nome} /> : <Niente>Sempre quelle del piano.</Niente>,
            about: 'L’alimento con la porzione cambiata più spesso: quanto ne mangia in media, e quanto ne avevi scritto.',
            more: a.quantita.length > 0 && <ul className="ad-elenco">{a.quantita.map((x) => <li key={`${x.pasto}|${x.nome}`}><span>{corto(x.nome)}<small>{x.pasto}</small></span><b>{x.g} g su {x.p} g</b></li>)}</ul>,
        },
    ];
};

export const Aderenza = ({ g, pesi }) => {
    const [ultimi, setUltimi] = useState(0);
    const tutta = useMemo(() => aderenza(g), [g]);
    const a = useMemo(() => (ultimi ? aderenza(g, ultimi) : tutta), [g, ultimi, tutta]);
    if (!a) return <p className="dd-vuoto">Nessun pasto segnato su questa dieta.</p>;
    const periodi = [7, 30].filter((n) => n < tutta.giorni);
    return (
        <>
            {periodi.length > 0 && <div className="dd-viste ad-periodo" role="group" aria-label="Periodo">{[...periodi, 0].map((n) => <button key={n} type="button" aria-pressed={ultimi === n} onClick={() => setUltimi(n)}>{n ? `${n} giorni` : 'Tutta'}</button>)}</div>}
            <Cruscotto tiles={riquadri(a, [...pesi].reverse())} />
            <p className="ad-piede">{breve(a.dal)} - {breve(a.al)}. Contano solo i pasti che ha segnato.</p>
        </>
    );
};
