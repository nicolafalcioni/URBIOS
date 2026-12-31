import { createZip } from './zip.js';

// Esporta in Excel (.xlsx) senza librerie: un file zip con i fogli in XML. Testi in "inline string", numeri veri.
// Lettura: readXlsx(file) -> righe (celle: testo o numero). Il Laboratorio (archivio git a parte) ne ha una copia sua.
// sheets: [{ name, columns:[{key,label,width?}], rows:[{key:valore}] }]

const xml = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
const col = (i) => {
    let s = '';
    for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
    return s;
};

const sheetXml = ({ columns, rows }) => {
    const cell = (v, r, c, style) => {
        const ref = `${col(c)}${r + 1}`;
        if (typeof v === 'number' && Number.isFinite(v)) return `<c r="${ref}"${style ? ` s="${style}"` : ''}><v>${v}</v></c>`;
        if (v === null || v === undefined || v === '') return '';
        return `<c r="${ref}" t="inlineStr"${style ? ` s="${style}"` : ''}><is><t xml:space="preserve">${xml(v)}</t></is></c>`;
    };
    const head = `<row r="1">${columns.map((c, i) => cell(c.label, 0, i, 1)).join('')}</row>`;
    const body = rows.map((row, r) => `<row r="${r + 2}">${columns.map((c, i) => cell(row[c.key], r + 1, i)).join('')}</row>`).join('');
    const cols = `<cols>${columns.map((c, i) => `<col min="${i + 1}" max="${i + 1}" width="${c.width || 18}" customWidth="1"/>`).join('')}</cols>`;
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>${cols}<sheetData>${head}${body}</sheetData></worksheet>`;
};

export const buildXlsx = (sheets) => {
    const list = sheets.map((s, i) => ({ ...s, name: xml(String(s.name).replace(/[\\/?*[\]:]/g, ' ').slice(0, 31) || `Foglio${i + 1}`) }));
    const files = [
        { path: '[Content_Types].xml', content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${list.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>` },
        { path: '_rels/.rels', content: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' },
        { path: 'xl/workbook.xml', content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${list.map((s, i) => `<sheet name="${s.name}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>` },
        { path: 'xl/_rels/workbook.xml.rels', content: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${list.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${list.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>` },
        { path: 'xl/styles.xml', content: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs></styleSheet>' },
        ...list.map((s, i) => ({ path: `xl/worksheets/sheet${i + 1}.xml`, content: sheetXml(s) })),
    ];
    return createZip(files);
};

export const downloadXlsx = (name, sheets) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([buildXlsx(sheets)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};

const inflate = async (bytes) => {
    const ds = new DecompressionStream('deflate-raw');
    const out = new Response(new Blob([bytes]).stream().pipeThrough(ds));
    return new Uint8Array(await out.arrayBuffer());
};

export const unzip = async (buf) => {
    const v = new DataView(buf);
    const u8 = new Uint8Array(buf);
    let e = u8.length - 22;
    while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e -= 1;
    if (e < 0) throw new Error('Non è un file Excel (.xlsx)');
    const n = v.getUint16(e + 10, true);
    let p = v.getUint32(e + 16, true);
    const files = {};
    const dec = new TextDecoder();
    for (let i = 0; i < n; i += 1) {
        if (v.getUint32(p, true) !== 0x02014b50) break;
        const method = v.getUint16(p + 10, true);
        const csize = v.getUint32(p + 20, true);
        const nl = v.getUint16(p + 28, true);
        const xl = v.getUint16(p + 30, true);
        const cl = v.getUint16(p + 32, true);
        const off = v.getUint32(p + 42, true);
        const name = dec.decode(u8.subarray(p + 46, p + 46 + nl));
        const start = off + 30 + v.getUint16(off + 26, true) + v.getUint16(off + 28, true);
        files[name] = { method, data: u8.subarray(start, start + csize) };
        p += 46 + nl + xl + cl;
    }
    const text = async (name) => {
        const f = files[name];
        if (!f) return null;
        return dec.decode(f.method === 0 ? f.data : await inflate(f.data));
    };
    const bin = async (name) => { const f = files[name]; return f ? (f.method === 0 ? f.data : inflate(f.data)) : null; };
    return { nomi: Object.keys(files), text, bin, has: (n2) => Boolean(files[n2]) };
};

const xmlDoc = (s) => new DOMParser().parseFromString(s, 'application/xml');
const colIndex = (ref) => {
    let n = 0;
    String(ref).replace(/[A-Z]/gi, (c) => { n = n * 26 + (c.toUpperCase().charCodeAt(0) - 64); return ''; });
    return n - 1;
};

export const readXlsx = async (file, sheetName) => {
    const z = await unzip(await file.arrayBuffer());
    const wb = xmlDoc(await z.text('xl/workbook.xml'));
    const rels = xmlDoc((await z.text('xl/_rels/workbook.xml.rels')) || '<r/>');
    const sheets = [...wb.getElementsByTagName('sheet')].map((s) => ({ name: s.getAttribute('name'), rid: s.getAttribute('r:id') }));
    const pick = sheets.find((s) => sheetName && String(s.name).toLowerCase() === sheetName.toLowerCase()) || sheets[0];
    if (!pick) throw new Error('Il file non ha fogli');
    const rel = [...rels.getElementsByTagName('Relationship')].find((r) => r.getAttribute('Id') === pick.rid);
    const target = rel ? rel.getAttribute('Target').replace(/^\//, '') : 'worksheets/sheet1.xml';
    const path = target.startsWith('xl/') ? target : `xl/${target}`;
    const shared = [];
    const ss = await z.text('xl/sharedStrings.xml');
    if (ss) [...xmlDoc(ss).getElementsByTagName('si')].forEach((si) => shared.push([...si.getElementsByTagName('t')].map((t) => t.textContent).join('')));
    const sheet = xmlDoc(await z.text(path));
    const rows = [];
    [...sheet.getElementsByTagName('row')].forEach((row) => {
        const out = [];
        [...row.getElementsByTagName('c')].forEach((c) => {
            const t = c.getAttribute('t');
            const vEl = c.getElementsByTagName('v')[0];
            let val = '';
            if (t === 'inlineStr') val = [...c.getElementsByTagName('t')].map((x) => x.textContent).join('');
            else if (vEl) val = t === 's' ? shared[Number(vEl.textContent)] ?? '' : t === 'str' || t === 'e' ? vEl.textContent : t === 'b' ? (vEl.textContent === '1' ? 'sì' : 'no') : Number(vEl.textContent);
            out[colIndex(c.getAttribute('r'))] = val;
        });
        rows.push(Array.from(out, (x) => (x === undefined ? '' : x)));
    });
    rows.sheet = pick.name;
    return rows;
};

// numero seriale di Excel -> AAAA-MM-GG
export const serialToIso = (n) => new Date(Math.round((n - 25569) * 86400000)).toISOString().slice(0, 10);
