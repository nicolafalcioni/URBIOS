import { useEffect, useState } from 'react';
import { ask } from '../../../ui/ask';
import { obiettivoDi, percentoPer } from '../logic/dalDiario';
import { computeTdee, planDateInfo, planName } from './guidedLogic';

// Dieta nuova: da zero, o con i cibi di una già fatta. Si scrivono le kcal nuove e i grammi le seguono.
const nomeDi = (v) => { const d = planDateInfo(v), nome = planName(v); return nome ? `«${nome}»` : d.none ? 'senza data' : `del ${new Date(d.iso || v.data).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric' })}`; };
const migliaia = (n) => Math.round(n).toLocaleString('it-IT', { useGrouping: 'always' });
const kcalDi = (v) => (v.dettagli?.diet_targets?.isConfigured ? `${migliaia(v.dettagli.diet_targets.kcal)} kcal` : null);

export const DaDovePartire = ({ partenze, vuota, calcData, setCalcData, onParti }) => {
    const da = calcData.guided?.daDieta, tdee = computeTdee(calcData);
    const [testo, setTesto] = useState(null); // ciò che si sta scrivendo
    useEffect(() => setTesto(null), [da?.visita]);
    if (!da && !(vuota && partenze.length)) return null;
    if (!da) return (
        <section className="dg-card gs-da">
            <p className="dg-q">Da dove parti?</p>
            <div>
                <button type="button" className="dg-chip on"><span>Da zero</span></button>
                {partenze.slice(0, 3).map((v) => <button key={v.id} type="button" className="dg-chip" onClick={() => onParti(v)}><span>Dalla dieta {nomeDi(v)}</span>{kcalDi(v) && <small>{kcalDi(v)}</small>}</button>)}
                {partenze.length > 3 && <select className="fld" value="" aria-label="Da un’altra dieta" onChange={(e) => onParti(partenze.find((v) => String(v.id) === e.target.value))}><option value="" disabled>Un’altra dieta</option>{partenze.slice(3).map((v) => <option key={v.id} value={v.id}>{nomeDi(v)}</option>)}</select>}
            </div>
        </section>
    );
    const vecchia = partenze.find((v) => v.id === da.visita);
    const scrivi = (t) => {
        const pulito = t.replace(/\D/g, '').slice(0, 5);
        setTesto(pulito);
        if (!(+pulito >= 500)) return; // numero ancora a metà
        const pct = percentoPer(+pulito, calcData);
        setCalcData((c) => ({ ...c, kcalAdjustPct: pct, guided: { ...(c.guided || {}), goal: obiettivoDi(pct) } }));
    };
    return (
        <section className="dg-card gs-da">
            <p className="dg-q">Stessi cibi della dieta {vecchia ? nomeDi(vecchia) : 'di prima'}</p>
            <div>
                {da.prima > 0 && <span>Prima <b>{migliaia(da.prima)} kcal</b></span>}
                {da.prima > 0 && <i className="ph ph-arrow-right" aria-hidden="true"></i>}
                <label>Adesso <input className="fld" inputMode="numeric" disabled={!tdee} value={testo ?? (tdee || '')} onChange={(e) => scrivi(e.target.value)} onBlur={() => setTesto(null)} aria-label="Calorie al giorno della dieta nuova" /> kcal al giorno</label>
                <small>I grammi si adeguano da soli.</small>
                <button type="button" className="dg-link" onClick={async () => (await ask('Tolgo i cibi e riparti da zero?')) && onParti(null)}>Riparti da zero</button>
            </div>
        </section>
    );
};
