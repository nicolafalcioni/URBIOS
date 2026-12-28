// Referto del laboratorio → valori degli esami di URBIOS. Pura: riceve le righe di testo del PDF (vedi righePdf.js), non inventa niente.
// Un valore si propone già spuntato solo se nome E unità sono riconosciuti; il resto si mostra da controllare. Conferma sempre il professionista.

const piano = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

// chiave → come lo scrivono i laboratori (dopo `piano`). Vince la corrispondenza più lunga, `non` la esclude
const NOMI = [
    ['bg_glicemia', /glicemia|glucosio/, /post|curva|carico|120|60 ?'|media stimata/],
    ['bg_insulina', /insulin(?:a|emia)/, /anti|post|curva|carico|resisten/],
    ['bg_hba1c', /(?:emoglobina|hb) (?:glicata|glicosilata|a1c)|hba1c/],
    ['bg_homair', /homa[ -]?(?:ir|index|test)?\b/, /beta|homa-?b\b/],
    ['bl_col_tot', /colesterolo(?: totale)?/, /hdl|ldl|vldl|rapporto/],
    ['bl_hdl', /colesterolo[ -]*hdl|hdl(?:[ -]*colesterolo)?/, /non[ -]?hdl|ldl|rapporto|\/ ?hdl|hdl ?\//],
    ['bl_ldl', /colesterolo[ -]*ldl|ldl(?:[ -]*colesterolo)?/, /vldl|rapporto|\/ ?hdl|ldl ?\//],
    ['bl_trig', /trigliceridi/],
    ['bl_apob', /apolipoproteina b|apo ?b\b/, /apo ?a|rapporto/],
    ['br_crea', /creatinin(?:a|emia)/, /clearance|rapporto|urin/],
    ['br_egfr', /e-?gfr|v\.?f\.?g\.?\b|(?:velocita di )?filtrato glomerulare/],
    ['br_urea', /urea|azotemia/, /azoto ureico|bun|rapporto/],
    ['br_urico', /acido urico|uricemia/],
    ['br_ast', /ast\b|got\b|aspartato[ -]?amino ?transferasi/],
    ['br_alt', /alt\b|gpt\b|alanina[ -]?amino ?transferasi/],
    ['br_gamma_gt', /gamma[ -]?gt|gamma[ -]?glutamil[ -]?(?:transferasi|transpeptidasi)|ggt\b|γ-?gt/],
    ['br_alb', /albumina/, /micro|rapporto|globulin|urin/],
    ['br_bilirubina_totale', /bilirubina(?: totale)?/, /diretta|indiretta|coniugata/],
    ['br_cloro', /cloro\b|cloruri|cloremia/],
    ['br_fosforo', /fosforo|fosforemia|fosfati/],
    ['br_magnesio', /magnesio|magnesiemia/],
    ['br_sodio', /sodio\b|sodiemia/],
    ['br_potassio', /potassio|potassiemia/],
    ['br_calcio', /calcio\b|calcemia/, /ionizzato|corretto/],
    ['br_bicarbonati', /bicarbonat[io]/],
    ['br_testosterone_tot', /testosterone(?: totale)?/, /libero|free|biodisponibile/],
    ['br_estradiolo_e2', /estradiolo/],
    ['br_progesterone', /progesterone/, /17|idrossi/],
    ['br_prolattina', /prolattina|prl\b/, /macro/],
    ['br_lh_luteinizzante', /lh\b|ormone luteinizzante/],
    ['br_fsh_follicolo', /fsh\b|ormone follicolo[ -]?stimolante/],
    ['br_omocisteina', /omocistein(?:a|emia)/],
    ['br_proteina_c_reattiva', /proteina c[ -]?reattiva|pcr\b/, /proteina c[ -]?reattiva.*genom|molecolare/],
    ['br_ves', /ves\b|v\.e\.s\.|velocita di eritrosedimentazione/],
    ['br_sideremia_ferro', /sideremia|ferro\b/, /capacita|legante|tibc|uibc/],
    ['br_ferritina', /ferritina/],
    ['br_transferrina', /transferrina/, /satur|rapporto/],
    ['br_sat_transferrina', /saturazione (?:della )?transferrina|transferrina[ ,-]*(?:saturazione|% satur)/],
    ['br_tsh', /tsh\b|tireotropina|ormone tireotropo/, /anti|recettor|trab/],
    ['br_ft3', /ft3\b|triiodotironina libera|t3 liber[ao]|free t3/],
    ['br_ft4', /ft4\b|tiroxina libera|t4 liber[ao]|free t4/],
    ['br_antitpo', /anti[ -]?tpo|anti[ -]?(?:tireo)?perossidasi|perossidasi tiroidea/],
    ['br_antitireoglobulina', /anti[ -]?tireoglobulina|anti[ -]?tg\b/],
    ['br_anti_ttg_iga', /anti[ -]?(?:ttg|transglutaminasi)(?: tissutale)?[ -]*iga/],
    ['br_anti_ttg_igg', /anti[ -]?(?:ttg|transglutaminasi)(?: tissutale)?[ -]*igg/],
    ['br_vitamina_d25oh', /(?:25[ -]?(?:oh|idrossi)[ -]*)?(?:vitamina|vit\.?) d\d?(?:[ -]*25[ -]?\(?oh\)?(?:[ -]*d\d?)?)?|25[ -]?(?:oh|idrossi)[ -]*(?:d\d?\b|colecalciferolo)/, /1[,.-]25/],
    ['br_vitamina_b12', /(?:vitamina|vit\.?) b ?12|cobalamina/],
    ['br_folat', /folat[oi]|acido folico|folatemia/, /eritrocitari/],
    ['br_inr', /\binr\b/],
    ['br_psa', /\bpsa(?: totale)?|antigene prostatico specifico/, /liber|free|rapporto/],
    ['emoglobina', /emoglobina|\bhgb\b|\bhb\b/, /glicata|glicosilata|a1c|media|contenuto|concentrazione|corpuscolare|urin|\bhb ?a2|\bfecale/],
    ['hct', /ematocrito|\bhct\b/],
    ['rbc', /globuli rossi|eritrociti|emazie|\brbc\b/, /nucleati|volume|distribuzione/],
    ['wbc', /globuli bianchi|leucociti|\bwbc\b/, /formula/],
    ['mcv', /\bmcv\b|volume (?:globulare|corpuscolare|cellulare) medio/],
    ['mch', /\bmch\b|contenuto (?:medio )?(?:di )?(?:hb|emoglobina)(?: medio| corpuscolare)?/, /mchc/],
    ['mchc', /\bmchc\b|concentrazione (?:media )?(?:di )?(?:hb|emoglobina)(?: corpuscolare)?(?: media)?/],
    ['rdw_sd', /rdw[ -]?sd/],
    ['rdw_cv', /rdw(?:[ -]?cv)?/, /rdw[ -]?sd/],
    ['piastrine', /piastrine|trombociti|\bplt\b/, /volume|distribuzione/],
    [{ '%': 'globuli_bianchi_neutrofili', abs: 'granulociti_neutrofili_assoluti' }, /neutrofili/],
    [{ '%': 'globuli_bianchi_linfociti', abs: 'granulociti_linfociti_assoluti' }, /linfociti/, /cd\d|sottopopolazion/],
    [{ '%': 'globuli_bianchi_monociti', abs: 'granulociti_monociti_assoluti' }, /monociti/],
    [{ '%': 'globuli_bianchi_eosinofili', abs: 'granulociti_eosinofili_assoluti' }, /eosinofili/],
    [{ '%': 'globuli_bianchi_basofili', abs: 'granulociti_basofili_assoluti' }, /basofili/],
];

// unità scritte in tanti modi → una sola grafia
const unita = (u) => {
    const x = piano(u).replace(/µ|μ/g, 'u').replace(/\s/g, '').replace(/³/g, '3').replace(/⁶/g, '6').replace(/⁹/g, '9').replace(/¹²/g, '12').replace(/[\^*]/g, '').replace(/ui|iu/g, 'u').replace(/mcg/g, 'ug').replace(/mcu/g, 'uu').replace(/mcl|mmc|mm3/g, 'ul').replace(/^x/, '');
    if (/^(migliaia|103|10e3|k|mila)\/ul$|^(109|10e9|g)\/l$/.test(x) && x !== 'g/l') return 'k/ul';
    if (/^(milioni|106|10e6|m|mil)\/ul$|^(1012|10e12|t)\/l$/.test(x)) return 'm/ul';
    if (/^(cell(ule)?|n|nr)?\/ul$/.test(x)) return '/ul';
    if (/^mm(\/?(h|ora|1h|1ora))?$/.test(x)) return 'mm/h';
    if (/^ml\/min/.test(x)) return 'ml/min';
    if (/^mu\/l$/.test(x)) return 'uu/ml';
    return x;
};
const per = (n) => (v) => v * n;
// chiave (o *) → { unità del referto: conversione verso l'unità di partenza di URBIOS }
const CAMBI = {
    'k/ul': { '/ul': per(1 / 1000) }, 'm/ul': { '/ul': per(1e-6) }, 'g/dl': { 'g/l': per(0.1) }, 'ng/ml': { 'ug/l': per(1), 'ug/dl': per(10) }, 'ug/dl': { 'ug/l': per(0.1) }, 'pg/ml': { 'ng/l': per(1) }, 'mg/l': { 'mg/dl': per(10) }, 'mg/dl': { 'g/l': per(100), 'mg/l': per(0.1) }, 'ng/dl': { 'ng/ml': per(100), 'pg/ml': per(0.1) }, 'mu/ml': { 'u/l': per(1) }, 'uu/ml': { 'mu/l': per(1) },
};
const CAMBI_DI = {
    bg_glicemia: { 'mmol/l': per(18.016) }, bg_insulina: { 'pmol/l': per(1 / 6) }, bg_hba1c: { 'mmol/mol': (v) => v * 0.09148 + 2.152 },
    bl_col_tot: { 'mmol/l': per(38.67) }, bl_hdl: { 'mmol/l': per(38.67) }, bl_ldl: { 'mmol/l': per(38.67) }, bl_trig: { 'mmol/l': per(88.57) },
    br_crea: { 'umol/l': per(1 / 88.42) }, br_urea: { 'mmol/l': per(6.006) }, br_urico: { 'umol/l': per(1 / 59.48) }, br_bilirubina_totale: { 'umol/l': per(1 / 17.1) },
    br_sodio: { 'mmol/l': per(1) }, br_potassio: { 'mmol/l': per(1) }, br_cloro: { 'mmol/l': per(1) }, br_bicarbonati: { 'mmol/l': per(1) },
    br_calcio: { 'mmol/l': per(4.008), 'meq/l': per(2.004) }, br_magnesio: { 'mmol/l': per(2.431), 'meq/l': per(1.215) }, br_fosforo: { 'mmol/l': per(3.097) },
    br_sideremia_ferro: { 'umol/l': per(5.585) }, br_vitamina_d25oh: { 'nmol/l': per(1 / 2.496) }, br_vitamina_b12: { 'pmol/l': per(1.355) }, br_folat: { 'nmol/l': per(1 / 2.266) },
    br_ft3: { 'pmol/l': per(1 / 1.536) }, br_ft4: { 'pmol/l': per(1 / 12.87) }, br_testosterone_tot: { 'nmol/l': per(28.84) }, br_estradiolo_e2: { 'pmol/l': per(1 / 3.671) },
};
const SENZA_UNITA = new Set(['bg_homair', 'br_inr']);

const NUMERO = /(?:^|[\s:*(\[])([<>≤≥]=?\s*)?(\d{1,3}(?:[.']\d{3})+(?:,\d+)?|\d+(?:[.,]\d+)?)(?=$|[\s*%)\]a-zA-Zµμγ/])/g;
const UNITA = /^[\s*()[\]HL↑↓+-]*((?:x\s*)?(?:10\s?[\^*]*\s?\d{1,2}|10[³⁶⁹]|10e\d{1,2}|migliaia|milioni|mila|mil|cell(?:ule)?|nr?\.?)?\s?\/\s?(?:[µμu]l|mmc|mm3|mm³|mcl|l)\b|%|(?:[munpfkµμ]|mc)?(?:g|ui|iu|u|mol|eq|l)\s?\/\s?(?:min(?:\/1[.,]73\s?m[q2²]?)?|mol|[dmµμ]?l|g)\b|fl\b|pg\b|mm(?:\s?\/\s?(?:1\s?)?(?:h|ora))?\b|sec\b)/i;
const leggi = (t, conto) => {
    if (/^\d{1,3}([.']\d{3})+(,\d+)?$/.test(t) && (conto || /[.'].*[.']|,/.test(t))) return parseFloat(t.replace(/[.']/g, '').replace(',', '.'));
    return parseFloat(t.replace(',', '.'));
};
const tondo = (v) => (Math.abs(v) >= 100 ? Math.round(v * 10) / 10 : Math.abs(v) >= 1 ? Math.round(v * 100) / 100 : Math.round(v * 1000) / 1000);

// i valori con la loro unità scritti dopo il nome, nell'ordine in cui compaiono
const valori = (resto) => {
    const out = [];
    for (const m of resto.matchAll(NUMERO)) {
        const dopo = resto.slice(m.index + m[0].length), u = UNITA.exec(dopo);
        const primaDi = resto.slice(0, m.index + m[0].length - m[2].length);
        if (/\d\s*[-–÷]\s*$/.test(primaDi) || /^\s*[-–÷]\s*\d/.test(dopo) || /^\s*[/.]\s*\d/.test(dopo)) { if (out.length) break; continue; } // «70 - 100» è il riferimento, non il risultato
        out.push({ testo: m[2], segno: (m[1] || '').trim(), unita: u ? u[1].trim() : '' });
        if (out.length === 2) break;
    }
    return out;
};

const trovaNome = (riga) => {
    let meglio = null;
    NOMI.forEach(([chiave, si, no]) => {
        const m = si.exec(riga);
        // il nome sta all'inizio della riga (al massimo dopo una sigla come «S-», «Sg» o «Dosaggio»)
        if (!m || m.index > 28 || /\d{2}/.test(riga.slice(0, m.index).replace(/25[ -]?\(?oh\)?/g, ''))) return;
        if (/[a-z]$/.test(riga.slice(0, m.index))) return;
        const nome = riga.slice(0, m.index + m[0].length + 24);
        if (no && no.test(nome.split(/\s\d/)[0])) return;
        if (!meglio || m[0].length > meglio.lungo) meglio = { chiave, fine: m.index + m[0].length, lungo: m[0].length };
    });
    return meglio;
};

// righe: testo del PDF riga per riga; unitaDi: (chiave) → unità impostata in URBIOS
// → [{ chiave, valore, unita, scritto, sicuro, nota }]
export const leggiReferto = (righe, unitaDi) => {
    const trovati = new Map();
    let urine = false;
    righe.forEach((originale, i) => {
        const riga = piano(originale).replace(/\s+/g, ' ').trim();
        const haNumero = /\d/.test(riga.replace(/b12|ft[34]|25|a1c/g, ''));
        if (/urin[ae]|sedimento/.test(riga) && !haNumero) urine = true;
        else if (/emocromo|ematolog|siero|plasma|chimica clinica|biochimica|sangue|immunometria|ormon|coagulazione|endocrinolog/.test(riga) && !haNumero) urine = false;
        if (urine || /\burin[ae]|u-\w/.test(riga.slice(0, 40))) return;
        const nome = trovaNome(riga);
        if (!nome) return;
        // via le precisazioni fra nome e risultato: «(25-OH)», «(CKD-EPI 2021)», «(GOT)»
        let resto = riga.slice(nome.fine).replace(/^[^\s]*?\)/, ' ').replace(/\([^)]*\)/g, ' ').replace(/ckd-?epi(?: \d{4})?|mdrd/g, ' ');
        let lista = valori(resto);
        if (!lista.length && righe[i + 1]) {
            const sotto = piano(righe[i + 1]).replace(/\s+/g, ' ').trim();
            if (/^[*<>]?\s?\d/.test(sotto) && !/^\d{1,2}[/.]\d{1,2}[/.]\d{2,4}/.test(sotto) && !trovaNome(sotto)) lista = valori(sotto);
        }
        const doppio = typeof nome.chiave === 'object';
        (doppio ? lista : lista.slice(0, 1)).forEach((v) => {
            let chiave = nome.chiave;
            if (doppio) chiave = v.unita === '%' ? chiave['%'] : /\/|10/.test(v.unita) ? chiave.abs : null;
            if (!chiave || trovati.has(chiave)) return;
            const vuole = unitaDi(chiave) ?? '', da = unita(v.unita), a = unita(vuole);
            const numero = leggi(v.testo, da === '/ul');
            if (!Number.isFinite(numero)) return;
            const cambio = da === a ? per(1) : CAMBI_DI[chiave]?.[da] && a === unita(UNITA_BASE[chiave] ?? vuole) ? CAMBI_DI[chiave][da] : CAMBI[a]?.[da];
            const libera = SENZA_UNITA.has(chiave);
            let nota = '';
            if (v.segno) nota = `Il referto scrive «${v.segno} ${v.testo}»`;
            else if (!cambio && !libera) nota = v.unita ? `Il referto usa ${v.unita}, qui serve ${vuole}` : 'Unità non leggibile';
            trovati.set(chiave, { chiave, valore: tondo((cambio || per(1))(numero)), unita: vuole, scritto: `${v.testo}${v.unita ? ` ${v.unita}` : ''}`, convertito: !!cambio && da !== a, sicuro: !nota, nota });
        });
    });
    return [...trovati.values()];
};
// le conversioni partono da queste unità: se il professionista ne ha impostata un'altra non si converte alla cieca
const UNITA_BASE = {
    bg_glicemia: 'mg/dL', bg_insulina: 'μU/mL', bg_hba1c: '%', bl_col_tot: 'mg/dL', bl_hdl: 'mg/dL', bl_ldl: 'mg/dL', bl_trig: 'mg/dL', br_crea: 'mg/dL', br_urea: 'mg/dL', br_urico: 'mg/dL', br_bilirubina_totale: 'mg/dL',
    br_sodio: 'mEq/L', br_potassio: 'mEq/L', br_cloro: 'mEq/L', br_bicarbonati: 'mEq/L', br_calcio: 'mg/dL', br_magnesio: 'mg/dL', br_fosforo: 'mg/dL', br_sideremia_ferro: 'μg/dL', br_vitamina_d25oh: 'ng/mL', br_vitamina_b12: 'pg/mL', br_folat: 'ng/mL',
    br_ft3: 'pg/mL', br_ft4: 'ng/dL', br_testosterone_tot: 'ng/dL', br_estradiolo_e2: 'pg/mL',
};

// il referto è della persona giusta? true / false, o null se non si può dire
export const nomeNelReferto = (righe, persona) => {
    const c = piano(persona?.cognome).trim();
    if (c.length < 2) return null;
    return righe.some((r) => ` ${piano(r).replace(/[^a-z' ]/g, ' ')} `.includes(` ${c} `));
};
// la data del prelievo (o del referto), se c'è scritta: 'aaaa-mm-gg'
export const dataReferto = (righe) => {
    const leggiData = (r) => { const m = /(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/.exec(r); return m && +m[2] <= 12 && +m[1] <= 31 ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : null; };
    for (const re of [/prelievo[^0-9]*/, /accettazione[^0-9]*/, /referto[^0-9]*/]) {
        for (const r of righe) { const x = piano(r), m = re.exec(x), d = m && leggiData(x.slice(m.index)); if (d) return d; }
    }
    return null;
};
