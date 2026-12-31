import React, { useMemo, useState } from 'react';
import { firstLastPairs, nomeVar } from '../logic/dataset';
import { comparePaired, fmt } from '../logic/report';
import { describe } from '../logic/stats/descriptive';
import { VarSelect } from '../ui/VarSelect';
import { AssumptionsCard, ResultCard } from '../ui/ResultCard';
import { PrePost } from '../ui/charts';

// Prima visita vs ultima visita dello stesso paziente: t appaiato / Wilcoxon
// (in una tesi le coppie arrivano da ds.pairs: prima e ultima misurazione dello studio)
export const PairedPanel = ({ db, ds, includeExample }) => {
    const tesi = !!ds.pairs, names = tesi ? ds.tempi : ['Prima visita', 'Ultima visita'];
    const nums = ds.vars.filter((v) => v.type === 'num' && !['n_visite', 'eta', 'eta_alla_visita', 'giorni_da_prima_visita', 'anno_nascita'].includes(v.key));
    const [y, setY] = useState(nums.find((v) => v.key === 'peso')?.key || nums[0]?.key || '');
    const [force, setForce] = useState('auto');
    const pairs = useMemo(() => (!y ? null : ds.pairs ? ds.pairs(y) : firstLastPairs(db, y, { includeExample })), [db, ds, y, includeExample]);
    const res = useMemo(() => (pairs ? comparePaired(pairs.pre, pairs.post, { force, names }) : null), [pairs, force]); // eslint-disable-line react-hooks/exhaustive-deps
    const delta = pairs ? describe(pairs.post.map((v, i) => v - pairs.pre[i])) : null;

    return (
        <div className="rs-stack">
            <div className="panel rs-stack">
                <div className="rs-grid">
                    <VarSelect label="Variabile (numerica)" vars={nums} value={y} onChange={setY} />
                </div>
                <p className="rs-muted">{tesi ? `Confronto entro soggetto: «${names[0]}» e «${names[1]}».` : 'Per ogni paziente con almeno due visite si confronta il primo valore misurato con l’ultimo.'}{pairs ? ` ${tesi ? 'Soggetti' : 'Pazienti'} utilizzabili: ${pairs.pre.length}.` : ''}</p>
            </div>
            {res && res.error && <p className="rs-muted panel">{res.error}</p>}
            {res && !res.error && (
                <>
                    <AssumptionsCard checks={res.checks} force={force} setForce={setForce} parametric={res.parametric} />
                    <ResultCard result={res.main} outcome={nomeVar(ds, y)}>
                        <p className="rs-muted">
                            Variazione media ({tesi ? `${names[1]} - ${names[0]}` : 'ultima - prima'}): {fmt(delta.mean)} (DS {fmt(delta.sd)}), mediana {fmt(delta.median)}.
                        </p>
                        <PrePost pre={pairs.pre} post={pairs.post} names={names} titolo={nomeVar(ds, y)} p={res.main.p} />
                    </ResultCard>
                    <ResultCard result={res.alt} outcome={nomeVar(ds, y)} title={`Alternativa: ${res.alt.test}`} />
                </>
            )}
        </div>
    );
};
