import { useContext } from 'react';
import { FoodIcon, FoodName } from '../ui/FoodIcon';
import { MicroPanel } from '../../../../stile/MicroPanel';
import { NavSlot } from '../../../../stile/PatientNav';
import { ask } from '../../../ui/ask';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { buildIndex, foodValues, searchFoods } from '../../../../ai/foodMatcher';
import { CountUp } from '../../shared/fx';
import { createPortal } from 'react-dom';
import { useCompact } from '../../../../hooks/useCompact';
import { ActionSheet } from '../../../mobile/MobileChrome';
import { MenuTable } from './MenuTable';
import { NotaPasto, PuntoPasto } from '../../shared/Segni';
import { chiave } from '../../shared/datiPaziente';
import { FoodPicker } from './FoodPicker';
import { PortionAmount } from './PortionAmount';
import { SubsModal } from './SubsModal';
import { DayCharts, DayTop } from './DayCharts';
import { GrammiSheet } from './GrammiSheet';
import { FormuleSheet } from './FormuleSheet';
import { Anello, Barra, COLORE, EsitoTotali, RigaTotali, CampoObiettivo, quantoManca, stato } from './PastoTotali';
import { fuoriObiettivo, grammiPer, partiDelPasto, percentualiMacro, scriviTotale } from '../logic/macroPasto';
import { daMostrare, macroOvunque, obiettiviPasti, oltreIlGiorno, scriviObiettivo, togliMacro } from '../logic/obiettiviPasti';
import { ripartizioneDi, ripartizioneOvunque, salvaRipartizione } from '../logic/ripartizione';
import { SaveMealModal } from './SaveMealModal';
import { dayTarget, dayTypeOf, addFood, addItems, removeMeal, swapSub, dayStatus, dayTotals, duplicateDay, macroGrams, mealKcal, newDay, dayLaf, removeItem, setGrams, withGrams } from './guidedLogic';

// Passo 2 — Menù: giorni, pasti e alimenti si modificano sul posto. In alto, sempre visibile, l'andamento rispetto all'obiettivo.

const Bar = ({ label, value, target, unit, color, pct: quota, goal }) => {
    const pct = target > 0 ? Math.min(100, (value / target) * 100) : 0;
    const over = target > 0 && value > target * 1.08;
    return (
        <div className="flex-1 min-w-[110px]">
            <div className="flex justify-between text-[12px] mb-1">
                <span className="text-[color:var(--muted)]">{label}</span>
                <span className="font-semibold">
                    {Math.round(value)}
                    {target > 0 && <span className="text-[color:var(--muted)] font-normal"> / {Math.round(target)}</span>} {unit}
                </span>
            </div>
            <div className="dg-bar">
                <i style={{ width: `${pct}%`, background: over ? '#C2413A' : color }}></i>
            </div>
            {quota >= 0 && <small className="block mt-1 text-[11.5px] text-[color:var(--muted)]">{quota}%{goal > 0 && ` su ${Math.round(goal)}%`}</small>}
        </div>
    );
};

export const FoodSearch = ({ index, onPick, onClose }) => {
    const [q, setQ] = useState('');
    const results = q.trim().length >= 2 ? searchFoods(q, index, 8) : [];
    return (
        <div className="dg-search">
            <div className="flex gap-2">
                <input autoFocus className="fld" placeholder="Cerca un alimento (es. pollo, riso, mela)…" value={q} onChange={(e) => setQ(e.target.value)} />
                <button className="dg-ghost" onClick={onClose} aria-label="Chiudi ricerca">
                    <i className="ph ph-x"></i>
                </button>
            </div>
            {q.trim().length >= 2 && results.length === 0 && <p className="text-[13px] text-[color:var(--muted)] mt-2">Nessun risultato. Aggiungi l’alimento dal pulsante “Alimenti” in alto.</p>}
            {results.length > 0 && (
                <div className="mt-2 rounded-xl border border-[color:var(--line)] bg-white overflow-hidden">
                    {results.map((f, i) => (
                        <button key={i} className="w-full text-left px-3.5 py-2.5 border-b last:border-b-0 border-[color:var(--line)] hover:bg-[color:var(--soft)] flex justify-between gap-3" onClick={() => onPick(f)}>
                            <span className="text-[14.5px]"><FoodName name={f.name} /></span>
                            <span className="text-[12.5px] text-[color:var(--muted)] flex-none">{Math.round(foodValues(f).kcal)} kcal/100 g</span>
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
};


export const MenuStep = ({ calcData, setCalcData, targets, dietDays, setDietDays, foodDB, mealLibrary, setMealLibrary, onLaf, onFoods, onAnalysis, onActiveDay, onRecipe, onGoals, onNext, barra }) => {
    const index = useMemo(() => buildIndex(foodDB), [foodDB]);
    const [dayIdx, setDayIdx] = useState(0);
    const [searching, setSearching] = useState(null); // id del pasto con la ricerca aperta
    const [openSubs, setOpenSubs] = useState(null); // id dell'alimento con le alternative aperte
    const [dragId, setDragId] = useState(null); // giorno trascinato
    const [overId, setOverId] = useState(null);
    const [savedMeal, setSavedMeal] = useState(null);
    const riepilogo = useRef(null); // il riquadro dei totali: quando esce scorrendo i totali passano nella fascia in alto
    const [formule, setFormule] = useState(false); // la finestra con le equazioni
    const [grammi, setGrammi] = useState(false); // il foglio «Sistema i grammi»
    const [primaDi, setPrimaDi] = useState(null); // { id, pesi | obiettivi, fatti }: i grammi o gli obiettivi di prima, finché il giorno non cambia ancora
    const [scritti, setScritti] = useState({}); // id del pasto → i totali scritti a mano, che restano mentre se ne scrivono altri
    const [saving, setSaving] = useState(null); // pasto di cui si sta scegliendo il nome per salvarlo
    const compact = useCompact(639);
    const nuovo = !!useContext(NavSlot);
    // giornate e pasti si decidono negli Obiettivi: qui si mettono solo gli alimenti. Con un solo giorno i sostituti sono in evidenza
    const single = dietDays.length <= 1;
    const [copying, setCopying] = useState(false);
    const [sheet, setSheet] = useState(null); // 'day' | 'delDay' (telefono)
    const [mealSheet, setMealSheet] = useState(null); // { id, kind: 'menu' | 'del' | 'rename' } per un pasto
    const [pasto, setPasto] = useState(null); // telefono: il pasto aperto, uno alla volta per non scorrere
    const [voce, setVoce] = useState(null); // telefono: l'alimento di cui si stanno cambiando i grammi
    // su computer il menù si apre accanto al tasto toccato (sul telefono resta il pannello dal basso)
    const anchor = (e) => {
        const r = e.currentTarget.getBoundingClientRect();
        const css = document.documentElement.style;
        css.setProperty('--menu-top', `${Math.max(12, Math.min(r.bottom + 6, window.innerHeight - 280))}px`);
        css.setProperty('--menu-left', `${Math.max(12, Math.min(r.left, window.innerWidth - 336))}px`);
        css.setProperty('--menu-right', 'auto');
    };
    const free = () => ['--menu-top', '--menu-left', '--menu-right'].forEach((k) => document.documentElement.style.removeProperty(k));
    useEffect(() => {
        if (mealSheet || copying) return undefined;
        const t = setTimeout(free, 500); // non subito: un sotto-menù si riapre nello stesso punto
        return () => clearTimeout(t);
    }, [mealSheet, copying]);
    useEffect(() => free, []);
    const day = dietDays[Math.min(dayIdx, dietDays.length - 1)];
    // ogni giorno ha il suo obiettivo se gli è stato dato un tipo (riposo, lavoro...), altrimenti vale quello del piano
    const targetOf = (d) => dayTarget(d, targets);
    const tdeeOf = (d) => (targetOf(d)?.isConfigured ? targetOf(d).kcal : 0);
    const tdee = tdeeOf(day);
    const tg = targetOf(day) || {};
    const gT = tdee ? macroGrams(tdee, { c: tg.c, p: tg.p, f: tg.f }) : { c: 0, p: 0, f: 0 };
    const dType = dayTypeOf(day) && day.targets ? dayTypeOf(day) : null;

    // il grafico "Smart" lavora sul giorno aperto
    useEffect(() => {
        if (day && onActiveDay) onActiveDay(day.id);
    }, [day?.id]); // eslint-disable-line react-hooks/exhaustive-deps

    // sposta un giorno (trascinando o con le frecce): il giorno resta quello selezionato
    const moveDay = (from, to) => {
        if (from === to || to < 0 || to >= dietDays.length) return;
        setDietDays((days) => {
            const next = [...days];
            const [d] = next.splice(from, 1);
            next.splice(to, 0, d);
            return next;
        });
        setDayIdx(to);
    };

    const saveMeal = (meal, title, note) => {
        if (!meal.items.length) return;
        const t = dayTotals({ meals: [meal] });
        setMealLibrary((prev) => [{ id: 'lib-' + Date.now(), title, items: JSON.parse(JSON.stringify(meal.items)), totals: t, savedAt: new Date().toLocaleDateString('it-IT'), note }, ...prev]);
        setSavedMeal(meal.id);
        setTimeout(() => setSavedMeal(null), 2500);
    };

    const addDay = () => {
        setDietDays((d) => [...d, newDay(calcData, d.length + 1)]);
        setDayIdx(dietDays.length);
    };

    if (!dietDays.length) {
        return (
            <div className="max-w-xl mx-auto text-center dg-in py-10">
                <div className="mx-auto w-16 h-16 rounded-full grid place-items-center text-3xl" style={{ background: 'var(--soft)' }}>
                    <i className="ph ph-fork-knife"></i>
                </div>
                <h2 className="dg-h mt-5">Costruiamo il menù</h2>
                <p className="dg-sub">Crea il primo giorno: avrà già i pasti che hai scelto. Poi aggiungi gli alimenti con la ricerca.</p>
                <button className="vw-next mt-6" onClick={addDay}>
                    <i className="ph ph-plus"></i> Crea il primo giorno
                </button>
            </div>
        );
    }

    const tot = dayTotals(day), ora = percentualiMacro(tot);
    const st = dayStatus(day, targetOf(day));
    // gli obiettivi di tutti i pasti si ricavano insieme: cambiarne uno sposta gli altri
    // la quota di ogni pasto è quella degli Obiettivi per questa giornata: scriverla qui o là è la stessa cosa
    const ripartizione = ripartizioneDi(calcData, day);
    const delGiorno = { meals: day.meals, kcal: tdee, macro: tg, dist: ripartizione };
    const obiettivi = new Map(daMostrare(obiettiviPasti(delGiorno)).map((o) => [o.id, o]));
    const attesoDi = (meal) => obiettivi.get(meal.id);
    const budgetFor = (meal) => attesoDi(meal).kcal;
    const suoiDi = (meal) => { const o = attesoDi(meal); return tdee && (o.suaQuota || o.suoiMacro) ? o : null; }; // solo se scritti a mano
    const update = (fn) => setDietDays((days) => fn(days));
    // «Sistema i grammi»: si propone quando il giorno è fuori obiettivo; dopo averlo usato, lo stesso posto rimette i grammi di prima
    const firma = (d, dist = ripartizione) => JSON.stringify([dist.map((x) => [x.name, x.value]), d.meals.map((m) => [m.macro || null, m.items.map((i) => [i.id, String(i.weight)])])]);
    const conGrammi = (pesi) => update((days) => days.map((d) => (d.id !== day.id ? d : { ...d, meals: d.meals.map((m) => ({ ...m, items: m.items.map((i) => (i.id in pesi && String(pesi[i.id]) !== String(i.weight) ? withGrams(i, pesi[i.id]) : i)) })) })));
    const usaGrammi = (pesi, pasto) => {
        const prima = Object.fromEntries(day.meals.flatMap((m) => m.items.map((i) => [i.id, i.weight])));
        setPrimaDi({ id: day.id, pasto, pesi: prima, fatti: firma({ meals: day.meals.map((m) => ({ ...m, items: m.items.map((i) => ({ id: i.id, weight: pesi[i.id] ?? i.weight })) })) }) });
        conGrammi(pesi);
    };
    // finché i grammi sono quelli appena calcolati si può tornare indietro
    const annullabile = primaDi?.id === day.id && primaDi.fatti === firma(day);
    const annulla = () => {
        if (primaDi.obiettivi) {
            const { macro, comune, quote } = primaDi.obiettivi;
            setCalcData((c) => ({ ...c, distribution: comune }));
            update((days) => days.map(({ dist, ...d }) => ({ ...d, ...(quote[d.id] ? { dist: quote[d.id] } : !(d.id in quote) && dist && { dist }), meals: d.meals.map((m) => (m.id in macro ? { ...togliMacro([m], m.id)[0], ...(macro[m.id] && { macro: macro[m.id] }) } : m)) })));
        } else conGrammi(primaDi.pesi);
        setPrimaDi(null);
    };
    // Un numero dell'obiettivo: si ricalcolano tutti gli altri, di questo pasto e degli altri pasti. valore null: torna a seguire il giorno
    const cambiaObiettivi = ({ calc = calcData, days }, pasto) => {
        const obiettivi = { comune: calcData.distribution, quote: Object.fromEntries(dietDays.map((d) => [d.id, d.dist])), macro: Object.fromEntries(dietDays.flatMap((d) => d.meals.map((m) => [m.id, m.macro]))) };
        setPrimaDi({ id: day.id, pasto, obiettivi, fatti: firma(days.find((d) => d.id === day.id), ripartizioneDi(calc, days.find((d) => d.id === day.id))) });
        if (calc !== calcData) setCalcData((c) => ({ ...c, distribution: calc.distribution }));
        setDietDays(days);
    };
    const scriviNellObiettivo = (meal, voce, valore) => {
        const r = valore === null ? { meals: togliMacro(day.meals, meal.id), dist: ripartizione, limite: null } : scriviObiettivo({ ...delGiorno, id: meal.id, voce, valore });
        if (!r) return undefined;
        const cambiaQuote = r.dist !== ripartizione, conMacro = dietDays.map((d) => (d.id === day.id ? { ...d, meals: r.meals } : d));
        const nuovi = cambiaQuote ? salvaRipartizione({ calc: calcData, days: conMacro, dayId: day.id, dist: r.dist }) : { days: conMacro };
        const ora = { ...delGiorno, meals: r.meals, dist: r.dist };
        const nome = { c: 'di carboidrati', p: 'di proteine', f: 'di grassi' }, oltre = oltreIlGiorno(ora)[0];
        const testo = r.limite !== null
            ? (nome[voce] ? `Con ${budgetFor(meal)} kcal si arriva al massimo a ${r.limite} g ${nome[voce]}: per averne di più alza le calorie.` : voce === 'kcal' ? `Il giorno è di ${r.limite} kcal: di più non si può.` : 'Il massimo è 100%.')
            : oltre ? `Sommando i pasti si arriva a ${oltre.chiesti} g ${nome[oltre.k]}, il giorno ne prevede ${oltre.giorno}.`
            : valore === null ? `${meal.title} segue di nuovo i macro del giorno.`
            : cambiaQuote ? `Fatto, anche negli Obiettivi${single ? '' : ` di ${day.title}`}. Gli altri pasti si adattano.` : `Fatto. Gli altri pasti si adattano: il giorno resta di ${Math.round(tdee)} kcal.`;
        const pasto = { id: meal.id, ok: r.limite === null && !oltre, testo };
        // un numero impossibile non cambia niente: può essere un errore di battitura
        if (r.limite !== null) return setPrimaDi({ id: day.id, pasto: { ...pasto, fermo: true }, pesi: {}, fatti: firma(day) });
        return cambiaObiettivi(nuovi, { ...pasto, ...(!single && { giorni: { quote: cambiaQuote, macro: r.meals !== day.meals } }) });
    };
    const scriviNelPasto = (meal, k, valore) => {
        const r = scriviTotale({ meal, k, valore, fissi: scritti[meal.id] });
        const nome = { kcal: 'kcal', c: 'g di carboidrati', p: 'g di proteine', f: 'g di grassi' }[k];
        const arriva = Math.round(r ? r.dopo[k] : dayTotals({ meals: [meal] })[k]);
        // lontano dal numero scritto non si tocca niente: porzioni assurde non servono a nessuno
        const cambia = r && Math.abs(r.dopo[k] - valore) <= valore * 0.06 && meal.items.some((i) => r.grammi[i.id] !== parseFloat(i.weight));
        const testo = cambia ? (r.centrato ? 'Grammi ricalcolati.' : `Grammi ricalcolati: più vicino di ${arriva} ${nome} non si va.`) : `Questi alimenti non arrivano a ${Math.round(valore)} ${nome}${r ? `, al ${arriva < valore ? 'massimo' : 'minimo'} ${arriva}` : ''}. ${arriva < valore ? 'Aggiungine uno' : 'Togline uno'} o cambialo.`;
        if (cambia) {
            setScritti((s) => ({ ...s, [meal.id]: r.fissi }));
            usaGrammi(r.grammi, { id: meal.id, ok: r.centrato, testo });
        } else setPrimaDi({ id: day.id, pasto: { id: meal.id, ok: false, testo, fermo: true }, pesi: {}, fatti: firma(day) });
    };
    // lo stesso per un alimento solo: si scrive il suo valore e cambiano i suoi grammi
    const scriviNelCibo = (meal, it, k, valore) => {
        const r = grammiPer(it, k, valore);
        if (!r) return;
        if (r.troppi) setPrimaDi({ id: day.id, pasto: { id: meal.id, ok: false, testo: `Per arrivarci servirebbero ${r.grammi} g di ${it.name}: meglio un altro alimento.`, fermo: true }, pesi: {}, fatti: firma(day) });
        else usaGrammi({ [it.id]: r.grammi }, { id: meal.id, ok: true, testo: `${it.name}: ora ${r.grammi} g.` });
    };
    const inTutti = ({ quote, macro }, meal) => {
        const x = quote ? ripartizioneOvunque({ calc: calcData, days: dietDays, dayId: day.id }) : { days: dietDays };
        cambiaObiettivi({ ...x, days: macro ? macroOvunque(x.days, day.id) : x.days }, { id: meal.id, ok: true, testo: `${quote ? 'Le stesse quote' : 'Gli stessi macro'} in tutti i giorni.` });
    };
    const esitoDi = (meal) => (annullabile && primaDi.pasto?.id === meal.id ? { ...primaDi.pasto, ovunque: primaDi.pasto.giorni && (() => inTutti(primaDi.pasto.giorni, meal)) } : null);
    const onAnnulla = primaDi?.pasto?.fermo ? undefined : annulla;
    const tastoGrammi = (cls = 'dg-link') => {
        if (annullabile && !primaDi.pasto) return (
            <button className={cls} onClick={annulla}>
                <i className="ph ph-arrow-counter-clockwise"></i> Rimetti i grammi di prima
            </button>
        );
        // anche quando il giorno torna, se un pasto con un obiettivo scritto a mano non lo raggiunge
        const pastoFuori = day.meals.some((m) => suoiDi(m) && m.items.length && fuoriObiettivo(dayTotals({ meals: [m] }), suoiDi(m)).length);
        return (st.id === 'off' || pastoFuori) && tot.kcal > 0 ? (
            <button className={cls} onClick={() => setGrammi(true)}>
                <i className="ph ph-sliders-horizontal"></i> Sistema i grammi
            </button>
        ) : null;
    };
    // Analisi c'è sempre, «Sistema i grammi» solo quando serve
    const tastiGiorno = (cls = '') => (
        <div className={`flex flex-wrap items-center gap-x-5 gap-y-2 ${cls}`}>
            {tastoGrammi()}
            <button className="dg-link" onClick={onAnalysis}><i className="ph ph-stethoscope"></i> Analisi nutrienti</button>
            <button className="dg-link" onClick={() => setFormule(true)} aria-label="Formule" title="Le formule dei calcoli"><i className="ph ph-info"></i></button>
        </div>
    );

    return (
        <div className={`max-w-3xl mx-auto dg-in dg-menu ${compact ? '' : 'is-table'}`}>

            {/* i comandi del menù stanno accanto a Salva e Versioni, in una riga sola */}
            {barra && !compact && !nuovo && createPortal(
                <>
                    {tastoGrammi('')}
                    <button type="button" onClick={onAnalysis}><i className="ph ph-stethoscope"></i>Analisi nutrienti</button>
                    <button type="button" className="dg-formule" onClick={() => setFormule(true)} aria-label="Formule" title="Le formule dei calcoli"><i className="ph ph-info"></i></button>
                </>,
                barra
            )}

            {/* Giorni (si riordinano trascinando o con le frecce) */}
            {/* sul telefono, con una giornata sola, la riga dei giorni non serve */}
            <div className={(compact || !nuovo) && single ? 'hidden' : 'flex items-center gap-2 mt-4'}>
                <div className={compact ? 'flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 flex-1 min-w-0 t-fade' : nuovo ? 'mt-view gd-tabs' : 'gd-tabs gd-grafico'}>
                    {dietDays.map((d, i) => {
                        const sd = dayStatus(d, targetOf(d));
                        return (
                            <button
                                key={d.id}
                                draggable
                                onDragStart={() => setDragId(d.id)}
                                onDragEnd={() => {
                                    setDragId(null);
                                    setOverId(null);
                                }}
                                onDragOver={(e) => {
                                    e.preventDefault();
                                    setOverId(d.id);
                                }}
                                onDrop={() => {
                                    const from = dietDays.findIndex((x) => x.id === dragId);
                                    if (from >= 0) moveDay(from, i);
                                    setDragId(null);
                                    setOverId(null);
                                }}
                                aria-pressed={i === dayIdx}
                                className={compact ? `dg-chip row ${i === dayIdx ? 'on' : ''}` : i === dayIdx ? 'on' : ''}
                                title={`${d.title}, ${Math.round(tdeeOf(d))} kcal`}
                                style={{ opacity: dragId === d.id ? 0.4 : 1, outline: overId === d.id && dragId && dragId !== d.id ? '2px dashed var(--ink)' : 'none', outlineOffset: 2 }}
                                onClick={() => setDayIdx(i)}
                            >
                                {(compact || nuovo) && <span className={`inline-block flex-none w-2 h-2 rounded-full ${compact ? 'mr-2' : ''}`} style={{ background: i === dayIdx ? '#fff' : sd.color }}></span>}
                                {compact ? d.title : <span className="truncate">{d.title}</span>}
                                {/* computer: ogni giorno mostra quanto è pieno, così i sette si confrontano a colpo d'occhio */}
                                {!compact && !nuovo && <Barra valore={dayTotals(d).kcal} atteso={tdeeOf(d)} />}
                                {compact && dayTypeOf(d) && d.targets && <em className="dg-badge-type">{dayTypeOf(d).short || dayTypeOf(d).label}</em>}
                            </button>
                        );
                    })}
                </div>
                {compact && (
                    !single && <button className="dg-ghost dg-more" aria-label="Opzioni del giorno" onClick={() => setSheet('day')}>
                        <i className="ph-bold ph-dots-three"></i>
                    </button>
                )}
            </div>

            {nuovo && !single && (
                <div className="mn-copy"><button onClick={(e) => { anchor(e); setCopying(true); }}>Copia in {day.title} da un altro giorno</button></div>
            )}

            {formule && <FormuleSheet calcData={calcData} day={day} kcal={tdee} macro={tg} laf={day.targets && calcData.guided?.dayMode !== 'same' ? dayLaf(day) : 0} onClose={() => setFormule(false)} />}
            {grammi && <GrammiSheet day={day} target={tg} budget={budgetFor} suoi={suoiDi} onApply={usaGrammi} onClose={() => setGrammi(false)} />}


            {/* Riepilogo sticky */}
            {!compact && (
                <div className={`dg-sticky ${nuovo ? '' : 'dc-card'}`} ref={riepilogo}>
                    <DayCharts tot={tot} tdee={Math.round(tdee)} gT={gT} macro={tg} day={day} foodDB={foodDB} calcData={calcData} targets={targets} onAnalysis={onAnalysis} pasti={day.meals.map((m) => ({ id: m.id, nome: m.title, kcal: mealKcal(m), atteso: budgetFor(m), quota: attesoDi(m).quota }))}>
                        {nuovo && tastiGiorno()}
                    </DayCharts>
                    {nuovo && <MicroPanel day={day} calcData={calcData} targets={targets} foodDB={foodDB} />}
                </div>
            )}
            {compact && <div className="dg-sticky dc-card" ref={riepilogo}>
                <div className="flex items-baseline justify-between gap-3 flex-wrap">
                    <p className="text-[26px] font-semibold leading-none">
                        <CountUp value={tot.kcal} duration={450} /> <span className="text-[14px] font-medium text-[color:var(--muted)]">{tdee ? `/ ${Math.round(tdee)} kcal` : 'kcal'}</span>
                    </p>
                    {dType && (
                        <button className="text-[12.5px] font-semibold px-2.5 py-1 rounded-full" style={{ background: 'var(--ink)', color: '#fff' }} onClick={onGoals} aria-label="Cambia negli Obiettivi">
                            <i className={`ph ${dType.icon}`}></i> {dType.label}
                        </button>
                    )}
                    {st.label && (
                        <span className="text-[12.5px] font-semibold px-2.5 py-1 rounded-full" style={{ background: st.id === 'ok' ? '#DCE9E1' : st.id === 'off' ? '#FDECEA' : 'var(--soft)', color: st.id === 'off' ? '#A12D22' : st.color }}>
                            {st.label}
                        </span>
                    )}
                </div>
                {tdee > 0 && <div className="mt-2"><Barra valore={tot.kcal} atteso={tdee} /></div>}
                <div className="flex gap-4 flex-wrap mt-3">
                    <Bar label="Carboidrati" pct={ora?.c} goal={tdee && tg.c} value={tot.c} target={gT.c} unit="g" color="var(--ink)" />
                    <Bar label="Proteine" pct={ora?.p} goal={tdee && tg.p} value={tot.p} target={gT.p} unit="g" color="var(--ink)" />
                    <Bar label="Grassi" pct={ora?.f} goal={tdee && tg.f} value={tot.f} target={gT.f} unit="g" color="var(--ink)" />
                </div>
                {tastiGiorno('mt-3')}
            </div>}

            {!nuovo && <DayTop key={compact ? 'tel' : 'pc'} card={riepilogo} tot={tot} tdee={tdee} gT={gT} />}

            {/* Pasti */}
            {!compact && <MenuTable onTotale={scriviNelPasto} onObiettivo={scriviNellObiettivo} onValore={scriviNelCibo} attesoDi={attesoDi} kcalGiorno={tdee} esitoDi={esitoDi} onAnnulla={onAnnulla} day={day} update={update} budgetFor={budgetFor} onMealMenu={(id, e) => { anchor(e); setMealSheet({ id, kind: 'menu' }); }} onRecipe={onRecipe} onSearch={setSearching} setOpenSubs={setOpenSubs} />}
            {/* telefono: i pasti in griglia, sotto solo quello scelto */}
            {compact && day.meals.length > 1 && (
                <div className="ph-meals" role="tablist" aria-label="Pasti">
                    {day.meals.map((m) => {
                        const on = m.id === (day.meals.find((x) => x.id === pasto) || day.meals[0]).id;
                        return (
                            <button key={m.id} type="button" role="tab" data-pasto={chiave(m.title)} aria-selected={on} className={`${on ? 'on' : ''} ${m.items.length ? 'pieno' : ''}`} onClick={() => setPasto(m.id)}>
                                <b>{m.title || 'Pasto'}</b>
                                <small style={on ? undefined : { color: COLORE[stato(mealKcal(m), budgetFor(m))] }}><PuntoPasto nome={m.title} />{Math.round(mealKcal(m))}{budgetFor(m) ? ` / ${budgetFor(m)}` : ''} kcal</small>
                            </button>
                        );
                    })}
                </div>
            )}
            {compact && day.meals.filter((m) => m.id === (day.meals.find((x) => x.id === pasto) || day.meals[0]).id).map((meal) => {
                const atteso = attesoDi(meal), sub = dayTotals({ meals: [meal] }), parti = partiDelPasto(meal);
                return (
                    <section key={meal.id} className="dg-card">
                        {tdee > 0 && <p className="pt-quota"><span><CampoObiettivo meal={meal} atteso={atteso} voce="quota" onObiettivo={scriviNellObiettivo} /> della giornata</span><b style={{ color: COLORE[stato(sub.kcal, atteso.kcal)] }}>{quantoManca(sub.kcal, atteso.kcal)}</b></p>}
                        <RigaTotali meal={meal} tot={sub} atteso={atteso} ha={tdee > 0} onScrivi={scriviNelPasto} onObiettivo={scriviNellObiettivo}><Anello valore={sub.kcal} atteso={atteso.kcal} size={58} stroke={7} /></RigaTotali>
                        <NotaPasto nome={meal.title} />
                        {esitoDi(meal) && <EsitoTotali esito={esitoDi(meal)} onAnnulla={onAnnulla} />}

                        <div className="mt-3">
                            {meal.items.length === 0 && <p className="text-[13.5px] text-[color:var(--muted)] py-2">Ancora vuoto.</p>}
                            {meal.items.map((it) => {
                                const k = ((parseFloat(it.kcal) || 0) * (parseFloat(it.weight) || 0)) / 100;
                                const di = (x, y) => Math.round(((parseFloat(x[y]) || 0) * (parseFloat(x.weight) || 0)) / 100);
                                // una riga per alimento, il resto si apre toccandola
                                return (
                                    <button key={it.id} type="button" className="ph-food" onClick={() => setVoce(it.id)}>
                                        <FoodIcon name={it.name} />
                                        <span>
                                            <b>{it.name || 'Alimento senza nome'}</b>
                                            <small>{Math.round(k)} kcal{parti[it.id] > 0 && `, ${parti[it.id]}% del pasto`}</small><small>C {di(it, 'c')} P {di(it, 'p')} G {di(it, 'f')}</small>
                                            {(it.subs || []).map((x) => <small key={x.id}>oppure {x.name}, {x.weight} g: {di(x, 'kcal')} kcal, C {di(x, 'c')} P {di(x, 'p')} G {di(x, 'f')}</small>)}
                                        </span>
                                        <em>{it.weight || 0} g</em>
                                        <i className="ph ph-caret-right" aria-hidden="true"></i>
                                    </button>
                                );
                            })}
                        </div>

                        <div className="flex gap-2">
                            <button className="dg-add" onClick={() => setSearching(meal.id)}>
                                <i className="ph ph-plus-circle"></i> Alimento
                            </button>
                            <button className="dg-add" onClick={() => onRecipe(day.id, meal.id)}>
                                <i className="ph ph-cooking-pot"></i> Ricetta
                            </button>
                            <button className="dg-add" aria-label={`Altro per ${meal.title}`} onClick={() => setMealSheet({ id: meal.id, kind: 'menu' })}>{savedMeal === meal.id ? 'Salvato' : 'Altro'}</button>
                        </div>
                    </section>
                );
            })}

            {!single && (
                <button className="dg-add" style={{ marginTop: 14 }} onClick={(e) => { anchor(e); setCopying(true); }}>
                    <i className="ph ph-copy"></i> Copia il menù da un altro giorno
                </button>
            )}
            {copying && createPortal(
                <ActionSheet
                    title={`Copia in ${day.title}`}
                    subtitle="Da quale giorno?"
                    onClose={() => setCopying(false)}
                    groups={[dietDays.filter((x) => x.id !== day.id).map((x) => ({
                        label: x.title,
                        icon: 'ph-copy',
                        note: `${Math.round(dayTotals(x).kcal)} kcal`,
                        disabled: !dayTotals(x).kcal,
                        onClick: async () => {
                            if (dayTotals(day).kcal && !(await ask(`Sostituire gli alimenti di ${day.title} con quelli di ${x.title}?`, 'Sostituisci'))) return;
                            const copy = duplicateDay(x);
                            update((d) => d.map((y) => (y.id === day.id ? { ...y, meals: copy.meals } : y)));
                        },
                    }))]}
                />,
                document.body
            )}

            {(() => {
                const m = mealSheet && day.meals.find((x) => x.id === mealSheet.id);
                if (!m) return null;
                // i pasti si cambiano negli Obiettivi; qui si può eliminare solo un pasto rimasto fuori dalla ripartizione
                const extra = !ripartizione.some((x) => Number(x.value) > 0 && String(x.name).toLowerCase() === String(m.title).toLowerCase());
                // lo stesso pasto del giorno prima o del giorno dopo
                const here = dietDays.indexOf(day);
                const near = [['prima', dietDays[here - 1]], ['dopo', dietDays[here + 1]]]
                    .filter(([, d]) => d)
                    .map(([when, d]) => {
                        const src = d.meals.find((x) => String(x.title).toLowerCase() === String(m.title).toLowerCase());
                        const empty = !src?.items.length;
                        return {
                            label: `Copia da ${d.title} (giorno ${when})`,
                            icon: 'ph-copy',
                            disabled: empty,
                            onClick: async () => {
                                if (m.items.length && !(await ask(`Sostituire gli alimenti di ${m.title} con quelli di ${d.title}?`, 'Sostituisci'))) return;
                                const items = duplicateDay({ ...d, meals: [src] }).meals[0].items;
                                update((days) => days.map((x) => (x.id !== day.id ? x : { ...x, meals: x.meals.map((y) => (y.id === m.id ? { ...y, items } : y)) })));
                            },
                        };
                    });
                const cfg = {
                    menu: {
                        title: m.title || 'Pasto',
                        subtitle: `${m.items.length} ${m.items.length === 1 ? 'alimento' : 'alimenti'}, ${Math.round(mealKcal(m))} kcal`,
                        groups: [
                            ...(near.length ? [near] : []),
                            [
                                { label: 'Salva nei pasti salvati', icon: 'ph-bookmark-simple', disabled: !m.items.length, onClick: () => setSaving(m) },
                                { label: 'Inserisci un pasto salvato', icon: 'ph-download-simple', disabled: !mealLibrary.length, onClick: () => setTimeout(() => setMealSheet({ id: m.id, kind: 'lib' }), 280) },
                            ],
                            ...(extra ? [[{ label: 'Elimina il pasto', icon: 'ph-trash', tone: 'danger', onClick: () => setTimeout(() => setMealSheet({ id: m.id, kind: 'del' }), 280) }]] : []),
                        ],
                    },
                    lib: {
                        title: `Inserisci in ${m.title}`,
                        subtitle: 'Pasti salvati',
                        groups: [mealLibrary.map((l) => ({ label: l.title, icon: 'ph-bookmark-simple', note: `${Math.round(l.totals?.kcal || 0)} kcal`, onClick: () => update((d) => addItems(d, day.id, m.id, l.items.map((it, i) => ({ ...it, id: `${Date.now()}-${i}` })))) }))],
                    },
                    del: {
                        title: `Eliminare ${m.title || 'il pasto'}?`,
                        subtitle: m.items.length ? 'Gli alimenti del pasto andranno persi.' : 'Il pasto è vuoto.',
                        groups: [
                            [{ label: 'Elimina il pasto', icon: 'ph-trash', tone: 'danger', onClick: () => update((d) => removeMeal(d, day.id, m.id)) }],
                            [{ label: 'Annulla', icon: 'ph-x', onClick: () => {} }],
                        ],
                    },
                }[mealSheet.kind];
                return createPortal(<ActionSheet key={mealSheet.kind} {...cfg} onClose={() => setMealSheet(null)} />, document.body);
            })()}
            {(() => {
                const meal = voce && day.meals.find((m) => m.items.some((x) => x.id === voce));
                if (!meal) return null;
                const it = meal.items.find((x) => x.id === voce);
                const g = parseFloat(it.weight) || 0;
                const per = (v) => Math.round(((parseFloat(v) || 0) * g) / 100);
                const grams = (v) => update((d) => setGrams(d, day.id, meal.id, it.id, v));
                return createPortal(
                    <div className="sheet-back" onClick={() => setVoce(null)}>
                        <div className="sheet t-cellsheet ph-foodsheet" role="dialog" aria-label={it.name || 'Alimento'} onClick={(e) => e.stopPropagation()}>
                            <div className="t-cell-head">
                                <div className="min-w-0">
                                    <p><FoodName name={it.name}>{it.name || 'Alimento senza nome'}</FoodName></p>
                                </div>
                                <button className="dg-ghost" onClick={() => setVoce(null)} aria-label="Chiudi">
                                    <i className="ph-bold ph-x"></i>
                                </button>
                            </div>
                            <div className="ph-tot">
                                {[['kcal', per(it.kcal)], ['Proteine', `${per(it.p)} g`], ['Carbo', `${per(it.c)} g`], ['Grassi', `${per(it.f)} g`]].map(([l, v]) => (
                                    <div key={l}>
                                        <b>{v}</b>
                                        <small>{l}</small>
                                    </div>
                                ))}
                            </div>
                            <PortionAmount key={it.id} item={it} onGrams={grams} />
                            {(it.subs || []).map((alt) => (
                                <div key={alt.id} className="dg-alt">
                                    <span>oppure {alt.name}, {alt.weight} g</span>
                                    <button onClick={() => { update((d) => swapSub(d, day.id, meal.id, it.id, alt.id)); setVoce(null); }} aria-label={`Scambia ${alt.name} con ${it.name}`}>
                                        <i className="ph ph-arrows-down-up"></i>
                                    </button>
                                </div>
                            ))}
                            <div className="ph-two">
                                <button type="button" className="dg-add is-solid" onClick={() => { setVoce(null); setOpenSubs(it.id); }}><i className="ph ph-arrows-left-right"></i> Alternative</button>
                                <button type="button" className="dg-add is-solid" style={{ color: 'var(--bad)' }} onClick={() => ask(`Eliminare ${it.name || 'questo alimento'}?`).then((ok) => { if (ok) { setVoce(null); update((d) => removeItem(d, day.id, meal.id, it.id)); } })}><i className="ph ph-trash"></i> Rimuovi</button>
                            </div>
                            <button type="button" className="vw-next t-cell-done" onClick={() => setVoce(null)}>Fine</button>
                        </div>
                    </div>,
                    document.body
                );
            })()}
            {(() => {
                const m = searching && day.meals.find((x) => x.id === searching);
                return m ? <FoodPicker mealTitle={m.title} kcal={mealKcal(m)} target={budgetFor(m)} index={index} onAdd={(f, grams) => update((d) => addFood(d, day.id, m.id, f, grams))} onClose={() => setSearching(null)} /> : null;
            })()}
            {(() => {
                const meal = openSubs && day.meals.find((m) => m.items.some((x) => x.id === openSubs));
                return meal ? <SubsModal item={meal.items.find((x) => x.id === openSubs)} day={day} meal={meal} foodDB={foodDB} index={index} update={update} onClose={() => setOpenSubs(null)} /> : null;
            })()}
            {saving && <SaveMealModal meal={saving} kcal={mealKcal(saving)} library={mealLibrary} onSave={(title, note) => saveMeal(saving, title, note)} onClose={() => setSaving(null)} />}

            {sheet && createPortal(
                <ActionSheet
                    key={sheet}
                    onClose={() => setSheet(null)}
                    {...({
                        day: {
                            title: day.title || 'Giorno',
                            subtitle: `${day.meals.length} pasti, ${Math.round(tot.kcal)} kcal`,
                            groups: [
                                [
                                    { label: 'Sposta prima', icon: 'ph-arrow-left', disabled: dayIdx <= 0, onClick: () => moveDay(dayIdx, dayIdx - 1) },
                                    { label: 'Sposta dopo', icon: 'ph-arrow-right', disabled: dayIdx >= dietDays.length - 1, onClick: () => moveDay(dayIdx, dayIdx + 1) },
                                ],
                                [{ label: 'Cambia le giornate negli Obiettivi', icon: 'ph-sliders', onClick: onGoals }],
                            ],
                        },
                    }[sheet])}
                />,
                document.body
            )}
        </div>
    );
};
