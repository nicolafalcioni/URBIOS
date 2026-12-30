import React from 'react';
import { Cruscotto } from './Cruscotto';
import { MIN_KNOWN } from './indices';
import { Balance, Dial, Discs, Drops, Families, Flower, FoodIcon, Heart, Hills, Plate, Tug, num as fmt } from './IndicesArt';

// Indici nutrizionali del piano: un cruscotto che sta in una schermata, un disegno per indice.
// Il tocco ingrandisce il disegno e spiega da dove viene il valore, su quali dati e con quale fonte.

const pc = (x) => `${Math.round(x * 100)}%`;
const list = (xs) => xs.join(', ').replace(/, ([^,]*)$/, ' e $1');

// Sotto la soglia di dati il numero resta, ma senza giudizio
const judge = (known, verdict, tone) => (known < MIN_KNOWN ? { verdict: 'dato incompleto', tone: '' } : { verdict, tone });

const tilesOf = (r) => {
    const fatData = r.ai.known < 0.995 ? `Calcolato sul ${pc(r.ai.known)} dei grassi del piano: per gli altri il database non riporta gli acidi grassi.` : null;
    const poor = r.inq.list.filter((x) => x.value < 1).slice(0, 3).map((x) => x.name.replace(/ \(.*/, '').replace(/^./, (c) => c.toLowerCase()));
    const { gi, mai, ai, ti, csi, omega, pral, orac, families: fam, inflammation: inf } = r;
    const dials = [[ai, 'Aterogenico'], [ti, 'Trombogenico']].filter(([x]) => x.value !== null && x.oil !== null && x.butter !== null);
    const atLeast = (known) => (known < MIN_KNOWN ? 'almeno ' : '');
    return [
        gi.value !== null && {
            id: 'gi', wide: true, name: 'Glicemia', value: fmt(gi.value), unit: 'indice', ...judge(gi.known, gi.value <= 55 ? 'basso' : gi.value < 70 ? 'medio' : 'alto', gi.value <= 55 ? 'ok' : gi.value < 70 ? '' : 'off'),
            second: { value: `${atLeast(gi.known)}${fmt(gi.load)}`, unit: 'carico', ...judge(gi.known, gi.load < 80 ? 'basso' : gi.load <= 120 ? 'medio' : 'alto', gi.load < 80 ? 'ok' : gi.load <= 120 ? '' : 'off') },
            art: <Hills meals={gi.meals} />,
            about: 'L’indice dice quanto in fretta i carboidrati alzano la glicemia (glucosio = 100). Il carico conta anche quanti se ne mangiano: ogni collina è un pasto. Non è una previsione della glicemia del paziente.',
            itemsTitle: 'Da dove viene il carico', items: gi.parts,
            data: `Indice: basso fino a 55, alto da 70. Carico: basso sotto 80, alto sopra 120. Copre il ${pc(gi.known)} dei carboidrati${gi.estimated > 0.005 ? `; per il ${pc(gi.estimated)} di questi il valore è una stima, da alimenti simili o da raccolte secondarie` : ''}.`,
            source: 'Tabelle internazionali 2008 (Atkinson, Diabetes Care).',
        },
        r.inq.list.length > 0 && {
            id: 'inq', name: 'Nutrienti', code: 'INQ', value: `${r.inq.good} su ${r.inq.list.length}`, verdict: 'coperti', art: <Flower list={r.inq.list} good={r.inq.good} />,
            about: `Un petalo per nutriente. È verde se supera il cerchio: il piano ne porta più di quanto porta calorie, in proporzione al fabbisogno.${poor.length ? ` I più corti: ${list(poor)}.` : ''}`,
            itemsTitle: 'INQ per nutriente', items: r.inq.list, digits: 1,
            data: r.inq.assumed ? 'Manca l’obiettivo di energia: uso 2.000 kcal.' : null,
            source: 'Quota del riferimento EFSA divisa per la quota di energia. Restano fuori i nutrienti con dati insufficienti.',
        },
        {
            id: 'mai', name: 'Mediterranea', code: 'MAI', value: mai.value === null ? 'n.d.' : fmt(mai.value, 1),
            ...(mai.value === null ? { verdict: mai.medShare > 0 ? 'solo cibi mediterranei' : 'non calcolabile' } : judge(mai.known, mai.value >= 5 ? 'buona' : 'meglio da 5', mai.value >= 5 ? 'ok' : '')),
            art: <Plate med={mai.medShare} other={mai.otherShare} />, legend: [['g', 'mediterranei'], ['y', 'altri']],
            about: `Il ${pc(mai.medShare)} dell’energia viene da cereali, legumi, verdure, frutta, pesce, oli e vino; il ${pc(mai.otherShare)} da latte, formaggi, carne, uova, grassi animali e dolci: è la fetta gialla. Da 5 in su il rapporto è buono.`,
            itemsTitle: 'Cosa lo abbassa, in % dell’energia', items: mai.parts, itemsUnit: '%',
            data: mai.known < 0.995 ? `Piatti misti e salse (${pc(1 - mai.known)} dell’energia) restano fuori.` : null,
            source: 'Alberti-Fidanza e Fidanza. La dieta di riferimento di Nicotera vale 7,5.',
        },
        inf.used > 0 && {
            id: 'inf', tall: true, name: 'Infiammazione', value: `${inf.value > 0 ? '+' : ''}${fmt(inf.value, 1)}`,
            verdict: inf.used < 10 ? 'dato incompleto' : Math.abs(inf.value) < 0.5 ? 'neutra' : inf.value < 0 ? 'la spegne' : 'la accende', tone: inf.used < 10 || Math.abs(inf.value) < 0.5 ? '' : inf.value < 0 ? 'ok' : 'off',
            art: <Tug parts={inf.parts} rows={9} />,
            about: 'Confronta il piano con le assunzioni medie mondiali. Sotto zero il profilo è antinfiammatorio, sopra è pro-infiammatorio.',
            itemsTitle: 'Tutti i parametri', items: inf.parts, digits: 2,
            data: `Usa ${inf.used} parametri su ${inf.total}: il numero non si confronta con quello degli studi, che ne usano di più.`,
            source: 'Metodo del Dietary Inflammatory Index (Shivappa 2014).',
        },
        dials.length > 0 && {
            id: 'fats', name: 'Grassi e arterie', code: 'IA e IT', value: '', ...judge(ai.known, ''),
            art: <div className="ix-dials">{dials.map(([x, n]) => <figure key={n}><Dial name={n} {...x} /><figcaption>{n}</figcaption></figure>)}</div>,
            about: 'Più la lancetta sta verso l’olio d’oliva, meglio è. L’aterogenico guarda ai grassi che favoriscono le placche, il trombogenico a quelli che favoriscono i coaguli.',
            itemsTitle: 'Saturi coinvolti (g al giorno)', items: ti.parts, digits: 1, data: fatData,
            source: 'Ulbricht e Southgate 1991. Non esiste una soglia ufficiale: olio e burro fanno da paragone.',
        },
        {
            id: 'csi', name: 'Colesterolo e saturi', code: 'CSI', value: fmt(csi.value), ...judge(csi.known, csi.value <= csi.limit ? 'sotto il limite' : 'sopra il limite', csi.value <= csi.limit ? 'ok' : 'off'),
            art: <Heart value={csi.value} limit={csi.limit} />,
            about: `Il cuore si riempie con grassi saturi e colesterolo. Il filo del limite, ${fmt(csi.limit)}, corrisponde a saturi al 10% dell’energia e 300 mg di colesterolo.`,
            itemsTitle: 'Da dove viene', items: csi.parts, digits: 1, data: fatData,
            source: 'Connor 1986: 1,01 × grassi saturi (g) + 0,05 × colesterolo (mg).',
        },
        omega.value !== null && {
            id: 'omega', name: 'Omega 6 e 3', value: `${fmt(omega.value, 1)} a 1`, ...judge(omega.known, ''), art: <Drops n6={omega.n6} n3={omega.n3} />,
            about: `Ogni goccia è grande quanto i grammi al giorno: ${fmt(omega.n6, 1)} di omega-6 e ${fmt(omega.n3, 1)} di omega-3.`,
            itemsTitle: 'Da dove vengono gli omega-3 (g al giorno)', items: omega.parts, digits: 1, data: fatData,
            source: 'Omega-6: linoleico e arachidonico. Omega-3: linolenico, EPA e DHA.',
        },
        {
            id: 'fam', name: 'Nutraceutica', value: `${fam.present.length} su ${fam.total}`, art: <Families all={fam.all} />,
            about: 'Famiglie di alimenti ricche di composti bioattivi. Conta quali ci sono nel piano, non le quantità.',
            more: (
                <ul className="ix-list">
                    {[...fam.present, ...fam.missing].map((f) => <li key={f.label} className={f.foods.length ? 'on' : ''}><FoodIcon name={f.icon} /><span>{f.label}<small>{f.why}</small></span><b>{f.foods.length ? 'c’è' : 'manca'}</b></li>)}
                </ul>
            ),
            source: 'Conteggio di URBIOS: non è un punteggio pubblicato né validato.',
        },
        pral.known > 0 && {
            id: 'pral', name: 'Acidi e basi', code: 'PRAL', value: `${pral.value >= 0.5 ? '+' : ''}${fmt(pral.value)}`, ...judge(pral.known, Math.abs(pral.value) < 5 ? 'in pari' : pral.value > 0 ? 'acidificante' : 'alcalinizzante'),
            art: <Balance {...pral} />,
            about: 'Carico acido per i reni, in mEq al giorno. Carne, formaggi e cereali pesano sugli acidi; frutta e verdura sulle basi.',
            itemsTitle: 'Da dove viene', items: pral.parts,
            data: `Copre il ${pc(pral.known)} del peso del piano. Dove il database non riporta il magnesio il valore è un po’ più alto del vero.`,
            source: 'Remer e Manz 1995: proteine, fosforo, potassio, magnesio e calcio.',
        },
        orac.value > 0 && {
            id: 'orac', name: 'Antiossidanti', code: 'ORAC', value: fmt(orac.value), verdict: orac.known < 0.995 ? 'o più' : '', art: <Discs parts={orac.parts} />,
            about: 'Un disco per alimento, più grande se ne porta di più. È una misura fatta in provetta (μmol TE al giorno): descrive gli alimenti, non un effetto sulla salute.',
            itemsTitle: 'Da dove viene', items: orac.parts,
            data: `Il valore c’è per il ${pc(orac.known)} del peso degli alimenti vegetali.`,
            source: 'Tabella USDA 2007, ritirata nel 2012 perché non predice effetti nell’organismo.',
        },
    ].filter(Boolean);
};

export const IndicesPanel = ({ data }) => (data
    ? <Cruscotto tiles={tilesOf(data)} />
    : <p className="dg-warn">Gli alimenti del piano non sono nel database: gli indici non si possono calcolare.</p>);
