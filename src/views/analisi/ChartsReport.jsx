import React, { useMemo } from 'react';
import { Legenda, Riquadri } from '../../components/charts/BivaGrafici';
import { fontiCorpo, graficiCorpo, storiaCorpo } from '../../logic/corpoGrafici';
import { BodyCompositionCharts } from './sections/BodyCompositionCharts';
import { snapshotBody } from './sections/Body3D';
import { TabellaMisure } from './sections/TabellaMisure';
import { figuraAffidabile } from './logic/fiduciaCorpo';
import { getComposition } from './logic/composition';

// Report grafici: tre pagine fisse usate dal Centro stampa (1 corpo 3D e indici, 2 misure e forma del corpo, 3 bioimpedenza e andamento).
// Ogni pagina riempie il foglio: `.cr-cresce` prende lo spazio che avanza. Grigi neutri e fondo bianco, testi mai sotto gli 8 punti circa.
export const chartsCss = `
.cr-page { display: flex; flex-direction: column; gap: 3mm; min-height: var(--pc-body-h, 0); font-family: Inter, system-ui, sans-serif; color: #18181b; }
.cr-hd { display: flex; justify-content: space-between; align-items: flex-end; gap: 6mm; border-bottom: .4mm solid var(--accent, #18181b); padding-bottom: 2mm; }
.cr-hd h1 { font-family: 'Playfair Display', Georgia, serif; font-style: italic; font-weight: 600; font-size: 19pt; line-height: 1.1; margin: 0; }
.cr-hd p { margin: 0; font-size: 10pt; color: #52525b; } .cr-hd p b { font-weight: 600; color: #18181b; } .cr-hd > p { flex: none; text-align: right; }
.cr-imgs { display: grid; grid-template-columns: 1fr 1fr; gap: 5mm; border: 1px solid #e4e4e7; border-radius: 3mm; padding: 2.5mm 3mm; background: #fff; }
.cr-imgs figure { margin: 0; text-align: center; } .cr-imgs img { width: 100%; height: auto; display: block; }
.cr-imgs figcaption { font-size: 9.5pt; color: #3f3f46; font-weight: 600; margin-bottom: 1mm; }

.cr-nota { grid-column: 1 / -1; margin: 0; text-align: center; font-size: 8.5pt; color: #52525b; }
.cr-empty { grid-column: 1 / -1; text-align: center; color: #63636b; font-size: 10pt; padding: 30mm 4mm; }
.cr-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 3mm; }
.cr-2 > :last-child:nth-child(odd) { grid-column: 1 / -1; }
.cr-2 > div > .grid, .cr-col > div > .grid { flex: 1; }
.cr-col { display: flex; flex-direction: column; gap: 3mm; } .cr-col > :last-child { flex: 1; }
.cr-cresce { flex: 1; } .cr-cresce > .grid { flex: 1; }
.cr-rischio .cr-card { justify-content: space-between; }
/* tetto alla larghezza: se il foglio si riduce i grafici non devono allargarsi, crescerebbero in altezza e i testi diventerebbero minuscoli */
.cr-card svg, .cr-imgs img { max-width: 336px; } .cr-imgs img { margin: 0 auto; }
/* un riquadro rimasto solo sulla riga mette i suoi grafici su due colonne */
.cr-2 > :last-child:nth-child(odd) .cr-card { display: grid; grid-template-columns: 1fr 1fr; align-content: start; gap: 2mm 8mm; } .cr-2 > :last-child:nth-child(odd) .cr-card > :first-child { grid-column: 1 / -1; }
.cr-box { display: flex; flex-direction: column; border: 1px solid #e4e4e7; border-radius: 3mm; padding: 2.5mm 3mm; font-size: 9pt; background: #fff; }
.cr-box > strong { display: block; font-size: 10.5pt; }
.cr-box .lg { margin: 1mm 0 1.5mm; font-size: 8.5pt; color: #18181b; }
.cr-fonti { margin: 1.5mm 0 0; font-size: 8pt; line-height: 1.3; color: #52525b; }
/* i disegni di bivaGrafici.js e corpoGrafici.js sul foglio: riquadri larghi e scritte ingrandite anche dentro al disegno */
.cr-page .bv-g.bv-g.bv-stampa { grid-template-columns: repeat(3, 1fr); gap: 2mm; margin: 0; }
.cr-page .bv-stampa .bv-c { padding: 2mm; gap: 1mm; border-radius: 2.5mm !important; cursor: default; }
.cr-page .bv-stampa .bv-t { font-size: 12.5px; color: #3f3f46; } .cr-page .bv-stampa .bv-t b { font-size: 15px; } .cr-page .bv-stampa .bv-t small { font-size: 12px; color: #3f3f46; }
.cr-page .bv-stampa .bv-l { font-size: 12px; gap: .3mm 3mm; color: #3f3f46; } .cr-page .bv-stampa .bv-l > span > span { gap: 1.5mm; } .cr-page .bv-stampa .bv-l i { width: 8px; height: 8px; }
.cr-page .bv-stampa .bv-d { max-width: 172px; } .cr-page .bv-stampa .bv-d > svg { overflow: visible; }
.cr-page .bv-stampa svg text[style*="font-size:8px"], .cr-page .bv-stampa svg text[style*="font-size:9px"] { font-size: 11px !important; fill-opacity: .85 !important; }
.cr-page .bv-stampa svg text[style*="font-size:10px"], .cr-page .bv-stampa svg text[style*="font-size:11px"] { font-size: 11.5px !important; fill-opacity: .85 !important; }
/* forma del corpo: disegno a sinistra, valori a destra */
.cr-page .bv-g.bv-g.bv-fila { flex: 1; grid-template-columns: 1fr 1fr; grid-auto-flow: row; grid-auto-columns: auto; }
.cr-page .bv-fila .bv-c { display: grid; grid-template-columns: 56% 1fr; grid-template-rows: auto 1fr; gap: 1mm 3mm; }
.cr-page .bv-fila .bv-c:last-child:nth-child(odd) { grid-column: 1 / -1; grid-template-columns: 28% 1fr; }
.cr-page .bv-fila .bv-t { grid-column: 1 / -1; justify-content: flex-start; font-weight: 600; color: #18181b; }
.cr-page .bv-fila .bv-d { max-width: 184px; margin: auto 0; } .cr-page .bv-fila .bv-l { justify-content: start; align-content: center; }
.cr-page .bv-fila .bv-l > .is-solo > span { justify-content: flex-start; text-align: left; }
`;
const pv = (v) => {
    const n = parseFloat(String(v ?? '').replace(',', '.'));
    return Number.isFinite(n) && n !== 0 ? String(Math.round(n * 100) / 100).replace('.', ',') : null;
};

// la terza pagina esiste solo se c'è qualcosa da metterci: bioimpedenza o almeno due visite
// `togli`: blocchi già mostrati da un altro documento della stessa stampa (printCenter/logic/doppioni.js)
export const haPagina3 = (patient, visitData, date, togli = []) => (!!pv(visitData?.biva_rz) && !!pv(visitData?.biva_xc)) || (!togli.includes('trend') && new Set([...(patient?.visite || []).map((v) => String(v.data)), String(date || '')].filter(Boolean)).size > 1);

const fmtDate = (d) => {
    const x = d ? new Date(d) : new Date();
    return isNaN(x) ? '' : x.toLocaleDateString('it-IT', { dateStyle: 'long' });
};

// le immagini del corpo 3D costano: si rifanno solo se cambiano le misure
const [FOTO_W, FOTO_H] = [440, 484];
const snapCache = new Map();
const bodyImages = (model, font) => {
    if (!figuraAffidabile(model).ok) return null; // niente figura: tabella delle misure
    const key = JSON.stringify([model, font]);
    if (snapCache.has(key)) return snapCache.get(key);
    const hasCirc = ['collo', 'torace', 'vita', 'fianchi', 'braccio', 'coscia', 'polpaccio'].some((k) => model[k] > 0);
    const hasPl = Object.values(model.pl || {}).some((v) => v > 0);
    let imgs = [];
    try {
        if (hasCirc) imgs.push(['Circonferenze · vista frontale', snapshotBody(model, { showRings: true }, 0, FOTO_W, FOTO_H, font)]);
        if (hasPl) imgs.push(['Pliche · vista di tre quarti', snapshotBody(model, { showPliche: true }, -0.75, FOTO_W, FOTO_H, font)]);
        if (imgs.length === 1) imgs.push([hasCirc ? 'Vista laterale' : 'Pliche · vista frontale', snapshotBody(model, hasCirc ? { showRings: true } : { showPliche: true }, hasCirc ? -Math.PI / 2 : 0, FOTO_W, FOTO_H, font)]);
    } catch (e) {
        imgs = [];
    }
    if (snapCache.size > 12) snapCache.clear();
    snapCache.set(key, imgs);
    return imgs;
};

const TITOLI = { 1: 'Composizione corporea', 2: 'Misure e forma del corpo', 3: 'Bioimpedenza e andamento' };

export const ChartsPage = ({ page, patient, visitData, report, sesso, eta, model, date, font, togli = [] }) => {
    const imgs = useMemo(() => (page === 1 ? bodyImages(model, font) : []), [page, model, font]);
    const forma = useMemo(() => (page === 2 ? graficiCorpo(storiaCorpo(patient, visitData, report, date), patient, sesso) : []), [page, patient, visitData, report, date, sesso]);
    const conGrasso = getComposition(visitData, report, sesso, eta).fm > 0;
    const name = `${patient?.nome || ''} ${patient?.cognome || ''}`.trim();
    const common = { visitData, report, sesso, eta, patient, date, compact: true, columns: 1, togli };
    const Riquadro = (id) => <BodyCompositionCharts {...common} only={[id]} />;
    const header = (
        <div className="cr-hd">
            <h1>{page === 3 && togli.includes('trend') ? 'Bioimpedenza' : TITOLI[page]}</h1>
            <p>
                <b>{name}</b> · {fmtDate(date)}
                <br />
                {{ F: 'Donna', M: 'Uomo' }[sesso] || 'Sesso non indicato'}
                {eta ? ` · ${eta} anni` : ''}
                {model.altezza ? ` · ${String(model.altezza).replace('.', ',')} cm` : ''}
                {model.peso ? ` · ${String(model.peso).replace('.', ',')} kg` : ''}
            </p>
        </div>
    );

    if (page === 1)
        return (
            <div className="cr-page">
                {header}
                {Riquadro('stats')}
                <div className="cr-imgs">
                    {!imgs && <TabellaMisure model={model} patient={patient} date={date} sesso={sesso} style={{ gridColumn: '1 / -1' }} />}
                    {imgs?.map(([t, src]) => (
                        <figure key={t}>
                            <figcaption>{t}</figcaption>
                            <img src={src} alt={t} />
                        </figure>
                    ))}
                    {imgs?.length > 0 && <p className="cr-nota">Figura indicativa: valgono le misure scritte.</p>}
                    {imgs && !imgs.length && <p className="cr-empty">Inserisci circonferenze o pliche per vedere il modello corporeo.</p>}
                </div>
                <div className={`cr-2 ${conGrasso ? 'cr-cresce' : ''}`}>
                    {conGrasso && (
                        <div className="cr-col">
                            {Riquadro('composizione')}
                            {Riquadro('grasso')}
                        </div>
                    )}
                    <div className="cr-col cr-rischio">
                        {Riquadro('metodi')}
                        {Riquadro('rischio')}
                    </div>
                </div>
            </div>
        );

    if (page === 3)
        return (
            <div className="cr-page">
                {header}
                {Riquadro('bia')}
                {Riquadro('trend')}
            </div>
        );

    return (
        <div className="cr-page">
            {header}
            <div className="cr-2">
                {Riquadro('pliche')}
                {Riquadro('circ')}
            </div>
            <div className="cr-2">
                {Riquadro('magra')}
                {Riquadro('diametri')}
            </div>
            {forma.length > 0 && (
                <div className={`cr-box ${forma.length > 2 ? 'cr-cresce' : ''}`}>
                    <strong>Forma del corpo e percentili</strong>
                    <Legenda svg={forma.map((g) => g.svg)} />
                    <Riquadri lista={forma} className="bv-stampa bv-fila" />
                    <p className="cr-fonti">{fontiCorpo(forma)}</p>
                </div>
            )}
        </div>
    );
};
