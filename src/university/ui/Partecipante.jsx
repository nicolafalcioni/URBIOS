import React, { useMemo, useState } from 'react';
import { buildIndex, foodValues } from '../../ai/foodMatcher';
import { FoodPicker } from '../../components/patient/diet/guided/FoodPicker';
import { guidedCss } from '../../components/patient/diet/guided/guidedStyles';
import { defaultFoodDB } from '../../components/patient/diet/data/defaultFoodDB';
import { ask } from '../../components/ui/ask';
import { todayIso } from '../../components/patient/shared/planCommon.js';
import { toNum } from '../../dataExchange/util';
import { fmt } from '../../research/logic/report';
import { eQuestionario } from '../logic/carta';
import { aMano, annota, annullaUscita, escludi, registraUscita } from '../logic/caso';
import { disegnoDi, GIORNI, MOTIVI } from '../logic/catalogo';
import { prendiVisita, visiteUtili } from '../logic/pazienti';
import { ambitiVisita, campiModulo, cellaDi, codiceValido, FORMATO_CODICE, uscito, conCluster, derivateModulo, derivati, dubbi, dubbioCampo, leggi, modificaSoggetto, moduloDi, nomeCluster, normCodice, nuovoId, pienoArruolamento, pienoModulo, pienoVisita, scriviValore, variabile } from '../logic/studio';
import { Anello, Azioni, Box, Campo, Casella, Foglio, Passi, Pillola, Prove, Scegli, Segmenti, Suggerito, Tasto, Tondo } from './pezzi';
import { Motivo } from './Caso';
import { useCorrezioni } from './correzioni';
import { Guscio } from './Guscio';
import { Piano } from './Piano';

const giorno = (d) => d.split('-').reverse().join('/');
const righe = (t) => String(t || '').split('\n').map((x) => x.trim()).filter(Boolean);
const mostra = (n, c) => (Number.isFinite(n) ? `${fmt(n, c.dec ?? 1)}${c.unit ? ` ${c.unit}` : ''}` : '');
const Calcolate = ({ elenco, der, prima }) => <div className="un-numeri">{elenco.map((c) => <div key={c.key} className={Number.isFinite(der[c.key]) ? '' : 'is-vuoto'}><b>{Number.isFinite(der[c.key]) ? fmt(der[c.key], c.dec ?? 1) : '-'}</b><span>{c.label}{c.unit && `, ${c.unit}`}</span>{prima && Number.isFinite(prima[c.key]) && Number.isFinite(der[c.key]) && <em>{der[c.key] - prima[c.key] > 0 ? '+' : ''}{fmt(der[c.key] - prima[c.key], c.dec ?? 1)}</em>}</div>)}</div>;

const kcal = (cibi) => cibi.reduce((a, c) => a + (c.kcal * (Number(c.weight) || 0)) / 100, 0);
const Diario = ({ sogg, tempo, db, onDiario }) => {
    const [cerca, setCerca] = useState(null);
    const index = useMemo(() => buildIndex(db.diet_food_db?.length ? db.diet_food_db : defaultFoodDB), [db.diet_food_db]);
    const giorni = sogg.diari?.[tempo] || {};
    const aggiungi = (g) => (f, weight) => onDiario(g, (l) => [...l, { id: nuovoId('al'), name: f.name, weight, ...foodValues(f), fibra: Number(f.total_fiber) || 0 }]);
    return (
        <div className="un-diario">
            {GIORNI.map(([g, nome]) => {
                const cibi = giorni[g] || [];
                return (
                    <Box key={g} titolo={nome} lato={<>{cibi.length > 0 && <span>{Math.round(kcal(cibi))} kcal</span>}<Tondo icon="ph-plus" nome="Alimento" onClick={() => setCerca(g)} /></>}>
                        {cibi.map((c) => <div key={c.id} className="un-cibo"><span title={c.name}>{c.name}</span><Casella nome={`Quantità, ${c.name}`} unit="g" value={c.weight} onChange={(x) => onDiario(g, (l) => l.map((y) => (y.id === c.id ? { ...y, weight: x.replace(',', '.') } : y)))} /><button type="button" aria-label={`Togli ${c.name}`} onClick={async () => (await ask(`Togliere «${c.name}» dal diario?`, 'Togli')) && onDiario(g, (l) => l.filter((y) => y.id !== c.id))}><i className="ph ph-x" /></button></div>)}
                        {!cibi.length && <button type="button" className="un-attesa" onClick={() => setCerca(g)}><i className="ph ph-bowl-food" /></button>}
                    </Box>
                );
            })}
            {cerca && <><style>{guidedCss}</style><FoodPicker mealTitle={GIORNI.find(([g]) => g === cerca)[1].toLowerCase()} kcal={kcal(giorni[cerca] || [])} target={0} index={index} onAdd={aggiungi(cerca)} onClose={() => setCerca(null)} /></>}
        </div>
    );
};

const Ambito = ({ studio, sogg, tempo, id, db, der, onValore, onDiario }) => {
    const i = studio.tempi.findIndex((t) => t.id === tempo), prima = i > 0 ? studio.tempi[0] : null, derPrima = useMemo(() => prima && derivati(studio, sogg, prima.id), [studio, sogg, prima]);
    const m = moduloDi(studio, id), elenco = campiModulo(studio, m, sogg.sesso), calcolate = derivateModulo(studio, id).filter((c) => c.type !== 'cat');
    const v = sogg.valori?.[tempo] || {};
    return (
        <>
            {id === 'diario' ? <Diario sogg={sogg} tempo={tempo} db={db} onDiario={(g, fn) => onDiario(tempo, g, fn)} /> : (
                <div className={`un-griglia ${eQuestionario(m) ? 'is-medas' : ''}`}>
                    {elenco.map((c) => {
                        const x = v[c.key], d = dubbioCampo(c, x), scrivi = (y) => onValore(tempo, c.key, y), p = prima && c.type !== 'data' && sogg.valori?.[prima.id]?.[c.key], era = p && (c.type === 'num' ? mostra(leggi(c, p), { dec: c.dec }) : p);
                        return (
                            <Campo key={c.key} testo={<span title={c.domanda}>{c.label}</span>} lato={era && `T0 ${era}`} className={d ? 'is-dubbio' : ''}>
                                {c.type === 'data' ? <input type="date" className="un-testo" aria-label={c.label} value={x || ''} onChange={(e) => scrivi(e.target.value)} />
                                    : c.type === 'cat' && c.options?.length ? (c.options.length <= 4 && c.options.join('').length < 26 ? <Segmenti nome={c.label} value={x} opzioni={c.options} onChange={scrivi} /> : <Scegli nome={c.label} value={x} opzioni={x && !c.options.includes(x) ? [...c.options, x] : c.options} onChange={scrivi} />)
                                    : c.prove > 1 ? <Prove nome={c.label} unit={c.unit} quante={c.prove} value={x} dubbio={d} onChange={scrivi} /> : <Casella nome={c.label} unit={c.unit} value={x} dubbio={d} onChange={scrivi} />}
                                {d && <small>{d}</small>}
                            </Campo>
                        );
                    })}
                </div>
            )}
            {calcolate.length > 0 && <Calcolate elenco={calcolate} der={der} prima={derPrima} />}
        </>
    );
};

// l'andamento degli outcome in una riga
const Linea = ({ studio, sogg, chiave }) => {
    const c = variabile(studio, chiave);
    if (!c) return null;
    const v = studio.tempi.map((t) => { const d = derivati(studio, sogg, t.id); return chiave in d ? d[chiave] : leggi(c, sogg.valori?.[t.id]?.[chiave]); }), veri = v.filter(Number.isFinite);
    const min = Math.min(...veri), max = Math.max(...veri), x = (i) => (v.length < 2 ? 60 : 8 + (i / (v.length - 1)) * 104), y = (n) => (max === min ? 18 : 30 - ((n - min) / (max - min)) * 24), p = v.map((n, i) => [i, n]).filter(([, n]) => Number.isFinite(n));
    return <div className="un-linea"><span>{c.label}</span><svg viewBox="0 0 120 36" preserveAspectRatio="none" aria-hidden="true">{p.length > 1 && <polyline points={p.map(([i, n]) => `${x(i)},${y(n)}`).join(' ')} />}{p.map(([i, n]) => <path key={i} className="un-punto" d={`M${x(i)} ${y(n)}h0`} />)}</svg><b>{p.length ? mostra(p[p.length - 1][1], c) : '-'}</b></div>;
};

// Il braccio: a mano solo dove è permesso; altrimenti lo dice la randomizzazione, coperto se lo studio è in doppio cieco
const Braccio = ({ studio, sogg, onStudio, onCambia }) => {
    const etichetta = studio.disegno === 'crossover' ? 'Sequenza' : 'Braccio', [apri, setApri] = useState(false), nome = studio.gruppi.find((g) => g.id === sogg.gruppo)?.nome, caso = disegnoDi(studio).caso && studio.gruppi.length > 1;
    const metti = async (v) => {
        if (!caso) return onCambia((x) => ({ ...x, gruppo: v }));
        const n = studio.gruppi.find((g) => g.id === v)?.nome;
        if (!(await ask(v ? `Assegnare ${sogg.codice} a «${n}» manualmente? È un’assegnazione non randomizzata e resta nell’audit trail.` : `Annullare l’assegnazione di ${sogg.codice}?`, v ? 'Assegna manualmente' : 'Togli'))) return undefined;
        return onStudio((s) => annota(modificaSoggetto(s, sogg.id, (x) => ({ ...x, gruppo: v })), `${sogg.codice}, ${v ? `assegnazione manuale a ${n}` : 'assegnazione annullata manualmente'}`));
    };
    if (aMano(studio, sogg)) return <Campo testo={etichetta} lato={caso && !nome ? 'da randomizzare' : null}><Scegli nome="Braccio" vuota="Da assegnare" value={sogg.gruppo} onChange={metti} opzioni={studio.gruppi.map((g) => [g.id, g.nome])} /></Campo>;
    return (
        <Campo testo={etichetta} lato={sogg.rnd ? `randomizzato il ${sogg.rnd.data.split('-').reverse().join('/')}` : null}>
            <div className="un-riga is-braccio"><span>{studio.coperto ? sogg.vero || (sogg.assegnato ? 'Assegnato, in cieco' : 'Da randomizzare') : nome || 'Da randomizzare'}</span>{studio.coperto && sogg.assegnato && !sogg.vero && <Tondo icon="ph-lock-open" nome="Apertura del cieco in emergenza" onClick={() => setApri(true)} />}</div>
            {apri && <Motivo titolo={`Apertura del cieco, ${sogg.codice}`} testo="Mostra il trattamento assegnato a questo partecipante (emergency unblinding). Gli altri restano in cieco, e i confronti tra bracci si riaprono solo con l’apertura del cieco dello studio. È irreversibile e resta nell’audit trail." conferma="Apri il cieco" proposte={['Evento avverso serio', 'Richiesta del medico']} onFatto={(m) => onStudio((s) => annota(modificaSoggetto(s, sogg.id, (x) => ({ ...x, svelato: todayIso() })), `Apertura del cieco in emergenza, ${sogg.codice}: ${m}`))} onClose={() => setApri(false)} />}
        </Campo>
    );
};

// Chi è, può entrare, ha firmato: tutto qui. Il resto (uscita, codice, andamento) è in «Altro»
const Arruolamento = ({ studio, sogg, onStudio, onCambia }) => {
    const metti = (k) => (v) => onCambia((s) => ({ ...s, [k]: v })), inc = righe(studio.criteri?.inclusione), esc = righe(studio.criteri?.esclusione);
    const entra = async (v) => (v === 'si' || (await ask(`Escludere ${sogg.codice}? Non entra nelle analisi.`, 'Escludi'))) && onStudio((s) => escludi(s, sogg.id, v === 'no' ? 'Non soddisfa i criteri' : ''));
    return (
        <div className="un-colonna">
            <div className="un-voci"><Campo testo="Sesso"><Segmenti nome="Sesso" value={sogg.sesso} opzioni={[['F', 'F'], ['M', 'M']]} onChange={metti('sesso')} /></Campo><Campo testo="Età"><Casella nome="Età" unit="anni" value={sogg.eta} onChange={metti('eta')} dubbio={sogg.eta && !(toNum(sogg.eta) > 0 && toNum(sogg.eta) < 110) ? 'Fuori dal range di plausibilità.' : ''} /></Campo></div>
            {inc.length + esc.length > 0 && <Campo testo="Eleggibilità" info="eleggibilita"><ul className="un-criteri">{inc.map((x) => <li key={x}><i className="ph ph-check" aria-label="Serve" />{x}</li>)}{esc.map((x) => <li key={x}><i className="ph ph-prohibit" aria-label="Non deve esserci" />{x}</li>)}</ul>{sogg.rnd ? <p className="un-muto">Randomizzato: resta tra gli assegnati. Se non soddisfa i criteri, si registra come drop-out.</p> : <Segmenti fisso nome="Rispetta i criteri" value={sogg.escluso ? 'no' : 'si'} opzioni={[['si', 'Eleggibile'], ['no', 'Non eleggibile']]} onChange={entra} />}</Campo>}
            {sogg.escluso && !sogg.rnd ? <Campo testo="Motivo"><Scegli nome="Motivo dell’esclusione" vuota={null} value={sogg.escluso} onChange={metti('escluso')} opzioni={[...new Set(['Non soddisfa i criteri', ...esc, 'Rifiuto del consenso', 'Altro', sogg.escluso])]} /></Campo> : (
                <>
                    {studio.consenso === 'firmato' && <Campo testo="Consenso informato">{sogg.consenso ? <input type="date" aria-label="Consenso firmato il" className="un-testo" value={sogg.consenso} onChange={(e) => (e.target.value || !sogg.rnd) && metti('consenso')(e.target.value)} /> : <Pillola icon="ph-signature" onClick={() => metti('consenso')(todayIso())}>Firmato oggi</Pillola>}</Campo>}
                    {conCluster(studio) && <Campo testo="Cluster" info="cluster">{sogg.rnd ? <div className="un-riga is-braccio"><span>{nomeCluster(sogg)}</span></div> : <Suggerito nome="Cluster" titolo="Già inseriti" placeholder="Scuola, reparto, ambulatorio" voci={[...new Set(studio.soggetti.filter((s) => s.id !== sogg.id).map(nomeCluster).filter(Boolean))].sort()} value={sogg.cluster} onChange={metti('cluster')} />}</Campo>}
                    {studio.gruppi.length > 0 && <Braccio studio={studio} sogg={sogg} onStudio={onStudio} onCambia={onCambia} />}
                </>
            )}
        </div>
    );
};

const grande = (a) => a.id === 'diario' || eQuestionario(a.m);
// al massimo due ambiti per schermata, se ci stanno, i piccoli affiancati e prima dei larghi: così una visita si compila senza scorrere e senza troppi passaggi
const inPagine = (studio, sogg, ambiti) => [...ambiti].sort((a, b) => grande(a) - grande(b)).reduce((l, a) => {
    // altezza a schermo, circa: i riquadri piccoli stanno in due per riga
    const campi = campiModulo(studio, a.m, sogg.sesso);
    const peso = a.id === 'diario' ? 380 : eQuestionario(a.m) ? 120 + Math.ceil(campi.length / 4) * 62 : (140 + Math.ceil(campi.length / 3) * 66) / 2, u = l[l.length - 1];
    if (u && u.voci.length < 2 && u.peso + peso <= 620) { u.voci.push(a); u.peso += peso; } else l.push({ voci: [a], peso });
    return l;
}, []);

const Codice = ({ studio, sogg, onCambia, onClose }) => {
    const [c, setC] = useState(sogg.codice), nuovo = normCodice(c), valido = nuovo === sogg.codice || codiceValido(nuovo), doppio = studio.soggetti.some((s) => s.id !== sogg.id && s.codice === nuovo), salva = () => { onCambia((s) => ({ ...s, codice: nuovo }), true); onClose(); };
    return <Foglio titolo="Cambia codice" onClose={onClose} piede={<Tasto icon="ph-check" disabled={!nuovo || doppio || !valido} onClick={salva}>Salva</Tasto>}><Campo testo="Codice"><input autoFocus className="un-testo" value={c} onChange={(e) => setC(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && nuovo && !doppio && valido && salva()} />{doppio && <small>Codice già in uso.</small>}{nuovo && !valido && <small>Formato non valido: {FORMATO_CODICE}. Mai nome o iniziali.</small>}</Campo></Foglio>;
};

// Una persona: in alto le visite, sotto una schermata per volta, e «Avanti»
export const Partecipante = ({ guscio, studio, sogg: salvato, db, onStudio, onUpdateDb, onElimina, onBack }) => {
    const { sogg, cambia: onCambia, dialogo } = useCorrezioni({ studio, sogg: salvato, onStudio, chiave: salvato.id });
    const [dove, setDove] = useState(() => { const a = pienoArruolamento(studio, sogg); return a.fatti < a.totali || (sogg.escluso && !sogg.rnd) ? '' : (studio.tempi.find((t) => { const p = pienoVisita(studio, sogg, t.id); return p.fatti < p.totali; }) || studio.tempi[0]).id; });
    const [pagina, setPagina] = useState(0), [foglio, setFoglio] = useState('');
    const tempo = studio.tempi.find((t) => t.id === dove);
    const der = useMemo(() => (tempo ? derivati(studio, sogg, tempo.id) : {}), [studio, sogg, tempo]);
    if (dove === 'dieta' || dove === 'allenamento') return <Piano tipo={dove} studio={studio} sogg={sogg} db={db} onUpdateDb={onUpdateDb} onBack={() => setDove('')} />;

    const ambiti = tempo ? ambitiVisita(studio, sogg, tempo.id) : [], pagine = inPagine(studio, sogg, ambiti), n = Math.min(pagina, Math.max(0, pagine.length - 1)), qui = pagine[n]?.voci || [];
    const fuori = !!sogg.escluso && !sogg.rnd, via = uscito(sogg), strani = fuori || via ? [] : dubbi(studio, sogg), paziente = sogg.paziente && (db.pazienti || []).find((p) => p.id === sogg.paziente), out = [studio.primario, ...(studio.secondari || [])].filter(Boolean).slice(0, 4);
    const onDiario = (t, g, fn) => onCambia((s) => ({ ...s, diari: { ...s.diari, [t]: { ...s.diari?.[t], [g]: fn(s.diari?.[t]?.[g] || []) } } }));
    const vai = (id) => { setDove(id); setPagina(0); }, ultima = n >= pagine.length - 1;
    // la visita dopo è tra settimane: finita questa si torna all'elenco
    const avanti = () => (!tempo ? (fuori ? onBack() : vai(studio.tempi[0].id)) : ultima ? onBack() : setPagina(n + 1));
    const piani = (studio.piani || []).map((p) => (p === 'dieta' ? ['dieta', 'Dieta', 'ph-bowl-food', sogg.cartella?.visite?.length] : ['allenamento', 'Allenamento', 'ph-barbell', sogg.cartella?.allenamento?.schede?.length]));
    const voci = [['', 'Arruolamento', 'ph-identification-card', pienoArruolamento(studio, sogg)], ...(fuori ? [] : [...studio.tempi.map((t, k) => [t.id, `${t.nome}${!studio.coperto && cellaDi(studio, sogg, k) ? ` (${cellaDi(studio, sogg, k).trattamento})` : ''}`, `T${k}`, pienoVisita(studio, sogg, t.id)]), ...piani.map(([id, nome, icon, c]) => [id, nome, icon, { fatti: c ? 1 : 0, totali: 1 }])])];
    const elimina = async () => (await ask(`Eliminare ${sogg.codice} e tutti i suoi dati?`)) && onElimina();
    const valore = (t, k, v) => onCambia((s) => { const x = scriviValore(studio, s, t, k, v); return x.date?.[t] || !v ? x : { ...x, date: { ...x.date, [t]: todayIso() } }; }); // la data della visita si scrive da sola
    return (
        <Guscio {...guscio}>
            <header className="un-testa">
                <Tondo icon="ph-arrow-left" nome="Raccolta" onClick={onBack} />
                <h1>{sogg.codice}</h1>
                <nav className="un-tappe" aria-label="Visite">{voci.map(([id, nome, icon, p]) => <button key={id} type="button" aria-current={dove === id ? 'step' : undefined} onClick={() => vai(id)}><Anello size={32} parte={p.totali ? p.fatti / p.totali : 0} icon={icon}>{/^T\d/.test(icon) && <b>{icon}</b>}</Anello><span>{nome}</span></button>)}</nav>
            </header>
            <div className="un-pag">
                {via && <p className="un-avviso">Drop-out: {sogg.motivo || sogg.escluso || 'altro'}.{sogg.senzaDati && ' Dati esclusi dalle analisi.'}</p>}
                <div className="un-riga">{tempo && pagine.length > 1 && <Passi nome="Schermate della visita" ora={String(n)} onVoce={(id) => setPagina(Number(id))} voci={pagine.map((p, k) => ({ id: String(k), nome: p.voci.map((a) => a.label).join(', '), fatto: p.voci.every((a) => { const x = pienoModulo(studio, sogg, a.id, tempo.id); return x.totali > 0 && x.fatti === x.totali; }) }))} />}<Azioni voci={[
                    tempo && ['ph-calendar-blank', sogg.date?.[tempo.id] ? `Visita del ${giorno(sogg.date[tempo.id])}` : 'Data della visita', () => setFoglio('data')], tempo && paziente && ['ph-download-simple', 'Importa da una visita in archivio', () => setFoglio('prendi')],
                    out.length > 0 && studio.tempi.length > 1 && ['ph-chart-line', 'Andamento', () => setFoglio('andamento')], ['ph-tag', 'Cambia codice', () => setFoglio('codice')],
                    !fuori && (via ? ['ph-sign-in', 'Annulla il drop-out', () => onStudio((s) => annullaUscita(s, sogg.id))] : ['ph-sign-out', 'Registra il drop-out', () => setFoglio('esce')]), !sogg.rnd && ['ph-trash', 'Elimina', elimina, true],
                ]} /></div>
                {!tempo ? <Arruolamento studio={studio} sogg={sogg} onStudio={onStudio} onCambia={onCambia} /> : <div className="un-moduli">{qui.map((a) => <Box key={`${tempo.id}${a.id}`} titolo={a.label} className={grande(a) || qui.length === 1 ? 'is-largo' : ''}><Ambito studio={studio} sogg={sogg} tempo={tempo.id} id={a.id} db={db} der={der} onDiario={onDiario} onValore={valore} /></Box>)}{!qui.length && <div className="un-attesa is-largo"><p>Nessuna variabile prevista in questa visita.</p></div>}</div>}
                <footer className="un-piede">{tempo && strani.length > 0 ? <p className="un-male" title={strani.join('\n')}>{strani[0]}</p> : <span />}<Tasto icon={tempo && ultima ? 'ph-check' : 'ph-arrow-right'} onClick={avanti}>{tempo && ultima || fuori ? 'Fatto' : 'Avanti'}</Tasto></footer>
            </div>
            {foglio === 'data' && tempo && <Foglio titolo={tempo.nome} onClose={() => setFoglio('')} piede={<Tasto icon="ph-check" onClick={() => setFoglio('')}>Fatto</Tasto>}><Campo testo="Data della visita"><input type="date" className="un-testo" aria-label="Data della visita" value={sogg.date?.[tempo.id] || ''} onChange={(e) => onCambia((s) => ({ ...s, date: { ...s.date, [tempo.id]: e.target.value } }))} /></Campo></Foglio>}
            {dialogo}
            {foglio === 'andamento' && <Foglio titolo={`Andamento di ${sogg.codice}`} onClose={() => setFoglio('')}><div className="un-col">{out.map((k) => <Linea key={k} studio={studio} sogg={sogg} chiave={k} />)}</div></Foglio>}
            {foglio === 'codice' && <Codice studio={studio} sogg={sogg} onCambia={onCambia} onClose={() => setFoglio('')} />}
            {foglio === 'esce' && <Motivo titolo={`Drop-out di ${sogg.codice}`} testo="Il partecipante resta tra gli arruolati, con il motivo dell’uscita. Il drop-out si può annullare." conferma="Registra il drop-out" proposte={MOTIVI} scelta={[/consenso/i, 'Dati già raccolti, come previsto dal protocollo', [['si', 'Restano nelle analisi'], ['no', 'Esclusi dalle analisi']]]} onFatto={(m, dati) => onStudio((s) => registraUscita(s, sogg.id, m, dati === 'no'))} onClose={() => setFoglio('')} />}
            {foglio === 'prendi' && tempo && <Foglio titolo="Importa da una visita" onClose={() => setFoglio('')}><p className="un-muto">Compila solo i campi mancanti.</p><div className="un-scelti mt-3">{visiteUtili(studio, paziente, tempo.id).map((v) => <button key={v.id} type="button" onClick={() => { onCambia((s) => prendiVisita(studio, s, tempo.id, v)); setFoglio(''); }}><i className="ph ph-arrow-down" aria-hidden="true" /><span><b>{giorno(v.data)}</b><small>{Object.keys(v.valori).length} misure</small></span></button>)}</div>{!visiteUtili(studio, paziente, tempo.id).length && <p className="un-muto">Nessuna visita con le misure dello studio.</p>}</Foglio>}
        </Guscio>
    );
};
