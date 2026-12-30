import React, { useMemo } from 'react';
import { bodyIndices, getComposition } from '../logic/composition';
import { stimaBiva, gruppiBiva } from '../../../logic/biva';
import { BivaGrafici, Legenda, Riquadri } from '../../../components/charts/BivaGrafici';
import { graficiCorpo, storiaCorpo } from '../../../logic/corpoGrafici';
import { ageAt } from '../../../dataExchange/util';
import { sessoNoto } from '../../../logic/sesso';
import { AMisura, BandGauge, Donut, HBars, MiniTrend, fmt } from './svgCharts';

// Grafici della composizione corporea: stessi componenti nella finestra di Analisi e nelle pagine del report.
// `only`: elenco dei riquadri da mostrare; `compact`: versione per la stampa (riquadri piccoli, quelli vuoti spariscono).

const num = (v) => parseFloat(String(v ?? '').replace(',', '.')) || 0;

const C = { fat: '#f43f5e', lean: '#10b981', blue: '#bfdbfe', green: '#86efac', mint: '#bbf7d0', yellow: '#FFE600', red: '#fecaca' };

// nella finestra le quantità hanno un colore solo, quello dei disegni della bioimpedenza; verde, giallo e rosso restano ai giudizi
const VIOLA = '#5B54D6', VIOLA2 = '#CBC8F3';

const FM_BANDS = {
    M: { min: 2, bands: [{ label: 'Essenziale', max: 5, color: C.blue }, { label: 'Atletico', max: 13, color: C.green }, { label: 'Fitness', max: 17, color: C.mint }, { label: 'Media', max: 24, color: C.yellow }, { label: 'Eccesso', max: 40, color: C.red }] },
    F: { min: 10, bands: [{ label: 'Essenziale', max: 13, color: C.blue }, { label: 'Atletico', max: 20, color: C.green }, { label: 'Fitness', max: 24, color: C.mint }, { label: 'Media', max: 31, color: C.yellow }, { label: 'Eccesso', max: 45, color: C.red }] },
};
const BMI_BANDS = { min: 15, bands: [{ label: 'Sottopeso', max: 18.5, color: C.blue }, { label: 'Normopeso', max: 25, color: C.green }, { label: 'Sovrappeso', max: 30, color: C.yellow }, { label: 'Obesità', max: 40, color: C.red }] };
const WHTR_BANDS = { min: 0.3, bands: [{ label: 'Basso', max: 0.4, color: C.blue }, { label: 'Ottimale', max: 0.5, color: C.green }, { label: 'Rischio', max: 0.6, color: C.yellow }, { label: 'Alto rischio', max: 0.75, color: C.red }] };
const WHR_BANDS = {
    M: { min: 0.7, bands: [{ label: 'Basso', max: 0.9, color: C.green }, { label: 'Moderato', max: 0.99, color: C.yellow }, { label: 'Alto', max: 1.2, color: C.red }] },
    F: { min: 0.6, bands: [{ label: 'Basso', max: 0.8, color: C.green }, { label: 'Moderato', max: 0.85, color: C.yellow }, { label: 'Alto', max: 1.1, color: C.red }] },
};
const FFMI_BANDS = {
    M: { min: 12, bands: [{ label: 'Basso', max: 17, color: C.blue }, { label: 'Nella media', max: 20, color: C.green }, { label: 'Elevato', max: 23, color: C.mint }, { label: 'Molto elevato', max: 28, color: C.yellow }] },
    F: { min: 10, bands: [{ label: 'Basso', max: 14, color: C.blue }, { label: 'Nella media', max: 17, color: C.green }, { label: 'Elevato', max: 20, color: C.mint }, { label: 'Molto elevato', max: 24, color: C.yellow }] },
};
const FMI_BANDS = {
    M: { min: 0, bands: [{ label: 'Basso', max: 3, color: C.blue }, { label: 'Normale', max: 6, color: C.green }, { label: 'Eccesso', max: 9, color: C.yellow }, { label: 'Obesità', max: 15, color: C.red }] },
    F: { min: 0, bands: [{ label: 'Basso', max: 5, color: C.blue }, { label: 'Normale', max: 9, color: C.green }, { label: 'Eccesso', max: 13, color: C.yellow }, { label: 'Obesità', max: 20, color: C.red }] },
};
const PHA_BANDS = {
    M: { min: 3, bands: [{ label: 'Basso', max: 5, color: C.red }, { label: 'Ridotto', max: 6, color: C.yellow }, { label: 'Buono', max: 7.5, color: C.green }, { label: 'Ottimo', max: 10, color: C.mint }] },
    F: { min: 3, bands: [{ label: 'Basso', max: 4.5, color: C.red }, { label: 'Ridotto', max: 5.5, color: C.yellow }, { label: 'Buono', max: 7, color: C.green }, { label: 'Ottimo', max: 9, color: C.mint }] },
};
export const bandOf = (v, def) => def.bands.find((b) => v <= b.max) || def.bands[def.bands.length - 1];

const PLICHE = [
    ['pl_pettorale', 'Pettorale'],
    ['pl_ascellare', 'Ascellare'],
    ['pl_tricipite', 'Tricipite'],
    ['pl_bicipite', 'Bicipite'],
    ['pl_sottoscap', 'Sottoscapolare'],
    ['pl_sovrailiaca', 'Sovrailiaca'],
    ['pl_addome', 'Addome'],
    ['pl_coscia', 'Coscia'],
    ['pl_polpaccio', 'Polpaccio'],
];
const CIRC = [
    ['cm_collo', 'Collo'],
    ['cm_torace', 'Torace'],
    ['cm_vita_min', 'Vita'],
    ['cm_fianchi_max', 'Fianchi'],
    ['circ_braccio', 'Braccio'],
    ['circ_avambr', 'Avambraccio'],
    ['circ_polso', 'Polso'],
    ['circ_coscia', 'Coscia'],
    ['circ_polpaccio', 'Polpaccio'],
    ['circ_caviglia', 'Caviglia'],
];

const DIAMETRI = [['dm_omero', 'Omero'], ['dm_femore', 'Femore'], ['dm_polso', 'Polso'], ['dm_biacrom', 'Biacromiale'], ['dm_biiliaco', 'Bi-iliaco'], ['dm_torace_trasv', 'Torace trasv.']];

const Card = ({ icon, title, sub, extra, children, compact, className = '' }) => (
    <div className={`bg-white border border-zinc-200 h-full flex flex-col ${compact ? 'cr-card rounded-xl px-3 py-2.5 gap-2' : 'ac-card rounded-2xl p-4 gap-3'} ${className}`} style={compact ? { breakInside: 'avoid' } : null}>
        <div className="flex items-start gap-2.5">
            <span className={`rounded-full bg-zinc-100 text-zinc-700 grid place-items-center flex-none ${compact ? 'w-6 h-6' : 'w-8 h-8'}`}>
                <i className={`ph-bold ${icon} ${compact ? 'text-[13px]' : 'text-[15px]'}`}></i>
            </span>
            <div className="min-w-0">
                <h4 className={`font-bold text-zinc-900 leading-tight text-[14px]`}>{title}</h4>
                {sub && <p className={`text-zinc-500 leading-snug ${compact ? 'text-[11px]' : 'text-[12px] mt-0.5'}`}>{sub}</p>}
            </div>
            {extra && <div className="ml-auto">{extra}</div>}
        </div>
        {children}
    </div>
);

const Empty = ({ children }) => <p className="text-zinc-500 text-[13px] text-center py-5 px-3 leading-relaxed">{children}</p>;

const Gauge = ({ title, note, compact, ...g }) => (
    <div>
        <div className={`flex items-baseline gap-2 text-[12px] mb-1`}>
            <span className="font-semibold text-zinc-700">{title}</span>
            {note && <span className="text-zinc-500">{note}</span>}
        </div>
        {compact ? <BandGauge {...g} px={11} height={60} /> : <AMisura>{(w) => <BandGauge {...g} W={w} px={12} height={62} sotto />}</AMisura>}
    </div>
);

// barre orizzontali: sul foglio nei colori di sempre, nella finestra a misura e con un colore solo
const Barre = ({ compact, color, ...r }) => (compact ? <HBars {...r} color={color} rowH={20} px={12} /> : <AMisura>{(w) => <HBars {...r} color={VIOLA} color2={VIOLA2} rowH={24} px={12} W={w} />}</AMisura>);

// indicatori affiancati nei riquadri larghi, uno sotto l'altro in stampa e sul telefono
const Affianca = ({ compact, children }) => (compact ? children : <div className={`grid gap-x-6 gap-y-3 grid-cols-1 ${['', 'sm:grid-cols-2', 'sm:grid-cols-3'][React.Children.toArray(children).length - 1]}`}>{children}</div>);

// nella finestra: righe sempre piene, due riquadri che si equivalgono oppure uno largo
const ORDINE = ['composizione', 'magra', 'grasso', 'rischio', 'pliche', 'circ', 'bia', 'forma', 'metodi', 'trend'];
const LARGHI = ['grasso', 'rischio', 'bia', 'forma', 'trend'];
const DALLA_BIA = ['tbw', 'bcm', 'smm'];
const NEI_DISEGNI = ['pha', 'tbw', 'ecw', 'icw', 'bcm', 'smm', 'asmm', 'asmi', 'liq', 'cel']; // già scritti sotto i disegni: non si ripetono

const Andamenti = ({ serie, compact, alto = 106 }) => (
    <div className={`grid ${compact ? 'cr-riempi grid-cols-2 gap-x-6 gap-y-1' : `grid-cols-1 gap-x-4 gap-y-2 ${serie.length === 1 ? '' : serie.length === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}`}>
        {serie.map((s) => (
            <div key={s.key}>
                <div className={`font-semibold text-zinc-700 ${compact ? 'text-[13px] -mb-[17px]' : `text-[13px] ${serie.length === 3 ? '' : '-mb-[18px]'}`}`}>{s.label}</div>
                {compact ? <MiniTrend pts={s.pts} unit={s.unit} color={s.color} height={alto} px={10.5} /> : <AMisura>{(w) => <MiniTrend pts={s.pts} unit={s.unit} color={VIOLA} height={alto} px={11.5} W={w} />}</AMisura>}
            </div>
        ))}
    </div>
);

const Stat = ({ label, value, unit, note, compact, strong }) => (
    <div className={`${compact ? '' : 'ac-num '}border rounded-xl text-center ${strong ? 'bg-zinc-900 border-zinc-900' : 'bg-white border-zinc-200'} ${compact ? 'px-1 py-2' : 'px-2 py-2.5'}`}>
        <div className={compact ? `font-semibold text-[11px] ${strong ? 'text-zinc-300' : 'text-zinc-600'}` : `text-[12px] truncate ${strong ? 'text-zinc-300' : 'text-zinc-500'}`}>{label}</div>
        <div className={`${compact ? 'font-extrabold' : 'font-semibold'} leading-tight tabular-nums ${strong ? 'text-white' : 'text-zinc-900'} text-[22px]`}>
            {value}
            {unit && <span className={unit === '°' ? '' : `font-semibold ml-0.5 ${compact ? `text-[12px] ${strong ? 'text-zinc-300' : 'text-zinc-600'}` : `text-[13px] ${strong ? 'text-zinc-300' : 'text-zinc-500'}`}`}>{unit}</span>}
        </div>
        {note && <div className={`truncate ${strong ? 'text-zinc-300' : 'text-zinc-500'} ${compact ? 'font-semibold text-[11px]' : 'text-[12px]'}`}>{note}</div>}
    </div>
);

// punti dell'andamento: visite salvate + quella mostrata (se non è già nello storico)
const trendSeries = (patient, visitData, report, sesso, eta, date, compact) => {
    const rows = (patient?.visite || []).map((v) => {
        const d = { ...(v.dettagli || {}), peso: v.peso ?? v.dettagli?.peso };
        return { date: v.data, d, r: v.dettagli || {} };
    });
    const curDate = date || new Date().toISOString().slice(0, 10);
    if (!rows.some((x) => String(x.date) === String(curDate))) rows.push({ date: curDate, d: visitData, r: report });
    rows.sort((a, b) => new Date(a.date) - new Date(b.date));
    const all = rows.map((x) => {
        const anni = patient?.dataNascita ? Math.floor(ageAt(patient.dataNascita, x.date)) : eta; // l'età di quella visita, non di oggi
        const c = getComposition(x.d, x.r, patient ? patient.sesso : sesso, anni);
        // nella pagina stampata restano i quattro di sempre: acqua, cellule e muscolo sono nel documento dei progressi
        const b = compact ? null : stimaBiva(x.d, { sesso: patient ? patient.sesso : sesso, eta: anni })?.stime;
        return { date: x.date, peso: num(x.d.peso), fm: c.fm, ffm: c.ffmKg, vita: num(x.d.cm_vita_min), tbw: b?.tbw, bcm: b?.bcm, smm: b?.smm };
    });
    return [
        ['peso', 'Peso', 'kg', '#4f46e5'],
        ['fm', 'Massa grassa', '%', C.fat],
        ['ffm', 'Massa magra', 'kg', '#059669'],
        ['vita', 'Vita', 'cm', '#0284c7'],
        ['tbw', 'Acqua totale', 'L', '#4f46e5'],
        ['bcm', 'Massa cellulare', 'kg', '#4f46e5'],
        ['smm', 'Muscolo scheletrico', 'kg', '#4f46e5'],
    ]
        .map(([k, label, unit, color]) => ({ key: k, label, unit, color, pts: all.filter((p) => p[k] > 0).map((p) => ({ date: p.date, v: p[k] })) }))
        .filter((s) => s.pts.length >= 2);
};

export const BodyCompositionCharts = ({ visitData = {}, report = {}, sesso = 'M', eta = null, only = null, compact = false, patient = null, date = null, columns, togli = [] }) => {
    const sx = sesso === 'F' ? 'F' : 'M';
    // `togli` (solo stampa): quello che un altro documento mostra già; 'indici' sono i sei numeri in testa
    const show = (id) => (!only || only.includes(id)) && !togli.includes(id === 'stats' ? 'indici' : id);
    const k = useMemo(() => bodyIndices(visitData, report, patient ? patient.sesso : sesso, eta), [visitData, report, patient, sesso, eta]);
    const comp = k.comp;
    const biva = useMemo(() => stimaBiva(visitData, { sesso: patient ? patient.sesso : sx, eta }), [visitData, patient, sx, eta]);
    const hasFm = comp.fm > 0;
    const pliche = PLICHE.map(([key, label]) => ({ label, value: num(visitData[key]) })).filter((r) => r.value > 0);
    const circ = CIRC.map(([key, label]) => {
        const dx = num(visitData[`${key}_dx`]);
        const sxv = num(visitData[`${key}_sx`]);
        const single = num(visitData[key]) || (key === 'circ_braccio' ? num(visitData.circ_braccio_flesso) : 0);
        return dx || sxv ? { label, value: dx || sxv, value2: dx && sxv ? sxv : 0 } : { label, value: single };
    }).filter((r) => r.value > 0);
    const diametri = DIAMETRI.map(([key, label]) => ({ label, value: num(visitData[key]) })).filter((r) => r.value > 0);
    const serie = useMemo(() => (show('trend') && patient ? trendSeries(patient, visitData, report, sx, eta, date, compact) : []), [patient, visitData, report, sx, eta, date, compact]); // eslint-disable-line react-hooks/exhaustive-deps

    const trend = serie.filter((s) => !DALLA_BIA.includes(s.key));
    const trendBia = serie.filter((s) => DALLA_BIA.includes(s.key));

    const fmDef = FM_BANDS[sx];
    const densita = (m) => fmt(num(report?.[`risultati_metodo_${m}`]?.densita) || NaN, 3);
    const srcNote = comp.source === 'stima' ? `stima ${comp.method}` : comp.source ? `Metodo ${comp.source}${comp.method ? ` · ${comp.method}` : ''}${compact && densita(comp.source) ? ` · densità ${densita(comp.source)}` : ''}` : '';
    const sumPl = pliche.reduce((a, r) => a + r.value, 0);

    const cards = [];
    const push = (id, node, ok, wide) => {
        if (!show(id)) return;
        if (!ok && (compact || id === 'pliche' || id === 'circ')) return; // nella finestra una misura mancante lascia la riga all'altra
        cards.push({ id, node, wide });
    };

    push(
        'composizione',
        <Card key="composizione" compact={compact} icon="ph-chart-donut" title="Composizione corporea" sub={hasFm ? srcNote : 'Massa grassa e massa magra'}>
            {hasFm ? (
                <div className={`flex items-center ${compact ? 'gap-3' : 'gap-4'}`}>
                    <div style={{ width: compact ? 'min(104px, 36%)' : 'min(128px, 38%)', flex: 'none' }}>
                        <Donut size={150} thick={22} parts={[{ value: comp.fmKg || comp.fm, color: compact ? C.fat : VIOLA2 }, { value: comp.ffmKg || 100 - comp.fm, color: compact ? C.lean : VIOLA }]} center={`${fmt(comp.fm)}%`} sub="grasso" subK={0.1} />
                    </div>
                    <div className={`flex-1 grid gap-2 text-[12.5px]`}>
                        {[
                            ['Massa grassa', comp.fmKg, compact ? C.fat : VIOLA2, `${fmt(comp.fm)}%`],
                            ['Massa magra', comp.ffmKg, compact ? C.lean : VIOLA, `${fmt(100 - comp.fm)}%`],
                        ].map(([l, kg, c, p]) => (
                            <div key={l} className="flex items-center gap-2">
                                <span className="w-2.5 h-2.5 rounded-full flex-none" style={{ background: c }} />
                                <span className={`text-zinc-600 whitespace-nowrap w-[6.4em]`}>{l}</span>
                                <b className="tabular-nums text-zinc-900 whitespace-nowrap">{kg ? `${fmt(kg)} kg` : p}</b>
                            </div>
                        ))}
                        {k.peso > 0 && (
                            <div className="flex items-center gap-2 pt-1 border-t border-zinc-100 text-zinc-500">
                                <span className="w-2.5 flex-none" />
                                <span className={`whitespace-nowrap w-[6.4em]`}>Peso totale</span>
                                <b className="tabular-nums text-zinc-900 whitespace-nowrap">{fmt(k.peso)} kg</b>
                            </div>
                        )}
                        {!compact && comp.A && comp.B && [['A', comp.A], ['B', comp.B]].map(([m, r]) => (
                            <div key={m} className="flex items-center gap-2 text-zinc-500">
                                <span className="w-2.5 flex-none" />
                                <span className="whitespace-nowrap w-[6.4em]">Metodo {m}</span>
                                <b className="tabular-nums text-zinc-900 whitespace-nowrap">{fmt(r.fm)}%</b>
                            </div>
                        ))}
                    </div>
                </div>
            ) : (
                <Empty>{pliche.length && !(eta > 0) ? 'Per stimare la massa grassa dalle pliche serve la data di nascita: aggiungila in anagrafica.' : pliche.length && !sessoNoto(patient ? patient.sesso : sesso) ? 'Per stimare la massa grassa dalle pliche serve il sesso: indicalo in anagrafica.' : pliche.length > 2 ? 'Con queste pliche e a questa età nessuna equazione è stata studiata: restano le misure.' : 'Inserisci le pliche nella visita: la massa grassa viene calcolata (o stimata) in automatico.'}</Empty>
            )}
        </Card>,
        hasFm
    );

    push(
        'grasso',
        <Card key="grasso" compact={compact} icon="ph-drop" title="Massa grassa" sub={`Riferimenti ${sx === 'F' ? 'donna' : 'uomo'} (ACE)`}>
            {hasFm ? (
                <Affianca compact={compact}>
                    <Gauge compact={compact} title="% massa grassa" note={bandOf(comp.fm, fmDef).label} value={comp.fm} unit="%" min={fmDef.min} bands={fmDef.bands} />
                    {k.fmi > 0 && <Gauge compact={compact} title="Indice di massa grassa (FMI)" note="kg/m²" value={k.fmi} min={FMI_BANDS[sx].min} bands={FMI_BANDS[sx].bands} />}
                </Affianca>
            ) : (
                <Empty>Dato non disponibile senza plicometria.</Empty>
            )}
        </Card>,
        hasFm
    );

    const risk = k.bmi > 0 || k.whtr > 0 || k.whr > 0;
    push(
        'rischio',
        <Card key="rischio" compact={compact} icon="ph-heartbeat" title="Indici di rischio" sub="Peso, girovita e salute cardiometabolica">
            {risk ? (
                <Affianca compact={compact}>
                    {k.bmi > 0 && <Gauge compact={compact} title="BMI" note={bandOf(k.bmi, BMI_BANDS).label} value={k.bmi} min={BMI_BANDS.min} bands={BMI_BANDS.bands} />}
                    {k.whtr > 0 && <Gauge compact={compact} title="Vita / altezza" note={bandOf(k.whtr, WHTR_BANDS).label} value={k.whtr} digits={2} min={WHTR_BANDS.min} bands={WHTR_BANDS.bands} />}
                    {k.whr > 0 && <Gauge compact={compact} title="Vita / fianchi" note={bandOf(k.whr, WHR_BANDS[sx]).label} value={k.whr} digits={2} min={WHR_BANDS[sx].min} bands={WHR_BANDS[sx].bands} />}
                </Affianca>
            ) : (
                <Empty>Servono peso, altezza e circonferenza vita.</Empty>
            )}
        </Card>,
        risk
    );

    push(
        'magra',
        <Card key="magra" compact={compact} icon="ph-barbell" title="Massa magra" sub="Muscoli, ossa e acqua in rapporto all'altezza">
            {k.ffmi > 0 ? (
                <>
                    <Gauge compact={compact} title="Indice di massa magra (FFMI)" note={`${fmt(comp.ffmKg)} kg`} value={k.ffmi} min={FFMI_BANDS[sx].min} bands={FFMI_BANDS[sx].bands} />
                    {!compact && <p className="text-[12px] text-zinc-500 leading-relaxed">FFMI = massa magra / altezza². Utile per seguire il mantenimento muscolare durante il dimagrimento.</p>}
                </>
            ) : (
                <Empty>Serve la massa grassa per calcolare la massa magra.</Empty>
            )}
        </Card>,
        k.ffmi > 0
    );

    push(
        'pliche',
        <Card key="pliche" compact={compact} icon="ph-ruler" title="Pliche" sub={pliche.length ? `Somma di ${pliche.length}: ${fmt(sumPl)} mm` : 'Spessore in millimetri'}>
            {pliche.length ? <Barre compact={compact} rows={pliche} unit="mm" color="#FFE600" /> : <Empty>Nessuna plica inserita.</Empty>}
        </Card>,
        pliche.length > 0 || (!compact && !circ.length)
    );

    push(
        'circ',
        <Card key="circ" compact={compact} icon="ph-arrows-out-line-horizontal" title="Circonferenze" sub={circ.some((r) => r.value2) ? 'Centimetri · destra e sinistra' : 'Centimetri per distretto'}>
            {circ.length ? <Barre compact={compact} rows={circ} unit="cm" color="#0ea5e9" legend={['Destra', 'Sinistra']} /> : <Empty>Nessuna circonferenza inserita.</Empty>}
        </Card>,
        circ.length > 0 || (!compact && !pliche.length)
    );

    // solo sul foglio: nell'app i diametri si leggono nella visita
    if (compact)
        push(
            'diametri',
            <Card key="diametri" compact icon="ph-arrows-in-line-horizontal" title="Diametri" sub="Larghezza delle ossa in centimetri">
                <HBars rows={diametri} unit="cm" color="#0ea5e9" rowH={20} px={12} />
            </Card>,
            diametri.length > 0
        );

    push(
        'bia',
        <Card key="bia" compact={compact} icon="ph-lightning" title="Bioimpedenza" sub="Angolo di fase: qualità e integrità delle cellule">
            {k.pha > 0 ? (
                <>
                    <div className={biva?.stime ? `grid items-center ${compact ? 'grid-cols-2 gap-6' : 'grid-cols-1 sm:grid-cols-2 gap-4'}` : 'contents'}>
                    <Gauge compact={compact} title="Angolo di fase" note={bandOf(k.pha, PHA_BANDS[sx]).label} value={k.pha} unit="°" min={PHA_BANDS[sx].min} bands={PHA_BANDS[sx].bands} />
                    <div className={`grid gap-1.5 text-center ${compact ? 'grid-cols-3 text-[12px]' : 'grid-cols-4 text-[13px]'}`}>
                        {[
                            ...(togli.includes('tab-rzxc') ? [] : [['Rz', k.rz, 'Ω'], ['Xc', k.xc, 'Ω']]),
                            ['Rz/H', k.rzH, 'Ω/m'],
                            ['Xc/H', k.xcH, 'Ω/m'],
                            ...(compact && biva?.stime && !togli.includes('tab-bia') ? [['Massa magra', biva.stime.ffm, 'kg', 1], ['Massa grassa', biva.stime.fm, 'kg', 1]] : []),
                        ].map(([l, v, u, d = 0]) => (
                            <div key={l} className="bg-zinc-50 rounded-lg py-1">
                                <div className={`${compact ? 'text-zinc-600 text-[11px] font-semibold' : 'text-zinc-500 text-[12px]'}`}>{l}</div>
                                <b className="text-zinc-900 tabular-nums">{fmt(v, d)}</b> <span className={compact ? 'text-zinc-600' : 'text-zinc-500'}>{u}</span>
                            </div>
                        ))}
                    </div>
                    </div>
                    {biva?.stime && <BivaGrafici biva={biva} className={compact ? 'bv-stampa' : 'ac-bia'} />}
                    {!compact && biva?.stime && (
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 text-[13px]">
                            {gruppiBiva(biva).flatMap((g) => g.righe).filter((r) => !NEI_DISEGNI.includes(r.k)).map((r) => (
                                <div key={r.k} className="py-1 xl:py-0.5 xl:flex xl:items-baseline xl:gap-2">
                                    <span className="block text-[12px] text-zinc-500">{r.l}</span>
                                    <b className={`font-semibold text-zinc-900 tabular-nums ${r.u ? 'whitespace-nowrap' : ''}`}>{r.v} <span className="font-normal text-zinc-500">{r.u}</span></b>
                                </div>
                            ))}
                        </div>
                    )}
                    {!compact && biva?.manca && <p className="text-[12px] text-zinc-500">{biva.manca}</p>}
                </>
            ) : (
                <Empty>Inserisci resistenza (Rz) e reattanza (Xc) nella bioimpedenza.</Empty>
            )}
        </Card>,
        k.pha > 0,
        !!biva?.stime
    );

    // il somatotipo ha la sua scheda; sulla carta la pagina ha già il suo riquadro
    const forma = useMemo(() => (compact || (only && !only.includes('forma')) ? [] : graficiCorpo(storiaCorpo(patient, visitData, report, date), patient || {}, sx).filter((g) => !g.k.startsWith('somato'))), [compact, only, patient, visitData, report, date, sx]);
    if (forma.length)
        push(
            'forma',
            <Card key="forma" icon="ph-chart-scatter" title="Forma del corpo e percentili" extra={<Legenda svg={forma.map((g) => g.svg)} />}>
                <Riquadri lista={forma} className="ac-forma" />
            </Card>,
            true,
            true
        );

    // solo sul foglio: nella finestra i due metodi stanno accanto alla ciambella
    if (compact && comp.A && comp.B)
        push(
            'metodi',
            <Card key="metodi" compact={compact} icon="ph-scales" title="Confronto dei metodi" sub="% massa grassa con le due formule scelte">
                <HBars
                    rows={[
                        { label: 'Metodo A', value: comp.A.fm, color: '#6366f1' },
                        { label: 'Metodo B', value: comp.B.fm, color: '#a78bfa' },
                    ]}
                    unit="%"
                    rowH={22}
                    px={12}
                />
                <p className={`text-zinc-500 text-[11px]`}>Differenza: {fmt(Math.abs(comp.A.fm - comp.B.fm))} punti percentuali.</p>
                {compact && !togli.includes('tab-metodi') && [['A', comp.A], ['B', comp.B]].map(([m, r]) => (
                    <p key={m} className="text-[12px] text-zinc-600">
                        <b className="text-zinc-900">Metodo {m}</b>: grassa {fmt(r.fmKg)} kg, magra {fmt(r.ffmKg)} kg{densita(m) && `, densità ${densita(m)}`}
                    </p>
                ))}
            </Card>,
            true
        );

    push(
        'trend',
        <Card key="trend" compact={compact} icon="ph-chart-line-up" title="Andamento nel tempo" sub={trend.length ? `${trend[0].pts.length} rilevazioni` : 'Servono almeno due visite'}>
            {trend.length ? (
                <>
                    <Andamenti serie={trend} compact={compact} alto={!compact ? 160 : k.pha > 0 ? 106 : 230} />
                    {!compact && trendBia.length > 0 && <Andamenti serie={trendBia} alto={130} />}
                </>
            ) : (
                <Empty>Con la prossima visita qui vedrai come cambiano peso, massa grassa e girovita.</Empty>
            )}
        </Card>,
        trend.length > 0,
        true
    );

    // nel report i riquadri seguono l'ordine richiesto, nella finestra quello che riempie le righe
    const ordine = only || ORDINE;
    cards.sort((a, b) => ordine.indexOf(a.id) - ordine.indexOf(b.id));

    if (compact && !cards.length && !show('stats')) return null; // sul foglio un riquadro vuoto non tiene il posto
    return (
        <div className={`flex flex-col ${compact ? 'gap-2' : 'gap-3'}`}>
            {show('stats') && (
                <div className={`grid ${compact ? 'grid-cols-6 gap-1.5' : 'grid-cols-3 sm:grid-cols-6 gap-2'}`}>
                    <Stat compact={compact} strong label="Peso" value={k.peso ? fmt(k.peso) : '--'} unit="kg" />
                    <Stat compact={compact} label="BMI" value={k.bmi ? fmt(k.bmi) : '--'} note={k.bmi ? bandOf(k.bmi, BMI_BANDS).label : ''} />
                    <Stat compact={compact} label="Massa grassa" value={hasFm ? fmt(comp.fm) : '--'} unit="%" note={hasFm ? (comp.source === 'stima' ? 'dalle pliche' : bandOf(comp.fm, fmDef).label) : 'servono le pliche'} />
                    <Stat compact={compact} label="Grasso" value={comp.fmKg ? fmt(comp.fmKg) : '--'} unit="kg" />
                    <Stat compact={compact} label="Massa magra" value={comp.ffmKg ? fmt(comp.ffmKg) : '--'} unit="kg" />
                    <Stat compact={compact} label="Angolo di fase" value={k.pha ? fmt(k.pha) : '--'} unit="°" note={k.pha ? bandOf(k.pha, PHA_BANDS[sx]).label : ''} />
                </div>
            )}
            {cards.length > 0 && (
                <div className={compact ? `grid gap-2 ${columns === 1 ? 'grid-cols-1' : columns === 2 ? 'grid-cols-2' : 'grid-cols-3'}` : 'grid grid-cols-1 sm:grid-cols-2 gap-3'}>
                    {cards.map((c) => (
                        <div key={c.id} className={!compact ? (LARGHI.includes(c.id) || cards.length === 1 || (['pliche', 'circ'].includes(c.id) && !(pliche.length && circ.length)) ? 'min-w-0 sm:col-span-2' : 'min-w-0') : !c.wide || columns === 1 ? '' : columns === 2 ? 'col-span-2' : 'col-span-3'}>
                            {c.node}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};
