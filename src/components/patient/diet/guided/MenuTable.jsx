import { MealSupplements } from '../../../../stile/MicroPanel';
import { FoodName } from '../ui/FoodIcon';
import { NavSlot } from '../../../../stile/PatientNav';
import React, { useContext, useState } from 'react';
import { mealKcal, dayTotals, removeItem, setGrams, removeSub, swapSub } from './guidedLogic';
import { ask } from '../../../ui/ask';
import { NotaPasto, useHaNota } from '../../shared/Segni';
import { chiave } from '../../shared/datiPaziente';
import { Barra, Campo, CampoObiettivo, CampoTotale, Differenza, EsitoTotali, TOTALI, TornaAlGiorno } from './PastoTotali';
import { partiDelPasto, percentualiMacro } from '../logic/macroPasto';

// Menù: tutta la giornata in una schermata, su due colonne, un riquadro per pasto. In testa (fondo tinto) nome e quota del pasto con tre righe:
// Totale, Obiettivo, Differenza. Accanto ai grammi dei macro c'è sempre la loro %. Sotto gli alimenti con i loro sostituti; la colonna «del pasto» dice quante calorie del pasto vengono da ognuno: insieme fanno 100%.
// Ogni numero in una casella si scrive: sugli alimenti e sul totale si ricalcolano i grammi, sull'obiettivo tutti gli altri obiettivi (logic/obiettiviPasti.js).

const of = (item, key) => ((parseFloat(item[key]) || 0) * (parseFloat(item.weight) || 0)) / 100;

export const MenuTable = ({ onTotale, onObiettivo, onValore, esitoDi, onAnnulla, day, update, budgetFor, attesoDi, kcalGiorno, onMealMenu, onRecipe, onSearch, setOpenSubs }) => {
    const [toDelete, setToDelete] = useState(null);
    const [openAlt, setOpenAlt] = useState(null); // le alternative si aprono al clic, una alla volta
    const valore = (meal, it, k, nome) => (parseFloat(it[k]) > 0 ? <Campo valore={of(it, k)} etichetta={`${nome} di ${it.name}`} onScrivi={(n) => onValore(meal, it, k, n)} /> : 0);
    const unita = (k) => <i className={`mp-u ${k === 'kcal' ? 'is-kcal' : ''}`}>{k === 'kcal' ? 'kcal' : 'g'}</i>;
    const nuovo = !!useContext(NavSlot);
    const haNota = useHaNota();
    const num = (n) => Math.round(n);
    const campo = (meal, sub) => ([k, nome]) => <td key={k}><CampoTotale valore={sub[k]} nome={nome} pasto={meal.title} disabled={!meal.items.length} onScrivi={(n) => onTotale(meal, k, n)} /></td>;
    const obiettivo = (meal, atteso, k) => <span className="mp-due-numeri"><CampoObiettivo meal={meal} atteso={atteso} voce={k} onObiettivo={onObiettivo} />{k !== 'kcal' && <CampoObiettivo meal={meal} atteso={atteso} voce={`pct.${k}`} onObiettivo={onObiettivo} />}</span>;

    if (nuovo) return (
        <div className="nv-box">
            <table className="nv-table">
                <thead>
                    <tr><th>Alimento</th><th>Grammi</th><th>Prot. g</th><th>Carbo g</th><th>Grassi g</th><th>kcal</th><th aria-label="Azioni"></th></tr>
                </thead>
                {day.meals.map((meal) => {
                    const budget = budgetFor(meal);
                    const sub = dayTotals({ meals: [meal] });
                    const kcal = mealKcal(meal);
                    return (
                        <tbody key={meal.id} data-pasto={chiave(meal.title)}>
                            <tr className="nv-meal">
                                <th scope="rowgroup" colSpan={2}>{meal.title}<NotaPasto nome={meal.title} riga /></th>
                                {[TOTALI[2], TOTALI[1], TOTALI[3]].map(campo(meal, sub))}
                                <td style={budget > 0 && kcal > budget * 1.15 ? { color: 'var(--bad)' } : undefined}><CampoTotale valore={kcal} nome="Calorie" pasto={meal.title} disabled={!meal.items.length} onScrivi={(n) => onTotale(meal, 'kcal', n)} />{budget > 0 && <small> / {budget}</small>}</td>
                                <td>
                                    <button className="mt-btn" onClick={() => onRecipe(day.id, meal.id)} aria-label={`Ricetta per ${meal.title}`} title="Ricetta"><i className="ph ph-cooking-pot"></i></button>
                                    <button className="mt-btn" onClick={(e) => onMealMenu(meal.id, e)} aria-label={`Opzioni di ${meal.title}`} title="Opzioni del pasto"><i className="ph-bold ph-dots-three"></i></button>
                                </td>
                            </tr>
                            {kcalGiorno > 0 && <tr className="nv-ob">
                                <th scope="row" colSpan={2}>Obiettivo, <CampoObiettivo meal={meal} atteso={attesoDi(meal)} voce="quota" onObiettivo={onObiettivo} /> del giorno</th>
                                {['p', 'c', 'f', 'kcal'].map((k) => <td key={k}>{obiettivo(meal, attesoDi(meal), k)}</td>)}
                                <td><TornaAlGiorno meal={meal} atteso={attesoDi(meal)} onObiettivo={onObiettivo} /></td>
                            </tr>}
                            {meal.items.map((it) => (
                                <React.Fragment key={it.id}>
                                    <tr>
                                        <td>
                                            <button className="nv-food" onClick={() => ((it.subs || []).length ? setOpenAlt(openAlt === it.id ? null : it.id) : setOpenSubs(it.id))} aria-expanded={openAlt === it.id} title="Alternative">
                                                <FoodName name={it.name}>{it.name || 'Alimento senza nome'}{(it.subs || []).length > 0 && <em> ({it.subs.length})</em>}</FoodName>
                                            </button>
                                        </td>
                                        <td><input inputMode="decimal" value={it.weight} onChange={(e) => update((d) => setGrams(d, day.id, meal.id, it.id, e.target.value))} aria-label={`Grammi di ${it.name}`} /></td>
                                        {[['p', 'Proteine'], ['c', 'Carboidrati'], ['f', 'Grassi'], ['kcal', 'Calorie']].map(([k, label]) => (
                                            <td key={k}>{valore(meal, it, k, label)}</td>
                                        ))}
                                        <td>
                                            {toDelete === it.id ? (
                                                <button className="mt-yes" autoFocus onBlur={() => setToDelete(null)} onClick={() => update((d) => removeItem(d, day.id, meal.id, it.id))}>Elimina?</button>
                                            ) : (
                                                <button className="mt-btn" onClick={() => setToDelete(it.id)} aria-label={`Elimina ${it.name}`}><i className="ph ph-x"></i></button>
                                            )}
                                        </td>
                                    </tr>
                                    {openAlt === it.id && (it.subs || []).map((alt) => (
                                        <tr key={alt.id} className="nv-alt">
                                            <td><button className="nv-food" onClick={() => setOpenSubs(it.id)} title="Cambia le alternative">oppure {alt.name}</button></td><td>{alt.weight} g</td>
                                            <td>{num(of(alt, 'p'))}</td><td>{num(of(alt, 'c'))}</td><td>{num(of(alt, 'f'))}</td><td>{num(of(alt, 'kcal'))}</td>
                                            <td>
                                                <button className="mt-btn" onClick={() => update((d) => swapSub(d, day.id, meal.id, it.id, alt.id))} aria-label={`Scambia ${alt.name} con ${it.name}`}><i className="ph ph-arrows-down-up"></i></button>
                                                <button className="mt-btn" onClick={() => ask(`Togliere ${alt.name} dai sostituti?`).then((ok) => ok && update((d) => removeSub(d, day.id, meal.id, it.id, alt.id)))} aria-label={`Togli ${alt.name}`}><i className="ph ph-x"></i></button>
                                            </td>
                                        </tr>
                                    ))}
                                </React.Fragment>
                            ))}
                            <tr><td colSpan={7}><button className="nv-add" onClick={() => onSearch(meal.id)}>+ Aggiungi alimento</button>{esitoDi(meal) && <EsitoTotali esito={esitoDi(meal)} onAnnulla={onAnnulla} />}</td></tr>
                            <MealSupplements meal={meal.title} />
                        </tbody>
                    );
                })}
                <tbody><MealSupplements others={day.meals.map((m) => m.title)} /></tbody>
            </table>
        </div>
    );

    // tutta la giornata in una schermata: due colonne con lo stesso peso, i pasti restano in ordine
    const righe = (m) => 3.4 + m.items.reduce((n, i) => n + 1 + 0.85 * (i.subs || []).length, 0);
    const peso = (l) => l.reduce((n, m) => n + righe(m), 0);
    const taglio = day.meals.reduce((meglio, _, k) => { const alto = (n) => Math.max(peso(day.meals.slice(0, n)), peso(day.meals.slice(n))); return alto(k + 1) < alto(meglio) ? k + 1 : meglio; }, day.meals.length);
    const tabella = (meal) => {
        const sub = dayTotals({ meals: [meal] }), atteso = attesoDi(meal), esito = esitoDi(meal), ha = kcalGiorno > 0;
        const parti = partiDelPasto(meal), pct = percentualiMacro(sub);
        return (
            <table key={meal.id} className="mp" data-pasto={chiave(meal.title)}>
                <colgroup><col /><col className="mp-g" /><col className="mp-q" />{TOTALI.map(([k]) => <col key={k} className={k === 'kcal' ? 'mp-k' : 'mp-n'} />)}<col className="mp-x" /></colgroup>
                <thead>
                    <tr className="mp-capo">
                        <th scope="col" colSpan={2}><div><h3>{meal.title}</h3></div><div>{ha && <span className="mp-quota"><CampoObiettivo meal={meal} atteso={atteso} voce="quota" onObiettivo={onObiettivo} /> del giorno</span>}<b>Totale</b></div></th>
                        <td>{sub.kcal > 0 && <><small>del pasto</small><b>100%</b></>}</td>
                        {TOTALI.map(([k, nome, corto]) => <td key={k}><small>{k === 'kcal' ? 'calorie' : corto.toLowerCase()}</small><span className="mp-due-numeri"><span className="mp-cella"><CampoTotale valore={sub[k]} nome={nome} pasto={meal.title} disabled={!meal.items.length} onScrivi={(n) => onTotale(meal, k, n)} />{unita(k)}</span>{k !== 'kcal' && <span className="mp-pct">{pct ? pct[k] : 0}<i className="mp-u is-pc">%</i></span>}</span></td>)}
                        <td><button className="mp-altro" onClick={(e) => onMealMenu(meal.id, e)} aria-label={`Altro per ${meal.title}`}>Altro</button></td>
                    </tr>
                    <tr className="mp-ob">
                        <td rowSpan={ha ? 2 : 1}><button onClick={() => onSearch(meal.id)}><i className="ph ph-plus"></i>Alimento</button><button onClick={() => onRecipe(day.id, meal.id)}><i className="ph ph-plus"></i>Ricetta</button></td>
                        {ha ? <><th scope="row"><span>Obiettivo</span></th><td></td>{TOTALI.map(([k]) => <td key={k}>{obiettivo(meal, atteso, k)}</td>)}<td><TornaAlGiorno meal={meal} atteso={atteso} onObiettivo={onObiettivo} /></td></> : <td colSpan={7}></td>}
                    </tr>
                    {ha && <tr className="mp-dif">
                        <th scope="row"><span>Differenza</span></th><td></td>
                        {TOTALI.map(([k]) => <td key={k}><Differenza valore={sub[k]} atteso={atteso[k]} unita={unita(k)} /><Barra valore={sub[k]} atteso={atteso[k]} /></td>)}<td></td>
                    </tr>}
                    {haNota(meal.title) && <tr className="mp-nota no-print"><td colSpan={8}><NotaPasto nome={meal.title} riga /></td></tr>}
                </thead>
                <tbody>
                    {meal.items.map((it) => (
                        <React.Fragment key={it.id}>
                            <tr>
                                <td><FoodName name={it.name}>{it.name || 'Alimento senza nome'}</FoodName></td>
                                <td><span className="mp-cella"><input inputMode="decimal" value={it.weight} onChange={(e) => update((d) => setGrams(d, day.id, meal.id, it.id, e.target.value))} aria-label={`Grammi di ${it.name}`} /><i className="mp-u">g</i></span></td>
                                <td className="mp-parte" title={`${it.name} dà il ${parti[it.id]}% delle calorie di ${meal.title}`}>{parti[it.id]}%<span aria-hidden="true"><i style={{ width: `${parti[it.id]}%` }}></i></span></td>
                                {TOTALI.map(([k, nome]) => <td key={k}><span className="mp-cella">{valore(meal, it, k, nome)}{unita(k)}</span></td>)}
                                <td>
                                    {toDelete === it.id ? (
                                        <button className="mt-yes" autoFocus onBlur={() => setToDelete(null)} onClick={() => update((d) => removeItem(d, day.id, meal.id, it.id))}>Elimina?</button>
                                    ) : <>
                                        <button className="mt-btn" onClick={() => setOpenSubs(it.id)} aria-label={`Aggiungi un sostituto di ${it.name}`} title="Aggiungi un sostituto"><i className="ph ph-arrows-left-right"></i></button>
                                        <button className="mt-btn" onClick={() => setToDelete(it.id)} aria-label={`Elimina ${it.name}`} title="Elimina"><i className="ph ph-x"></i></button>
                                    </>}
                                </td>
                            </tr>
                            {/* sempre in vista, con i loro valori: non contano nei totali finché non si usano */}
                            {(it.subs || []).map((alt) => (
                                <tr key={alt.id} className="mp-alt">
                                    <td><span>oppure</span> {alt.name}</td>
                                    <td>{alt.weight}{unita('g')}</td><td></td>
                                    {TOTALI.map(([k]) => <td key={k}>{num(of(alt, k))}{unita(k)}</td>)}
                                    <td>
                                        <button className="mt-btn" onClick={() => update((d) => swapSub(d, day.id, meal.id, it.id, alt.id))} aria-label={`Usa ${alt.name} al posto di ${it.name}`} title="Usa questo"><i className="ph ph-arrow-up"></i></button>
                                        <button className="mt-btn" onClick={() => ask(`Togliere ${alt.name} dai sostituti?`).then((ok) => ok && update((d) => removeSub(d, day.id, meal.id, it.id, alt.id)))} aria-label={`Togli ${alt.name}`} title="Togli"><i className="ph ph-x"></i></button>
                                    </td>
                                </tr>
                            ))}
                        </React.Fragment>
                    ))}
                    {esito && <tr><td colSpan={8}><EsitoTotali esito={esito} onAnnulla={onAnnulla} /></td></tr>}
                </tbody>
            </table>
        );
    };
    return (
        <div className="mp-box"><div className="mp-due">
            {[day.meals.slice(0, taglio), day.meals.slice(taglio)].filter((l) => l.length).map((pasti, c) => <div key={c}>{pasti.map(tabella)}</div>)}
        </div></div>
    );
};
