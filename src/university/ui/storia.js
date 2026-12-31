import { useEffect, useRef, useState } from 'react';

// Indietro e avanti di 3 azioni su uno studio. Scrivere in una casella è un'azione sola, finché non se ne esce.
// La randomizzazione e il codice del cieco non tornano indietro: ritentare finché esce il braccio voluto sarebbe interferire (per rimediare a un errore c'è annullaCaso in logic/caso.js).
const PASSI = 3;
const fissi = (s) => JSON.stringify([s.random?.seme, s.random?.posti, s.random?.codici, s.random?.aperto, s.registro?.filter((x) => !x.torna)]);
// `prova` = modifiche a un passo del protocollo non ancora confermate (ui/Studio.jsx): finché ci sono, indietro vale per loro
export const useStoria = (studio, onCambia, prova) => {
    const r = useRef({ prima: studio, dietro: [], davanti: [], mia: null, casella: null }), [, ridisegna] = useState(0);
    useEffect(() => {
        const x = r.current;
        if (x.prima === studio) return;
        const { prima, mia } = x;
        x.prima = studio; x.mia = null;
        if (mia === 'torna') { /* le pile sono già a posto */ }
        else if (!mia || fissi(prima) !== fissi(studio)) { x.dietro = []; x.davanti = []; x.casella = null; } // arrivata da fuori (sincronizzazione, dieta) o definitiva
        else {
            if (!mia.casella || mia.casella !== x.casella) x.dietro = [...x.dietro, prima].slice(-PASSI);
            x.davanti = []; x.casella = mia.casella;
        }
        ridisegna((n) => n + 1);
    }, [studio]);
    const cambia = (fn) => {
        const el = document.activeElement;
        r.current.mia = { casella: el?.matches?.('textarea, input:not([type=date])') ? el : null };
        onCambia(fn);
    };
    const vai = (da, a) => () => {
        const x = r.current, s = x[da][x[da].length - 1];
        if (!s) return;
        x[da] = x[da].slice(0, -1); x[a] = [...x[a], studio].slice(-PASSI);
        x.mia = 'torna'; x.casella = null;
        onCambia(() => s);
    };
    const indietro = prova ? prova.indietro : vai('dietro', 'davanti'), avanti = prova ? () => {} : vai('davanti', 'dietro');
    useEffect(() => {
        const tasti = (e) => {
            if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'z' || e.target.closest?.('input, textarea, select, [contenteditable], .un-foglio')) return;
            e.preventDefault();
            (e.shiftKey ? avanti : indietro)();
        };
        document.addEventListener('keydown', tasti);
        return () => document.removeEventListener('keydown', tasti);
    });
    return { cambia, indietro, avanti, quanti: prova ? [1, 0] : [r.current.dietro.length, r.current.davanti.length] };
};
