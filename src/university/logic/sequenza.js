// La sequenza di assegnazione come figura: per ogni strato i blocchi, posto per posto, con il braccio di chi è entrato.
// Vedere i blocchi a studio in corso farebbe prevedere le assegnazioni successive: la figura vera c'è solo ad arruolamento concluso, e in doppio cieco solo dopo l'apertura.
import { blocchiDi, coperto, conCaso, impostazioni } from './caso.js';
import { misure, presente } from './dati.js';
import { nomeCluster, uscito } from './studio.js';

const A_BLOCCHI = ['blocchi', 'stratificata', 'cluster'];
const dentro = (studio) => studio.soggetti.filter((s) => s.rnd && s.gruppo);
// concluso = cieco aperto o raggiunta la numerosità prevista; se non è indicata, outcome primario rilevato all'ultima visita in tutti quelli ancora nello studio
const concluso = (studio) => {
    const l = dentro(studio), ultima = studio.tempi[studio.tempi.length - 1], attivi = l.filter((s) => !uscito(s));
    return !!studio.random?.aperto || (Number(studio.target) > 0 ? l.length >= Number(studio.target) : !!studio.primario && attivi.length > 0 && attivi.every((s) => presente(misure(studio, s, ultima.id)[studio.primario])));
};
// perché la sequenza non si può ancora vedere; '' se si può
export const sequenzaChiusa = (studio) => {
    if (coperto(studio)) return 'Disponibile dopo l’apertura del cieco: la sequenza rivelerebbe il trattamento assegnato.';
    if (!concluso(studio)) return 'Disponibile raggiunta la numerosità prevista: prima, la composizione dei blocchi renderebbe prevedibili le assegnazioni successive (allocation concealment).';
    return '';
};
const figura = (studio, strati, altro) => ({ bracci: studio.gruppi.map((g) => g.nome), strati, aBlocchi: A_BLOCCHI.includes(impostazioni(studio).metodo), cluster: impostazioni(studio).metodo === 'cluster', ...altro });
// → { bracci: [nome], strati: [{ nome, blocchi: [[indice del braccio, -1 se il posto non è stato usato]] }], aBlocchi, cluster } o null
export const sequenzaAssegnata = (studio) => {
    if (!conCaso(studio) || !dentro(studio).length || sequenzaChiusa(studio)) return null;
    const { metodo } = impostazioni(studio), perStrato = new Map(), indice = new Map(studio.gruppi.map((g, i) => [g.id, i]));
    dentro(studio).forEach((s) => {
        if (metodo === 'cluster' && !nomeCluster(s)) return;
        const k = ['cluster', 'minimizzazione'].includes(metodo) ? '' : s.rnd.strato || ''; // nella minimizzazione i livelli servono solo a bilanciare: la sequenza è una
        if (!perStrato.has(k)) perStrato.set(k, new Map());
        perStrato.get(k).set(s.rnd.n, indice.get(s.gruppo));
    });
    const strati = [...perStrato].sort(([a], [b]) => a.localeCompare(b, 'it')).map(([nome, posti]) => {
        const n = Math.max(...posti.keys()), misureB = A_BLOCCHI.includes(metodo) ? blocchiDi(studio, nome, n).map((b) => b.length) : [n];
        let i = 0;
        return { nome, blocchi: misureB.map((k) => Array.from({ length: k }, () => { i += 1; return posti.get(i) ?? -1; })) };
    });
    return figura(studio, strati);
};
// Un esempio con i parametri del protocollo, per capire la tecnica prima di randomizzare: seme fisso, diverso da quello dello studio. Non per la minimizzazione, che dipende dalle covariate
const SEME_ESEMPIO = 'esempio-illustrativo';
export const sequenzaEsempio = (studio) => {
    const { metodo, seme } = impostazioni(studio);
    if (!conCaso(studio) || metodo === 'minimizzazione') return null;
    const finto = { ...studio, random: { ...studio.random, seme: seme === SEME_ESEMPIO ? 'esempio' : SEME_ESEMPIO } }, indice = new Map(studio.gruppi.map((g, i) => [g.id, i])), nomi = metodo === 'stratificata' ? ['Strato 1', 'Strato 2'] : [''];
    return figura(studio, nomi.map((nome) => { const b = blocchiDi(finto, nome, nomi.length > 1 ? 16 : 24).map((x) => x.map((g) => indice.get(g))); return { nome, blocchi: metodo === 'semplice' ? [b.flat()] : b }; }), { esempio: true });
};
