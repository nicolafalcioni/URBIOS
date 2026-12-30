import { NavSlot } from '../../../../stile/PatientNav';
import React, { useContext, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { MicroCtx } from '../../../../stile/MicroPanel';
import { inMenopausa, situazione } from '../../../../logic/womenStatus';
import { analyzePlan } from '../analysis/drvEngine';
import { percentualiMacro } from '../logic/macroPasto';
import { Anello, Barra, TINTA, stato } from './PastoTotali';

// Riepilogo del giorno (computer): una fascia sola, un disegno diverso per ogni dato: anello le calorie, barre i macro, una scala le proteine per kg,
// colonne i pasti, mezzo giro le fibre, un quadratino per ogni vitamina e minerale. I colori sono sempre gli stessi: giallo manca, verde raggiunto, rosso oltre.

const CASELLA = { ok: TINTA.ok, low: TINTA.sotto, mid: TINTA.sotto, high: TINTA.oltre };
const DETTO = { ok: 'raggiunto', low: 'manca', mid: 'manca', high: 'oltre il massimo' };
// il calcolo delle vitamine segue di un attimo chi scrive i grammi, così la tabella non rallenta
const useMicro = ({ day, foodDB, calcData, targets }) => {
    const ctx = useContext(MicroCtx), giorno = useDeferredValue(day);
    return useMemo(() => {
        if (!ctx?.drvDB || !giorno || !foodDB?.length) return null;
        const a = analyzePlan({
            days: [giorno], foodDB, drvDB: ctx.drvDB, targets,
            profile: { sex: calcData?.sex, age: calcData?.age, weight: calcData?.weight, menopause: inMenopausa(ctx.patient) },
            mode: { gravidanza: 'pregnant', allattamento: 'lactating' }[situazione(ctx.patient)] || 'standard',
        });
        return { fibre: a.nutrients.find((n) => n.def.label === 'Fibre' && n.target > 0), altri: a.nutrients.filter((n) => n.def.group !== 'Macro' && n.ref) };
    }, [ctx, giorno, foodDB, calcData, targets]);
};
// proteine per kg di peso su una scala da 0 a 2,5: il segno pieno è adesso, la tacca è l'obiettivo
const ProteineKg = ({ ora, atteso }) => {
    const x = (v) => 6 + Math.min(1, v / 2.5) * 98, t = (v) => v.toLocaleString('it-IT', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    return (
        <div className="dg-kg" title={`Proteine: ${t(ora)} g per kg di peso${atteso > 0 ? `, obiettivo ${t(atteso)}` : ''}`}>
            <svg width="110" height="26" viewBox="0 2 110 26" aria-hidden="true">
                <path d={`M6 20H104${[0, 0.5, 1, 1.5, 2, 2.5].map((v) => `M${x(v)} 20v${v % 1 ? 4 : 7}`).join('')}`} stroke="var(--ink)" fill="none" />
                {atteso > 0 && <path d={`M${x(atteso)} 3v17`} stroke="var(--ink)" strokeWidth="2" />}
                <path d={`M${x(ora)} 19l-5.5-10h11z`} fill={TINTA[stato(ora, atteso)]} stroke="var(--ink)" strokeLinejoin="round" />
            </svg>
            <small>proteine per kg</small><small><b>{t(ora)}</b>{atteso > 0 && ` / ${t(atteso)}`} g</small>
        </div>
    );
};
const MezzoGiro = ({ valore, atteso }) => {
    const L = Math.PI * 24, parte = Math.min(1, valore / atteso);
    return <svg width="50" height="26" viewBox="0 1 60 31" aria-hidden="true"><path d="M6 31a24 24 0 0 1 48 0" fill="none" stroke="var(--ink)" strokeWidth="10" /><path d="M6 31a24 24 0 0 1 48 0" fill="none" stroke="#fff" strokeWidth="8" /><path d="M6 31a24 24 0 0 1 48 0" fill="none" stroke={TINTA[valore >= atteso * 0.95 ? 'ok' : 'sotto']} strokeWidth="8" strokeDasharray={`${L * parte} ${L}`} /></svg>;
};

const colorOf = (value, target) => (!target ? 'var(--ink)' : value > target * 1.08 ? 'var(--bad)' : value >= target * 0.92 ? 'var(--ok)' : 'var(--ink)');

export const DayCharts = ({ tot, tdee, gT, macro, pasti = [], children, onAnalysis, ...dati }) => {
    const [info, setInfo] = useState(false);
    const nuovo = !!useContext(NavSlot), micro = useMicro(nuovo ? {} : dati);
    if (nuovo) return (
        <div className="nv-tot">
            <h3>
                Totale del giorno
                <button className="nv-i" aria-expanded={info} aria-label="Su quali alimenti è calcolato il totale" onClick={() => setInfo(!info)}>i</button>
            </h3>
            {info && <p className="nv-micro-info">Calcolato solo sugli alimenti principali del menù, micronutrienti compresi. Le sostituzioni non si sommano e possono avere valori diversi.</p>}
            {[['Energia kcal', tot.kcal, tdee], ['Proteine g', tot.p, gT.p], ['Carboidrati g', tot.c, gT.c], ['Grassi g', tot.f, gT.f]].map(([label, v, t]) => (
                <div key={label}>
                    <p><span>{label}</span><b style={t && v > t * 1.08 ? { color: 'var(--bad)' } : undefined}>{Math.round(v)}{t ? ` / ${Math.round(t)}` : ''}</b></p>
                    <span className="nv-bar"><i style={{ width: `${t ? Math.min(100, (v / t) * 100) : 0}%` }}></i></span>
                </div>
            ))}
            {children}
        </div>
    );
    const ora = percentualiMacro(tot), quote = pasti.filter((p) => p.atteso > 0), peso = parseFloat(String(dati.calcData?.weight ?? '').replace(',', '.')) || 0, bene = micro?.altri.filter((n) => n.status === 'ok').length;
    return (
        <div className="dg-giorno">
            <div className="dg-kcal">
                <Anello valore={tot.kcal} atteso={tdee} size={54} stroke={8} />
                <div><p>calorie</p><p><b>{Math.round(tot.kcal)}</b>{tdee > 0 && ` / ${tdee}`} kcal</p></div>
            </div>
            {[['c', 'carbo'], ['p', 'proteine'], ['f', 'grassi']].map(([k, nome]) => (
                <div key={k} className="dg-macro">
                    <p>{nome} <b>{Math.round(tot[k])}</b>{gT[k] > 0 && ` / ${gT[k]}`} g</p>
                    <Barra valore={tot[k]} atteso={gT[k]} />
                    <small title="Parte delle calorie del giorno: adesso e obiettivo"><b>{ora ? ora[k] : 0}%</b>{tdee > 0 && ` su ${Math.round(macro[k])}%`}</small>
                </div>
            ))}
            {peso > 0 && <ProteineKg ora={tot.p / peso} atteso={gT.p / peso} />}
            {quote.length > 0 && <div className="dg-pasti">
                {quote.map((p) => <div key={p.id} title={`${p.nome}: ${Math.round(p.kcal)} di ${p.atteso} kcal`}>
                    <span><i style={{ height: `${Math.min(100, (p.kcal / p.atteso) * 100)}%`, background: TINTA[stato(p.kcal, p.atteso)] }}></i></span>
                    <small><b>{String(p.quota).replace('.', ',')}%</b></small><small>{p.nome.split(' ')[0]}</small>
                </div>)}
            </div>}
            {micro?.fibre && <div className="dg-fibre" title={`Fibre: ${Math.round(micro.fibre.value)} g su ${Math.round(micro.fibre.target)} g`}>
                <MezzoGiro valore={micro.fibre.value} atteso={micro.fibre.target} /><small>fibre</small><small><b>{Math.round(micro.fibre.value)}</b> / {Math.round(micro.fibre.target)} g</small>
            </div>}
            {micro?.altri.length > 0 && <button type="button" className="dg-micro" onClick={onAnalysis} aria-label={`Vitamine e minerali: ${bene} su ${micro.altri.length} raggiunti. Apri l’analisi`}>
                <span>{micro.altri.map((n) => <i key={n.def.label} title={`${n.def.label}: ${DETTO[n.status] ? `${Math.round(n.pct)}%, ${DETTO[n.status]}` : 'dato incompleto'}`} style={{ background: CASELLA[n.status] || '#fff' }}></i>)}</span>
                <small>vitamine e minerali</small><small><b>{bene}</b> su {micro.altri.length} raggiunti</small>
            </button>}
        </div>
    );
};

// I totali nella fascia in alto: quando il riquadro grande è passato tutto sotto la fascia prendono il posto dei passi (.gb-steps).
// Nessuna seconda barra: sulla tabella non si sovrappone niente.
export const DayTop = ({ card, tot, tdee, gT }) => {
    const [on, setOn] = useState(false);
    const [slot, setSlot] = useState(null);
    useEffect(() => {
        let io; let raf;
        const start = () => {
            cancelAnimationFrame(raf);
            io?.disconnect();
            const el = card.current;
            const steps = document.querySelector('.vw-steps .gb-steps');
            if (!el || !steps) { raf = requestAnimationFrame(start); return; } // la fascia si riempie un attimo dopo il menù
            setSlot(steps);
            let root = el.parentElement; // chi scorre: la pagina o un riquadro interno
            while (root && !/auto|scroll/.test(getComputedStyle(root).overflowY)) root = root.parentElement;
            if (root === document.body || root === document.documentElement) root = null;
            const top = Math.max(0, Math.round(steps.closest('.vw-steps').getBoundingClientRect().bottom - (root ? root.getBoundingClientRect().top : 0)));
            io = new IntersectionObserver(([e]) => {
                setOn(!e.isIntersecting && e.boundingClientRect.width > 0 && e.boundingClientRect.bottom <= (e.rootBounds?.top ?? 0) + 1);
            }, { root, rootMargin: `-${top}px 0px 0px 0px` });
            io.observe(el);
        };
        start();
        window.addEventListener('resize', start);
        return () => { cancelAnimationFrame(raf); io?.disconnect(); window.removeEventListener('resize', start); };
    }, [card]);
    return slot && createPortal(
        <div className={`dc-top ${on ? 'on' : ''}`} aria-hidden={!on}>
            <div>
                {[['kcal', tot.kcal, tdee], ['Carbo', tot.c, gT.c], ['Proteine', tot.p, gT.p], ['Grassi', tot.f, gT.f]].map(([label, v, t]) => (
                    <p key={label}><span>{label}</span><b style={{ color: colorOf(v, t) }}>{Math.round(v)}</b>{t > 0 && <small>di {Math.round(t)}</small>}</p>
                ))}
            </div>
        </div>,
        slot
    );
};
