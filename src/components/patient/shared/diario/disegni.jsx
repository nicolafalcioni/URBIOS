import { Svg, num } from '../../diet/analysis/IndicesArt';
import { FoodIcon } from '../../diet/ui/FoodIcon';
import { breve } from '../datiPaziente';
import { inOre } from '../aderenza';
import { corto } from './pezzi';

// I disegni dell'aderenza, nello stile di quelli degli indici (diet/analysis/IndicesArt.jsx): bordo d'inchiostro, giallo e verde.
const Y = 'var(--ix-y)', G = 'var(--ix-g)', INK = 'var(--ink)';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const segno = (x) => (Math.abs(x) < 0.5 ? '0' : `${x > 0 ? '+' : ''}${num(x)}`);

// Calorie: la riga è il piano, ogni colonna dice quanto sopra o sotto è andato quel giorno. Verde = entro il 10%
export const Scarti = ({ giorni, piano }) => {
    // almeno un 15% di spazio per parte: uno scarto piccolo si vede piccolo
    const su = Math.max(piano * 0.15, ...giorni.map((x) => x.d)), giu = Math.max(piano * 0.15, ...giorni.map((x) => -x.d)), tutto = su + giu;
    return (
        <div className="ad-scarti" role="img" aria-label={giorni.map((x) => `${x.nome}: ${segno(x.d)} kcal`).join(', ')}>
            <div style={{ '--riga': `${(su / tutto) * 100}%` }}>
                {giorni.map((x) => {
                    const h = (Math.abs(x.d) / tutto) * 100, r = (su / tutto) * 100;
                    return (
                        <span key={x.nome}>
                            <i className={`${x.d < 0 ? 'giu' : ''} ${x.vicino ? 'ok' : ''}`} style={{ top: `${x.d < 0 ? r : r - h}%`, height: `${h}%` }}></i>
                            <b className={x.d < 0 ? 'giu' : ''} style={{ top: `${x.d < 0 ? r + h : r - h}%` }}>{segno(x.d)}</b>
                        </span>
                    );
                })}
            </div>
            <p>{giorni.map((x) => <small key={x.nome}>{x.nome}</small>)}</p>
        </div>
    );
};

// Pasto per pasto: una riga per pasto, una colonna per giorno
export const Griglia = ({ righe, date }) => (
    <div className="ad-griglia" style={{ '--n': date.length, '--righe': righe.length }}>
        <p>{date.map((d) => <small key={d}>{+d.slice(8)}</small>)}</p>
        {righe.map((r) => (
            <div key={r.k}>
                <span>{r.nome}</span>
                <p role="img" aria-label={`${r.piano} come da piano, ${r.ritocco + r.cambio} cambiati, ${r.vuoti} non segnati`}>{r.serie.slice(-date.length).map((s, i) => <i key={i} className={`dd-q ${s === 'ritocco' ? 'cambio' : s || 'niente'}`}></i>)}</p>
            </div>
        ))}
    </div>
);

// Orari: un orologio per pasto. Le lancette segnano l'ora solita, lo spicchio va dalla prima all'ultima
const punto = (m, r) => { const a = (m / 720) * 2 * Math.PI; return `${(50 + r * Math.sin(a)).toFixed(2)} ${(50 - r * Math.cos(a)).toFixed(2)}`; };
const Orologio = ({ ore }) => {
    const da = ore.prima, al = Math.min(ore.ultima, da + 719), ampio = al - da;
    return (
        <svg viewBox="0 0 100 100" aria-hidden="true">
            <circle cx="50" cy="50" r="46" fill="#fff" className="ix-ink" />
            {ampio > 4 && <path d={`M50 50L${punto(da, 46)}A46 46 0 ${ampio > 360 ? 1 : 0} 1 ${punto(al, 46)}Z`} fill={Y} className="ix-ink" />}
            {Array.from({ length: 12 }, (_, i) => <path key={i} d={`M${punto(i * 60, 46)}L${punto(i * 60, i % 3 ? 42 : 38)}`} stroke={INK} strokeWidth="1" vectorEffect="non-scaling-stroke" />)}
            <path d={`M50 50L${punto(ore.tipica, 25)}`} stroke={INK} strokeWidth="5" strokeLinecap="round" />
            <path d={`M50 50L${punto((ore.tipica % 60) * 12, 35)}`} stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="50" cy="50" r="4.5" fill={INK} />
        </svg>
    );
};
export const Orologi = ({ righe }) => (
    <div className="ad-orologi">
        {righe.slice(0, 6).map((r) => <figure key={r.k} aria-label={`${r.nome}: di solito ${inOre(r.ore.tipica)}, tra ${inOre(r.ore.prima)} e ${inOre(r.ore.ultima)}`}><Orologio ore={r.ore} /><figcaption><b>{inOre(r.ore.tipica)}</b>{r.nome}</figcaption></figure>)}
    </div>
);

// Cosa ha cambiato: l'alimento del piano e quello mangiato
export const Scambi = ({ lista }) => (
    <ul className="ad-scambi">
        {lista.slice(0, 3).map((x) => (
            <li key={`${x.pasto}|${x.da}|${x.a}`}>
                <span className={x.da ? '' : 'niente'}><FoodIcon name={x.da} /></span>
                <i className="ph ph-arrow-right" aria-hidden="true"></i>
                <span className={x.a ? 'on' : 'niente'}><FoodIcon name={x.a} /></span>
                <p><b>{x.a ? corto(x.a) : 'niente'}</b><small>{x.da ? `non ${corto(x.da)}` : 'in più'}</small></p>
                <em>{x.n} su {x.su}</em>
            </li>
        ))}
    </ul>
);

// Quantità: la ciotola si riempie, il filo è la porzione del piano
export const Ciotola = ({ g, p, nome }) => {
    const y = (v) => 104 - clamp((v / p) * 0.7, 0, 1) * 92, id = `ad-ciotola-${Math.round(g)}-${Math.round(p)}`;
    const d = 'M14 12H146C146 66 118 104 80 104S14 66 14 12Z';
    return (
        <Svg box="8 4 226 122" label={`${nome}: ${num(g)} g, nel piano ${num(p)} g`}>
            <defs><clipPath id={id}><path d={d} /></clipPath></defs>
            <path d={d} fill="#fff" />
            <g clipPath={`url(#${id})`}><rect x="8" y={y(g)} width="150" height="120" fill={Y} /><path d={`M8 ${y(g)}H152`} className="ix-ink" /></g>
            <path d={d} fill="none" className="ix-ink" />
            <path d="M56 104h48v6H56Z" fill={INK} className="ix-ink" />
            <path d={`M22 ${y(p)}H154`} stroke={INK} strokeWidth="1" vectorEffect="non-scaling-stroke" />
            <text x="158" y={y(p) + 4} className="ix-t" style={{ textAnchor: 'start' }}>piano {num(p)} g</text>
            <text x="80" y={Math.min(92, y(g) + 28)} className="ix-t-in">{num(g)} g</text>
        </Svg>
    );
};

// Peso: il profilo nel tempo, con il primo e l'ultimo valore
export const Profilo = ({ dati }) => {
    const kg = dati.map((d) => d.kg), min = Math.min(...kg), max = Math.max(...kg), t = dati.map((d) => Date.parse(d.data)), dura = t.at(-1) - t[0] || 1;
    const p = dati.map((d, i) => [14 + ((t[i] - t[0]) / dura) * 192, max === min ? 46 : 22 + ((max - d.kg) / (max - min)) * 48]);
    const linea = `M${p.map((x) => x.map((v) => v.toFixed(1)).join(' ')).join('L')}`;
    return (
        <Svg box="0 0 220 122" label={dati.map((d) => `${breve(d.data)}: ${num(d.kg, 1)} kg`).join(', ')}>
            <path d={`${linea}L${p.at(-1)[0]} 100L${p[0][0]} 100Z`} fill={Y} />
            <path d={linea} fill="none" className="ix-ink" />
            <path d="M6 100H214" className="ix-ink" />
            {p.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="3.5" fill={i === p.length - 1 ? G : '#fff'} className="ix-ink" />)}
            <text x="14" y={p[0][1] - 8} className="ix-t" style={{ textAnchor: 'start', fill: INK }}>{num(kg[0], 1)}</text>
            <text x="6" y="115" className="ix-t" style={{ textAnchor: 'start' }}>{breve(dati[0].data)}</text><text x="214" y="115" className="ix-t" style={{ textAnchor: 'end' }}>{breve(dati.at(-1).data)}</text>
        </Svg>
    );
};
