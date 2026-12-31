import { createZip } from './zip.js';

// Scrive un documento Word (.docx) senza librerie: titoli veri, didascalie con numero di campo, figure, tabelle con i soli filetti, logo in testa e firma con numero di pagina in fondo a ogni pagina.
// testata = { logo: { bytes, w, h }, nome, destra }, piede = testo in fondo a sinistra.
// blocchi: { tipo: 'capitolo' | 'titolo', testo } · { tipo: 'testo', testo } · { tipo: 'tabella', titolo, testa, righe, rientri, nota, parole (colonne di testo, a sinistra) } · { tipo: 'elenco', voci } · { tipo: 'figura', png: { bytes, w, h }, mm, didascalia }
const xml = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
const run = (t, pr = '') => `<w:r>${pr ? `<w:rPr>${pr}</w:rPr>` : ''}<w:t xml:space="preserve">${xml(t)}</w:t></w:r>`;
const p = (dentro, stile, pr = '') => `<w:p>${stile || pr ? `<w:pPr>${stile ? `<w:pStyle w:val="${stile}"/>` : ''}${pr}</w:pPr>` : ''}${dentro}</w:p>`;
const par = (t, stile, pr) => p(run(t), stile, pr);
const segno = (che) => `<w:r><w:fldChar w:fldCharType="${che}"/></w:r>`;
const campo = (codice, valore, pr = '') => `${segno('begin')}<w:r><w:instrText xml:space="preserve"> ${codice} </w:instrText></w:r>${segno('separate')}${run(valore, pr)}${segno('end')}`;
const didascalia = (che, n, testo, sotto) => p(`${run(`${che} `, '<w:b/>')}${campo(`SEQ ${che} \\* ARABIC`, n, '<w:b/>')}${run('.', '<w:b/>')}${run(` ${testo}`)}`, sotto ? 'DidascaliaFigura' : 'Caption');
export const CORTA = 16; // fino a quante righe una tabella non si divide tra due pagine
const LARGO = 9070; // larghezza del testo, in ventesimi di punto

const cella = (t, { w, su, giu, rientro, destra, capo, unita }) => `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/><w:tcBorders>${su ? '<w:top w:val="single" w:sz="8" w:space="0" w:color="000000"/>' : ''}${giu ? '<w:bottom w:val="single" w:sz="8" w:space="0" w:color="000000"/>' : ''}</w:tcBorders></w:tcPr>${p(run(t, capo ? '<w:b/>' : ''), 'Cella', `${unita ? '<w:keepNext/>' : ''}${rientro ? '<w:ind w:left="240"/>' : ''}${destra ? '<w:jc w:val="right"/>' : ''}`)}</w:tc>`;
const tabella = ({ testa, righe, rientri = [], nota, titolo, parole }, n) => {
    // ogni colonna prende spazio secondo il suo testo più lungo
    const lunghe = testa.map((c, j) => Math.min(j ? 24 : 34, Math.max(...[testa, ...righe].map((r) => String(r[j] ?? '').length))) + 3), tot = lunghe.reduce((a, b) => a + b, 0), w = (j) => (parole ? Math.round(LARGO * (j ? 0.7 / (testa.length - 1) : 0.3)) : Math.floor((LARGO * lunghe[j]) / tot));
    return `${didascalia('Tabella', n, `${titolo}.`)}<w:tbl><w:tblPr><w:tblW w:w="${LARGO}" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="70" w:type="dxa"/><w:right w:w="70" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${testa.map((_, j) => `<w:gridCol w:w="${w(j)}"/>`).join('')}</w:tblGrid><w:tr><w:trPr><w:cantSplit/><w:tblHeader/></w:trPr>${testa.map((t, j) => cella(t, { w: w(j), su: true, giu: true, destra: j > 0 && !parole, capo: true, unita: true })).join('')}</w:tr>${righe.map((r, i) => `<w:tr><w:trPr><w:cantSplit/></w:trPr>${r.map((t, j) => cella(t, { w: w(j), giu: i === righe.length - 1, rientro: !j && rientri[i], destra: j > 0 && !parole, unita: i < righe.length - 1 && (righe.length <= CORTA || (rientri[i + 1] && !rientri[i])) })).join('')}</w:tr>`).join('')}</w:tbl>${par(nota || '', 'Nota')}`;
};
const EMU = 36000; // per millimetro
const immagine = (id, nome, legame, cx, cy, testo) => `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${id}" name="${nome}" descr="${xml(testo)}"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${id}" name="${nome}.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${legame}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;
const figura = ({ png, mm = 150, didascalia: testo }, n) => {
    const alto = (mm * png.h) / png.w, k = Math.min(1, 190 / alto), cx = Math.round(mm * k * EMU), cy = Math.round(alto * k * EMU);
    return `${p(immagine(n, `Figura ${n}`, `rIdF${n}`, cx, cy, testo), 'Figura')}${didascalia('Figura', n, testo, true)}`;
};

const stile = (id, nome, corpo, base = 'Normal') => `<w:style w:type="paragraph" w:styleId="${id}"${id === 'Normal' ? ' w:default="1"' : ''}><w:name w:val="${nome}"/>${base ? `<w:basedOn w:val="${base}"/>` : ''}<w:qFormat/>${corpo}</w:style>`;
const FONT = '<w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial" w:eastAsia="Arial"/>';
const compatto = (prima, dopo) => `<w:spacing w:before="${prima}" w:after="${dopo}" w:line="240" w:lineRule="auto"/>`;
const STILI = [
    stile('Normal', 'Normal', `<w:pPr><w:spacing w:after="160" w:line="360" w:lineRule="auto"/><w:jc w:val="both"/></w:pPr><w:rPr>${FONT}<w:sz w:val="22"/><w:lang w:val="it-IT"/></w:rPr>`, ''),
    stile('Heading1', 'heading 1', '<w:pPr><w:keepNext/><w:spacing w:after="200"/><w:jc w:val="left"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:sz w:val="28"/></w:rPr>'),
    stile('Heading2', 'heading 2', '<w:pPr><w:keepNext/><w:spacing w:before="280" w:after="100"/><w:jc w:val="left"/><w:outlineLvl w:val="1"/></w:pPr><w:rPr><w:b/><w:sz w:val="23"/></w:rPr>'),
    stile('Caption', 'caption', `<w:pPr><w:keepNext/>${compatto(240, 100)}<w:jc w:val="left"/></w:pPr><w:rPr><w:sz w:val="19"/></w:rPr>`),
    stile('Figura', 'Figura', `<w:pPr><w:keepNext/>${compatto(240, 80)}<w:jc w:val="center"/></w:pPr>`),
    stile('DidascaliaFigura', 'Didascalia figura', `<w:pPr>${compatto(0, 280)}</w:pPr><w:rPr><w:sz w:val="19"/></w:rPr>`),
    stile('Cella', 'Cella', `<w:pPr>${compatto(40, 40)}<w:jc w:val="left"/></w:pPr><w:rPr><w:sz w:val="18"/></w:rPr>`),
    stile('Riferimento', 'Riferimento', `<w:pPr><w:tabs><w:tab w:val="left" w:pos="480"/></w:tabs>${compatto(0, 100)}<w:ind w:left="480" w:hanging="480"/><w:jc w:val="left"/></w:pPr><w:rPr><w:sz w:val="20"/></w:rPr>`),
    stile('Nota', 'Nota', `<w:pPr>${compatto(80, 280)}</w:pPr><w:rPr><w:sz w:val="17"/></w:rPr>`),
].join('');
const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"', CAPO = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const TIPI = 'application/vnd.openxmlformats-officedocument.wordprocessingml', REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', PACCO = 'http://schemas.openxmlformats.org/package/2006';
const legami = (voci) => `${CAPO}<Relationships xmlns="${PACCO}/relationships">${voci.map(([id, tipo, dove]) => `<Relationship Id="${id}" Type="${tipo}" Target="${dove}"/>`).join('')}</Relationships>`;

const DESTRA = `<w:tabs><w:tab w:val="right" w:pos="${LARGO}"/></w:tabs>${compatto(0, 0)}<w:jc w:val="left"/>`, TAB = '<w:r><w:tab/></w:r>', PICCOLO = '<w:sz w:val="17"/>';
const testata = ({ logo, nome = '', destra = '' }) => `${logo ? immagine(9001, 'logo', 'rIdLogo', Math.round((8 * EMU * logo.w) / logo.h), 8 * EMU, nome) : ''}${run(`  ${nome}`, '<w:spacing w:val="70"/><w:position w:val="7"/><w:sz w:val="15"/>')}${TAB}${run(destra, `<w:position w:val="7"/>${PICCOLO}`)}`;
export const buildDocx = ({ titolo, blocchi, testata: su, piede = '' }) => {
    let t = 0;
    const figure = [], corpo = blocchi.map((b) => {
        if (b.tipo === 'capitolo') return par(b.testo, 'Heading1');
        if (b.tipo === 'titolo') return par(b.testo, 'Heading2');
        if (b.tipo === 'tabella') { t += 1; return tabella(b, t); }
        if (b.tipo === 'figura') { figure.push(b.png.bytes); return figura(b, figure.length); }
        if (b.tipo === 'elenco') return b.voci.map((v, i) => p(`${run(`${i + 1}.`)}${TAB}${run(v)}`, 'Riferimento')).join('');
        return par(b.testo);
    }).join('');
    return createZip([
        { path: '[Content_Types].xml', content: `${CAPO}<Types xmlns="${PACCO}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/>${[['document', 'document.main'], ['styles', 'styles'], ['footer1', 'footer'], ['header1', 'header']].map(([f, c]) => `<Override PartName="/word/${f}.xml" ContentType="${TIPI}.${c}+xml"/>`).join('')}<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>` },
        { path: '_rels/.rels', content: legami([['rId1', `${REL}/officeDocument`, 'word/document.xml'], ['rId2', `${PACCO}/relationships/metadata/core-properties`, 'docProps/core.xml']]) },
        { path: 'docProps/core.xml', content: `${CAPO}<cp:coreProperties xmlns:cp="${PACCO}/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${xml(titolo)}</dc:title></cp:coreProperties>` },
        { path: 'word/_rels/document.xml.rels', content: legami([['rId_stili', `${REL}/styles`, 'styles.xml'], ['rId_piede', `${REL}/footer`, 'footer1.xml'], ['rId_testa', `${REL}/header`, 'header1.xml'], ...figure.map((_, i) => [`rIdF${i + 1}`, `${REL}/image`, `media/figura${i + 1}.png`])]) },
        { path: 'word/styles.xml', content: `${CAPO}<w:styles ${NS}>${STILI}</w:styles>` },
        { path: 'word/footer1.xml', content: `${CAPO}<w:ftr ${NS}>${p(`${run(piede, PICCOLO)}${TAB}${run('Pagina ', PICCOLO)}${campo('PAGE', '1', PICCOLO)}${run(' di ', PICCOLO)}${campo('NUMPAGES', '1', PICCOLO)}`, '', DESTRA)}</w:ftr>` },
        { path: 'word/header1.xml', content: `${CAPO}<w:hdr ${NS}>${p(su ? testata(su) : '', '', DESTRA)}</w:hdr>` },
        ...(su?.logo ? [{ path: 'word/_rels/header1.xml.rels', content: legami([['rIdLogo', `${REL}/image`, 'media/logo.png']]) }, { path: 'word/media/logo.png', content: su.logo.bytes }] : []),
        ...figure.map((bytes, i) => ({ path: `word/media/figura${i + 1}.png`, content: bytes })),
        { path: 'word/document.xml', content: `${CAPO}<w:document ${NS}><w:body>${corpo}<w:sectPr><w:headerReference w:type="default" r:id="rId_testa"/><w:footerReference w:type="default" r:id="rId_piede"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1701" w:right="1418" w:bottom="1418" w:left="1418" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>` },
    ]);
};
export const TIPO_DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
