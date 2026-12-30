import { useEffect, useMemo, useRef, useState } from 'react';
import { FoodIcon } from '../../diet/ui/FoodIcon';
import { useDalPaziente } from '../dalPazienteCtx';
import { breve, note } from '../datiPaziente';
import { giorniDi, inOre, statoVoce } from '../aderenza';
import { corto, giorno, migliaia } from './pezzi';

// Un giorno per volta: a sinistra i giorni, a destra i suoi pasti in riga. Ogni nota sta accanto al pasto di cui parla, quante sono.

const statoDi = (c) => (!c ? 'vuoti' : c.stato === 'piano' ? 'piano' : 'cambio');
const Q = ({ s }) => <i className={`dd-q ${s}`} aria-hidden="true"></i>;

const Voce = ({ v }) => {
    const s = statoVoce(v);
    const nota = s === 'cambiato' || s === 'alternativa' ? `al posto di ${corto(v.was)}` : s === 'aggiunto' ? 'in più' : s === 'quantita' ? `nel piano ${v.p} g` : '';
    return (
        <li className={s === 'tolto' ? 'tolto' : ''}>
            <FoodIcon name={v.n} />
            <span>{v.n || 'Alimento'}{nota && <small>{nota}</small>}</span>
            <em>{s === 'tolto' ? 'non mangiato' : v.g ? `${v.g} g` : ''}</em>
        </li>
    );
};
const Note = ({ lista }) => lista.map((n, i) => <blockquote key={i}>{n.tipo === 'messaggio' && <small>Messaggio</small>}{n.testo}</blockquote>);

export const Giorni = ({ g }) => {
    const { fuoco } = useDalPaziente();
    const lista = useMemo(() => giorniDi(g), [g]);
    // si parte dal giorno chiesto, se no dall'ultimo in cui ha mangiato qualcosa
    const [quale, setQuale] = useState(() => (lista.find((x) => x.data === fuoco?.data) || lista.find((x) => x.righe.some((r) => r.c)) || lista[0])?.data);
    const x = lista.find((y) => y.data === quale) || lista[0];
    const ref = useRef(null);
    useEffect(() => { ref.current?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); }, [quale]);
    if (!x) return <p className="dd-vuoto">Ancora nessun giorno.</p>;
    const freccia = (e) => {
        const passo = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key], y = passo && lista[lista.indexOf(x) + passo];
        if (!y) return;
        e.preventDefault();
        setQuale(y.data);
        ref.current?.querySelector(`[data-g="${y.data}"]`)?.focus();
    };
    return (
        <div className="dd-giorni">
            <div className="dd-lista" role="tablist" aria-label="Giorno" ref={ref} onKeyDown={freccia}>
                {lista.map((y) => (
                    <button key={y.data} type="button" role="tab" data-g={y.data} aria-selected={y === x} tabIndex={y === x ? 0 : -1} aria-label={`${breve(y.data)}${y.note ? `, ${note(y.note)}` : ''}`} onClick={() => setQuale(y.data)}>
                        <b>{giorno(y.data)} {breve(y.data)}</b>
                        <span>{y.righe.map((r) => <Q key={r.k} s={statoDi(r.c)} />)}</span>
                        <em>{y.note > 0 && <><i className="ph ph-chat-circle-text" aria-hidden="true"></i>{y.note}</>}</em>
                    </button>
                ))}
            </div>
            <div className="dd-giorno" role="tabpanel">
                <div className="dd-riga dd-testa">
                    <h3>{giorno(x.data, 'long')} {breve(x.data)}</h3>
                    <span>Ha mangiato</span><span>kcal</span><span>Note</span>
                </div>
                {x.righe.map((r) => (
                    <div key={r.k} className="dd-riga">
                        <time>{r.c && r.c.ora !== null ? inOre(r.c.ora) : ''}</time>
                        <h4><Q s={statoDi(r.c)} />{r.nome}</h4>
                        {r.c ? <ul>{r.c.voci.map((v, i) => <Voce key={i} v={v} />)}</ul> : <p>non segnato</p>}
                        <b>{r.c ? migliaia(r.c.kcal) : ''}</b>
                        <div className="dd-note"><Note lista={r.note} /></div>
                    </div>
                ))}
                {x.extra.length > 0 && (
                    <div className="dd-riga">
                        <time></time><h4><Q s="cambio" />Fuori piano</h4>
                        <ul>{x.extra.map((e, i) => <Voce key={i} v={{ n: e.nome, g: e.g, a: false }} />)}</ul>
                        <b>{migliaia(x.extra.reduce((t, e) => t + (e.kcal || 0), 0))}</b>
                        <div className="dd-note"></div>
                    </div>
                )}
                {x.generali.length > 0 && <div className="dd-riga dd-generali"><time></time><h4>Sulla giornata</h4><p></p><b></b><div className="dd-note"><Note lista={x.generali} /></div></div>}
                {x.kcal > 0 && <div className="dd-riga dd-somma"><time></time><h4>In tutto</h4><p>{x.piano > 0 && `nel piano ${migliaia(x.piano)} kcal`}</p><b>{migliaia(x.kcal)}</b><div className="dd-note"></div></div>}
            </div>
            <p className="dd-legenda"><span><Q s="piano" />come da piano</span><span><Q s="cambio" />cambiato</span><span><Q s="vuoti" />non segnato</span><span><i className="ph ph-chat-circle-text" aria-hidden="true"></i>note</span></p>
        </div>
    );
};
