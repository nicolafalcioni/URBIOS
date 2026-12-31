import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { UrbiosLogo } from '../../brand/UrbiosLogo';
import { pdfDeiFogli } from '../../components/reports/printCenter/logic/fogliPdf';
import { downloadBlob } from '../../storage/fileIO';
import { GIORNI } from '../logic/catalogo';
import { impagina, introDi, moduliCarta, parti, senzaNumero, titoloFoglio } from '../logic/carta';
import { inVisita, moduloDi } from '../logic/studio';
import { Box, Campo, Pagina, Pagine, Scegli, Segmenti, Tasto, Tondo } from './pezzi';
import { stampa } from './stampa';

// Tutto lo stile del foglio sta qui: serve uguale a schermo, nel PDF e nella finestra di stampa, dove non c'è altro CSS.
const css = `
.ucf{box-sizing:border-box;position:relative;width:794px;height:1123px;padding:46px 56px 62px;background:#fff;color:#111;font:400 13.5px/1.4 Arial,Helvetica,sans-serif;letter-spacing:0;overflow:hidden}
.ucf *{box-sizing:border-box;margin:0;padding:0;font-family:inherit;letter-spacing:0}
.ucf header{display:flex;align-items:flex-end;justify-content:space-between;gap:24px;padding-bottom:16px;border-bottom:1.3px solid #111}
.ucf-m{display:flex;align-items:center;gap:10px}.ucf-m svg{display:block;flex:none}.ucf-m b,html body .ucf-m b{font-size:13px;font-weight:500;letter-spacing:.42em}
.ucf-chi{display:flex;gap:12px;align-items:flex-end}.ucf-chi>span{display:grid;gap:4px;font-size:11px}.ucf-chi b,html body .ucf-chi b{display:flex;align-items:center;justify-content:center;min-width:92px;height:30px;padding:0 10px;border:1px solid #111;border-radius:3px;font-size:14px;font-weight:400;white-space:nowrap}
.ucf-chi b.g,html body .ucf-chi b.g,html body .ucf-g{color:#8a8a8a}.ucf-g{display:inline-flex;gap:0;font-weight:400}.ucf-g u{display:inline-block;width:24px;text-decoration:none}.ucf-g u:last-child{width:40px}
.ucf h1,html body .ucf h1{padding-top:22px;font-size:20px;font-weight:700;line-height:1.25;letter-spacing:-.01em}
.ucf-intro{padding:8px 0 10px;line-height:1.45}
.ucf h2,html body .ucf h2{padding:16px 0 5px;border-bottom:1px solid #111;font-size:13.5px;font-weight:700;line-height:1.3}
.ucf-d{display:grid;grid-template-columns:24px minmax(0,1fr) auto;gap:0 6px;align-items:center;min-height:42px;padding:9px 0;border-bottom:1px solid #cfcfcf}.ucf-d>b,html body .ucf-d>b{align-self:start;padding-top:2px;font-weight:700}.ucf-d>span:nth-child(2){align-self:start;padding:2px 18px 0 0}
.ucf-r{display:flex;flex-wrap:wrap;gap:8px 20px}.ucf-r.f{display:grid;grid-auto-flow:column;grid-auto-columns:104px;gap:0}.ucf-r.s{grid-column:2/-1;padding-top:9px}.ucf-r.c{display:grid;gap:8px 12px}
.ucf-o{display:inline-flex;align-items:center;gap:8px;font-size:13px;line-height:1.2}.ucf-o i{flex:none;display:grid;place-items:center;width:21px;height:21px;border:1px solid #111;border-radius:50%;font-style:normal;font-size:11px}
.ucf-n{display:inline-flex;align-items:flex-end;gap:6px;font-size:12px}.ucf-n i{display:block;width:84px;height:24px;border-bottom:1px solid #111}.ucf-n i.p{width:46px;border:1px solid #111;border-radius:3px}.ucf-n em{width:48px;font-style:normal;white-space:nowrap}
.ucf-c{display:grid;grid-template-columns:1fr 1fr;gap:0 34px}.ucf-c>div{display:flex;align-items:flex-end;justify-content:space-between;gap:10px;min-height:36px;padding-top:8px;font-size:13px}.ucf-c>.l{grid-column:1/-1;display:grid;grid-template-columns:150px 1fr;align-items:center;justify-content:start}
.ucf-f{display:grid;grid-template-columns:1fr 1fr;gap:34px;padding-top:40px;font-size:13px}.ucf-f span{display:flex;align-items:flex-end;gap:10px;white-space:nowrap}.ucf-f i{flex:1;height:22px;border-bottom:1px solid #111}
.ucf-t h2,html body .ucf-t h2{display:flex;justify-content:space-between;padding:14px 0 8px;border:0;font-size:15px}
.ucf-t h2 .d{display:flex;align-items:flex-end;gap:10px;font-size:13px;font-weight:400}.ucf-t .ucf-g{height:22px;align-items:flex-end;border-bottom:1px solid #111}.ucf-t .ucf-g u{width:30px}.ucf-t .ucf-g u:last-child{width:50px}
.ucf table{width:100%;border-collapse:collapse}.ucf th{height:28px;padding:0 8px;border:1px solid #111;font-size:12px;font-weight:700;text-align:left}.ucf td{height:36px;border:1px solid #999}
.ucf footer{position:absolute;left:56px;right:56px;bottom:26px;display:flex;justify-content:space-between;gap:30px;padding-top:9px;border-top:1px solid #cfcfcf;font-size:10.5px;color:#444}.ucf footer span:first-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ucf footer span:last-child{flex:none}`;
const CSS_STAMPA = `${css}.ucf{height:296.8mm;width:210mm;break-after:page}.ucf:last-child{break-after:auto}`;
const ALTO = 1123 - 46 - 62;

const Giorno = () => <span className="ucf-g"><u />/<u />/<u /></span>;
// poche risposte corte stanno sulla riga della domanda, incolonnate; le altre sotto. I numeri sono quelli da battere in Inserisci.jsx
const corte = (c) => c.type !== 'cat' || ((c.options || []).length <= 3 && c.options.every((o) => o.length <= 13));
const PAROLE = { 'min/die': 'minuti', h: 'ore' };
const Risposta = ({ c, sotto, libere, chiaro }) => {
    if (c.type === 'cat') { const o = senzaNumero(c.options || []), pari = sotto && !libere && o.length <= 5; return <span className={`ucf-r ${libere ? '' : sotto ? (pari ? 's c' : 's') : 'f'}`} style={pari ? { gridTemplateColumns: `repeat(${o.length}, minmax(0, 1fr))` } : undefined}>{o.map((x, i) => <span key={x} className="ucf-o"><i>{i + 1}</i><span>{x}</span></span>)}</span>; }
    const unita = c.type === 'data' ? 'gg/mm/aaaa' : (chiaro && PAROLE[c.unit]) || c.unit || (Number.isFinite(c.min) && Number.isFinite(c.max) ? `${c.min}-${c.max}` : '');
    return <span className="ucf-n">{c.prove > 1 ? Array.from({ length: c.prove }, (_, i) => <i key={i} className="p" />) : <i />}<em>{unita}</em></span>;
};
// numero e unità non si separano andando a capo
const unite = (t) => t.replace(/(\d) (?=(g|mL|porzione|minuti|giorni)\b)/g, '$1\u00a0').replace(/ = /g, '\u00a0=\u00a0');
const GIORNO = { feriale1: 'Primo giorno feriale', feriale2: 'Secondo giorno feriale', festivo: 'Giorno festivo' };
// i pezzi che non si spezzano tra due pagine
const pezziDi = (studio, id, tempo, sesso) => {
    if (id === 'diario') return GIORNI.map(([g, nome]) => <div key={g} className="ucf-pezzo ucf-t"><h2><span>{GIORNO[g] || nome}</span><span className="d">Data<Giorno /></span></h2><table><thead><tr><th style={{ width: 96 }}>Ora o pasto</th><th>Alimento o bevanda, modalità di preparazione</th><th style={{ width: 130 }}>Quantità</th></tr></thead><tbody>{Array.from({ length: 20 }, (_, i) => <tr key={i}><td /><td /><td /></tr>)}</tbody></table></div>);
    if (id !== 'visita') return parti(studio, id, tempo, sesso).flatMap((p) => p.campi.map((c, i) => <div key={c.key} className="ucf-pezzo ucf-d"><b>{i + 1}</b><span>{unite(c.domanda || c.label.replace(/^\d+\. /, ''))}</span><Risposta c={c} chiaro sotto={!corte(c)} /></div>));
    return [...parti(studio, id, tempo, sesso).flatMap((p) => {
        const righe = [];
        p.campi.forEach((c) => { const largo = c.type === 'cat', u = righe[righe.length - 1]; if (!largo && u && !u.largo && u.campi.length < 2) u.campi.push(c); else righe.push({ largo, campi: [c] }); });
        return righe.map((r, i) => <div key={p.titolo + i} className="ucf-pezzo">{i === 0 && <h2>{p.titolo}</h2>}<div className="ucf-c">{r.campi.map((c) => <div key={c.key} className={r.largo ? 'l' : ''}><span>{c.label}</span><Risposta c={c} libere={c.type === 'cat' && (c.options.length > 4 || c.options.some((o) => o.length > 11))} /></div>)}</div></div>);
    }), <div key="firma" className="ucf-pezzo ucf-f"><span>Compilato da<i /></span><span>Firma<i /></span></div>];
};
const Testa = ({ studio, id, nome, tempo, codice, intro }) => (
    <>
        <header><span className="ucf-m"><UrbiosLogo size={38} /><b>URBIOS</b></span><div className="ucf-chi"><span>Codice<b>{codice}</b></span>{studio.tempi.length > 1 && tempo && <span>Visita<b>{tempo.nome}</b></span>}{id !== 'diario' && <span>Data<b className="g"><Giorno /></b></span>}</div></header>
        <h1>{titoloFoglio(id, nome)}</h1>
        {id === 'visita' ? <p style={{ height: 4 }} /> : <p className="ucf-intro">{intro ? `${intro} ` : ''}Non scriva il Suo nome: il foglio è identificato dal codice.</p>}
    </>
);

export const Carta = ({ studio, arg, onVai }) => {
    const voci = moduliCarta(studio), [scelta, setId] = useState(arg || ''), voce = voci.find(([x]) => x === scelta) || voci[0], [id, nome] = voce || ['', ''];
    const [tempoId, setTempo] = useState(studio.tempi[0].id), tempo = studio.tempi.find((t) => t.id === tempoId) || studio.tempi[0];
    const [chi, setChi] = useState('vuota'), [pagina, setPagina] = useState(0), [lavoro, setLavoro] = useState(''), [altezze, setAltezze] = useState({});
    const misura = useRef(null), tutti = useRef(null), vista = useRef(null), [scala, setScala] = useState(0.5);
    const previsto = id === 'visita' || !id || inVisita(studio, moduloDi(studio, id), tempo.id);
    const vivi = previsto ? studio.soggetti.filter((s) => !s.escluso && !s.ritirato) : [];
    const copie = chi === 'codici' && vivi.length ? vivi.map((s) => ({ codice: s.codice, sesso: s.sesso })) : [{ codice: '', sesso: '' }], sessi = [...new Set(copie.map((c) => c.sesso))];
    const pezzi = useMemo(() => Object.fromEntries(sessi.map((x) => [x, id ? pezziDi(studio, id, tempo.id, x || undefined) : []])), [studio, id, tempo.id, sessi.join()]); // eslint-disable-line react-hooks/exhaustive-deps
    // le altezze vere, misurate: così le domande lunghe non finiscono fuori dal foglio
    useLayoutEffect(() => {
        const leggi = () => misura.current && setAltezze(Object.fromEntries([...misura.current.children].map((f) => [f.dataset.sesso, { testa: f.querySelector('.ucf-testa').offsetHeight, pezzi: [...f.querySelectorAll('.ucf-pezzo')].map((x) => x.offsetHeight) }])));
        leggi();
        let vivo = true;
        document.fonts?.ready.then(() => vivo && leggi());
        return () => { vivo = false; };
    }, [pezzi, nome, studio.titolo]);
    useLayoutEffect(() => {
        const leggi = () => vista.current && setScala(Math.max(0.35, Math.min(1, vista.current.clientHeight / 1123, vista.current.clientWidth / 794)));
        leggi();
        const ro = new ResizeObserver(leggi);
        if (vista.current) ro.observe(vista.current);
        return () => ro.disconnect();
    }, [!id]);
    const intro = introDi(studio, id);
    const fogli = copie.flatMap((c) => { const a = altezze[c.sesso], p = pezzi[c.sesso]; if (!a || a.pezzi.length !== p.length) return []; const pp = impagina(a.pezzi, ALTO - a.testa); return pp.map((q, i) => ({ key: `${c.codice}-${i}`, c, q: q.map((k) => p[k]), i, di: pp.length })); });
    const Foglio = (f) => <article key={f.key} className="pc-sheet ucf"><Testa studio={studio} id={id} nome={nome} tempo={tempo} codice={f.c.codice} intro={intro} />{f.q}<footer><span>{studio.titolo.replace(/ \(esempio, dati simulati\)$/, '')}</span><span>Pagina {f.i + 1} di {f.di}</span></footer></article>;
    const file = `${nome}${studio.tempi.length > 1 ? `, ${tempo.nome}` : ''}`.replace(/[\\/:*?"<>|]+/g, ' ');
    useEffect(() => {
        if (!lavoro || !tutti.current) return undefined;
        let vivo = true;
        (async () => {
            try {
                if (lavoro === 'stampa') stampa(tutti.current.querySelector('.pc-pages').innerHTML, file, CSS_STAMPA);
                else { const b = await pdfDeiFogli(tutti.current, { titolo: file, fermato: () => !vivo }); if (b) downloadBlob(b, `${file}.pdf`); }
            } catch { alert('Il file non è riuscito. Prova con Stampa.'); }
            if (vivo) setLavoro('');
        })();
        return () => { vivo = false; };
    }, [lavoro]); // eslint-disable-line react-hooks/exhaustive-deps
    if (!id) return <Pagina titolo="Case report form (CRF)" onIndietro={() => onVai('raccolta')}><div className="un-attesa is-pagina"><p>Definisci prima le variabili da rilevare.</p><Tasto onClick={() => onVai('protocollo', 'misure')}>Vai alle misure</Tasto></div></Pagina>;
    const qui = Math.min(pagina, Math.max(0, fogli.length - 1));
    return (
        <Pagina titolo="Case report form (CRF)" onIndietro={() => onVai('raccolta')} comandi={<>{lavoro === 'pdf' && <span className="un-muto">Preparo {fogli.length} fogli…</span>}<Tondo icon="ph-printer" nome="Stampa" disabled={!!lavoro || !fogli.length} onClick={() => setLavoro('stampa')} /><Tasto icon="ph-download-simple" disabled={!!lavoro || !fogli.length} onClick={() => setLavoro('pdf')}>Scarica PDF</Tasto></>}>
        <div className="un-due is-carta">
            <style>{css}</style>
            <Box>
                <Campo testo="Foglio"><Scegli nome="Foglio" vuota={null} value={id} opzioni={voci.map(([x, l]) => [x, l])} onChange={(x) => { setId(x); setPagina(0); }} /></Campo>
                {studio.tempi.length > 1 && <Campo testo="Visita"><Scegli nome="Visita" vuota={null} value={tempo.id} opzioni={studio.tempi.map((t, i) => [t.id, `T${i}, ${t.nome}`])} onChange={(v) => { setTempo(v); setPagina(0); }} /></Campo>}
                <Campo testo="Codice"><Segmenti fisso nome="Codice" value={chi} opzioni={[['vuota', 'Da scrivere'], ['codici', `Già scritto (${vivi.length})`]]} onChange={(v) => { setChi(v); setPagina(0); }} /></Campo>
                {!previsto && <p className="un-male">In questa visita non è previsto: lo cambi in Protocollo, Misure.</p>}
            </Box>
            <div className="un-anteprima">
                <div ref={vista}>{fogli[qui] && <div style={{ width: 794 * scala, height: 1123 * scala }}><div style={{ transform: `scale(${scala})`, transformOrigin: '0 0', width: 794 }}>{Foglio(fogli[qui])}</div></div>}</div>
                <Pagine pagina={qui} pagine={fogli.length} onPagina={setPagina} />
            </div>
            {createPortal(
                <div className="un-fuori" aria-hidden="true">
                    <div ref={misura}>{sessi.map((x) => <article key={x} data-sesso={x} className="ucf" style={{ height: 'auto', overflow: 'visible' }}><div className="ucf-testa"><Testa studio={studio} id={id} nome={nome} tempo={tempo} codice="S00" intro={intro} /></div>{pezzi[x]}</article>)}</div>
                    {lavoro && <div ref={tutti}><div className="pc-pages">{fogli.map(Foglio)}</div></div>}
                </div>,
                document.body,
            )}
        </div>
        </Pagina>
    );
};
