// Somatotipo di Heath-Carter dai dati della visita (pliche, diametri, circonferenze, altezza e peso).
// Un componente a cui manca anche un solo dato vale null: niente zeri al posto di ciò che non è stato misurato.
export const computeSomatotype = (visitData) => {
    const getVal = (k) => parseFloat(String(visitData[k] || '0').replace(',', '.')) || 0;
    // Omero e femore in cm. Il campo per un periodo diceva "mm": nessuno dei due arriva a 20 cm, quindi da 20 in su sono millimetri.
    const diametro = (k) => (getVal(k) >= 20 ? getVal(k) / 10 : getVal(k));

    const peso = getVal('peso');
    const altezza = getVal('altezza');
    const tricipite = getVal('pl_tricipite');
    const sottoscap = getVal('pl_sottoscap');
    const sovrailiaca = getVal('pl_sovrailiaca');
    const polpaccioPl = getVal('pl_polpaccio');
    const omero = diametro('dm_omero');
    const femore = diametro('dm_femore');
    const braccio = getVal('circ_braccio_flesso') || getVal('circ_braccio') || getVal('circ_braccio_dx') || getVal('circ_braccio_sx');
    const polpaccio = getVal('circ_polpaccio') || getVal('circ_polpaccio_dx') || getVal('circ_polpaccio_sx');

    const senza = (dati) => dati.filter(([, v]) => !(v > 0)).map(([nome]) => nome);
    const mancano = {
        endo: senza([['altezza', altezza], ['plica tricipitale', tricipite], ['plica sottoscapolare', sottoscap], ['plica sovrailiaca', sovrailiaca]]),
        meso: senza([['altezza', altezza], ['diametro omero', omero], ['diametro femore', femore], ['circonferenza braccio', braccio], ['circonferenza polpaccio', polpaccio], ['plica tricipitale', tricipite], ['plica polpaccio', polpaccioPl]]),
        ecto: senza([['peso', peso], ['altezza', altezza]]),
    };

    let endo = null,
        meso = null,
        ecto = null;

    if (!mancano.endo.length) {
        const X = (tricipite + sottoscap + sovrailiaca) * (170.18 / altezza);
        endo = -0.7182 + 0.1451 * X - 0.00068 * Math.pow(X, 2) + 0.0000014 * Math.pow(X, 3);
    }
    if (!mancano.meso.length) {
        const braccioCorr = braccio - tricipite / 10;
        const polpaccioCorr = polpaccio - polpaccioPl / 10;
        meso = 0.858 * omero + 0.601 * femore + 0.188 * braccioCorr + 0.161 * polpaccioCorr - 0.131 * altezza + 4.5;
    }
    if (!mancano.ecto.length) {
        const hwr = altezza / Math.pow(peso, 0.3333);
        if (hwr >= 40.75) ecto = 0.732 * hwr - 28.58;
        else if (hwr > 38.25) ecto = 0.463 * hwr - 17.63;
        else ecto = 0.1;
    }

    const minimo = (v) => (v === null ? null : Math.max(0.1, v));
    return { endo: minimo(endo), meso: minimo(meso), ecto: minimo(ecto), mancano };
};

export const somatotipoCompleto = (s) => !!s && ['endo', 'meso', 'ecto'].every((k) => s[k] !== null && s[k] !== undefined);

// I valori da mostrare: sempre quelli calcolati, non si correggono a mano. Quelli salvati in passato servono solo se nella visita mancano le misure per calcolarli
export const somatotipoDi = (d) => {
    const calc = computeSomatotype(d);
    const s = d.somatotipo_valori;
    return somatotipoCompleto(calc) || !somatotipoCompleto(s) ? calc : { endo: s.endo, meso: s.meso, ecto: s.ecto, mancano: {} };
};

// Le 13 categorie di Heath-Carter: due componenti sono pari se differiscono al massimo di mezzo punto; centrale se nessuna si stacca più di un punto
export const categoriaSomatotipo = ({ endo: e, meso: m, ecto: c }) => {
    const pari = (a, b) => Math.abs(a - b) <= 0.5;
    if (Math.max(e, m, c) - Math.min(e, m, c) <= 1) return 'Centrale';
    if (pari(e, m) && c < Math.min(e, m)) return 'Mesomorfo-endomorfo';
    if (pari(m, c) && e < Math.min(m, c)) return 'Mesomorfo-ectomorfo';
    if (pari(e, c) && m < Math.min(e, c)) return 'Endomorfo-ectomorfo';
    if (m >= e && m >= c) return pari(e, c) ? 'Mesomorfo bilanciato' : e > c ? 'Mesomorfo endomorfico' : 'Mesomorfo ectomorfico';
    if (e >= c) return pari(m, c) ? 'Endomorfo bilanciato' : m > c ? 'Endomorfo mesomorfico' : 'Endomorfo ectomorfico';
    return pari(e, m) ? 'Ectomorfo bilanciato' : m > e ? 'Ectomorfo mesomorfico' : 'Ectomorfo endomorfico';
};
