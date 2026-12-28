// Gli altri movimenti in 3D (src/esercizi3d/nomi.js) come voci di catalogo: gruppo, tipo, attrezzo e sottomuscoli.
// I muscoli e quanto lavorano li dice la raccolta (`indice.js`), per gruppi; quale parte del muscolo lavora di più lo dicono le regole qui sotto,
// le stesse usate a mano per il catalogo principale (`sottomuscoli.js`). Quando una regola non basta c'è `A_MANO`.
import { INDICE } from '../../../../esercizi3d/indice.js';
import { NOMI } from '../../../../esercizi3d/nomi.js';

const CARDIO = /(^|-)(run|running|sprint|bounds?|hiking|ride|cycling|bike|trainer|climber|versaclimber|rowing|erg|ropes|sled|boxing|swim|hill)(-|$)/;
const MOBILITA = /stretch|hip-switches|mermaid|range|flexion-test|thomas-test|foam-roller|open-book|cat-camel|thoracic|rock-backs|press-up|hip-flexor|dorsiflexion|leg-swings|balance$|balance-reach|knee-hugs|circles|chin-tuck|lateral-neck|pelvic-tilt|shoulder-rolls|heel-and-toe|pass-throughs|dislocates|hamstring-sweeps|hinge-drill|squat-to-stand|jefferson/;
const SALTI = /jump|(^|-)hops?(-|$)|bound|jack$|landing|plyometric/;
const OLIMPICI = /clean|snatch(?!-grip-dead)|jerk|push-press|high-pull|medicine-ball/;
const FUNZIONALI = /carry|crawl|burpee|thrusts$|devil|man-maker|get-up|windmill|wall-ball|thruster|chopper|chop$|pallof|plank|dead-bug|bird-dog|hollow|body-saw|step-up|halo|renegade|(torso|russian|with)-twist|hold|hang$|suspension|clamshell|monster|hydrants|balance|squat-to-calf|pinch/;
const ISOLATI = /curl|extension|fly|raise|calf|kickback|abduction|adductor|pullover|skullcrusher|shrug|face-pull|rotation|supination|pushdown|push-downs|tate|crunch|side-bend|scarecrow|pump|lowers|roller|wrist|sweep|rear-delt|^neck|sissy|hip-extension|supermans?|leg-raise|sit-?up|v-up|side-bend|cuban|anti-gravity/;
const PESANTI = /^barbell|deadlift|rack-pull|squat$|pull-ups?$|pistol|bench-press|military|z-press|behind-the-neck|bradford|floor-press|nordic|dragon-flag|muscle-up|dips$|hanging-knee|pendlay|yates|l-sit|toes-to-bar/;

const INCLINATA = /incline|low-to-high|landmine-press|bradford|suspension-inverted-shoulder/, DECLINATA = /decline|high-to-low|dips|suspension-clock/;
const petto = (id) => (/push-up/.test(id) ? /decline|feet-elevated/.test(id) ? 'alto' : /incline|elevated/.test(id) ? 'basso' : 'medio' : INCLINATA.test(id) ? 'alto' : DECLINATA.test(id) || /pullover/.test(id) ? 'basso' : 'medio');
const TIRATA = /row|pull|chin|hang|lat-/, SPINTA = /press|push|dip|fly|bench/;
const GINOCCHIO = /squat|lunge|step|press|wall-sit|thruster|sit$|pistol|run|jump|hop|ride|cycling|bike|climb|sprint|skater|sled/;

// muscolo della raccolta → [sottomuscolo, di quanti gradini lavora meno del muscolo intero]
const PARTI = {
    Chest: (id) => ({ alto: [['Petto alto', 0], ['Petto medio', 2]], basso: [['Petto basso', 0], ['Petto medio', 1]], medio: [['Petto medio', 0], ['Petto basso', 1], ['Petto alto', 2]] })[petto(id)],
    'Front Delts': () => [['Spalle davanti', 0]], 'Side Delts': () => [['Spalle di lato', 0]], 'Rear Delts': () => [['Spalle dietro', 0]],
    Lats: () => [['Gran dorsale', 0]], 'Upper Back': () => [['Schiena alta', 0]], 'Lower Back': () => [['Lombari', 0]],
    Traps: (id) => (/shrug|upright|carry|deadlift|rack-pull|clean|snatch|high-pull|jerk|neck|get-up|halo/.test(id) ? [['Trapezio alto', 0], ['Trapezio medio e basso', 2]] : /press|lateral|front-raise|overhead/.test(id) ? [['Trapezio alto', 0], ['Trapezio medio e basso', 0]] : [['Trapezio medio e basso', 0], ['Trapezio alto', 2]]),
    Biceps: (id) => (/hammer|reverse|zottman/.test(id) ? [['Brachiale', 0], ['Bicipite capo lungo', 1], ['Bicipite capo breve', 2]]
        : /incline-curl|drag|bayesian|close-grip/.test(id) ? [['Bicipite capo lungo', 0], ['Bicipite capo breve', 1], ['Brachiale', 2]]
        : /preacher|spider|wide-grip-barbell|goblet-curl|inverted-biceps/.test(id) ? [['Bicipite capo breve', 0], ['Bicipite capo lungo', 1], ['Brachiale', 1]]
        : TIRATA.test(id) ? [['Bicipite capo lungo', 0], ['Bicipite capo breve', 0], ['Brachiale', 0]] : [['Bicipite capo lungo', 0], ['Bicipite capo breve', 0], ['Brachiale', 2]]),
    Triceps: (id) => (/overhead.*(tricep|extension)|tricep.*overhead|overhead-cable|skullcrusher|single-arm-tricep-extension/.test(id) ? [['Tricipite capo lungo', 0], ['Tricipite capo laterale', 1], ['Tricipite capo mediale', 1]]
        : /kickback/.test(id) ? [['Tricipite capo laterale', 0], ['Tricipite capo lungo', 0], ['Tricipite capo mediale', 1]]
        : /reverse-grip-tricep/.test(id) ? [['Tricipite capo mediale', 0], ['Tricipite capo laterale', 1], ['Tricipite capo lungo', 2]]
        : /pullover/.test(id) ? [['Tricipite capo lungo', 0]] : [['Tricipite capo laterale', 0], ['Tricipite capo mediale', 0], ['Tricipite capo lungo', 1]]),
    Forearms: (id) => (/hammer|reverse|zottman|pronation|wrist-extens/.test(id) ? [['Brachioradiale', 0], ['Muscoli della presa', 1]] : [['Muscoli della presa', 0], ['Brachioradiale', 2]]),
    Core: (id) => (/crunch|sit-?up/.test(id) ? [['Addome alto', 0], ['Addome basso', 2], ['Addome profondo', 3]]
        : /leg-raise|knee-raise|toes-to-bar|v-up|dragon|knee-tuck|pike$|atomic|mountain|l-sit|tuck/.test(id) ? [['Addome basso', 0], ['Addome alto', 2], ['Addome profondo', 2]]
        : [['Addome profondo', 0], ['Addome alto', 2], ['Addome basso', 3]]),
    Obliques: () => [['Obliqui', 0]],
    Quads: (id) => (/leg-extension|sissy|knee-flexion/.test(id) ? [['Retto femorale', 0], ['Vasto laterale', 0], ['Vasto mediale', 0]] : [['Vasto laterale', 0], ['Vasto mediale', 0], ['Retto femorale', 2]]),
    Glutes: () => [['Grande gluteo', 0]], Abductors: () => [['Gluteo medio', 0]], Adductors: () => [['Adduttori', 0]],
    Hamstrings: (id) => (GINOCCHIO.test(id) ? [['Bicipite femorale', 0], ['Femorali interni', 1]] : [['Bicipite femorale', 0], ['Femorali interni', 0]]),
    Calves: (id) => (/bent-knee|^seated/.test(id) ? [['Soleo', 0], ['Gastrocnemio', 3]] : /calf|jump|hop|pogo|sprint|run|bound/.test(id) ? [['Gastrocnemio', 0], ['Soleo', 2]] : [['Soleo', 0], ['Gastrocnemio', 1]]),
    'Hip Flexors': () => [['Flessori dell’anca', 0]], Tibialis: () => [['Tibiale anteriore', 0]], Neck: () => [['Collo', 0]],
};
const GRADI = [1, .75, .5, .25];
// quota della raccolta (0-1, sul più alto dell'esercizio) → gradino: tarata sugli 84 movimenti già indicati a mano
const gradino = (q) => (q > .95 ? 0 : q >= .45 ? 2 : 3);
const A_MANO = {
    'standing-calf-raise-machine-shrug': { 'Trapezio alto': 1, 'Muscoli della presa': .5, 'Schiena alta': .25 },
};
const sottoDi = (id) => {
    if (A_MANO[id]) return A_MANO[id];
    const { muscoli } = INDICE[id], max = Math.max(...muscoli.map(([, q]) => q)), out = {};
    for (const [m, q] of muscoli) for (const [s, giu] of PARTI[m](id)) { const p = GRADI[gradino(q / max) + giu]; if (p) out[s] = Math.max(out[s] || 0, p); }
    return out;
};

const GRUPPO = {
    Chest: 'Petto', Lats: 'Dorso', 'Upper Back': 'Dorso', 'Lower Back': 'Dorso', 'Front Delts': 'Spalle', 'Side Delts': 'Spalle', 'Rear Delts': 'Spalle', Traps: 'Spalle', Neck: 'Spalle', Biceps: 'Braccia', Triceps: 'Braccia', Forearms: 'Braccia',
    Core: 'Addome', Obliques: 'Addome', 'Hip Flexors': 'Addome', Glutes: 'Glutei', Quads: 'Gambe', Hamstrings: 'Gambe', Adductors: 'Gambe', Abductors: 'Glutei', Calves: 'Gambe', Tibialis: 'Gambe',
};
const TIPO_A_MANO = { 'incline-dumbbell-fly-with-twist': 'Isolamento', 'single-leg-bound': 'Cardio', 'high-knees-running': 'Cardio' };
const tipoDi = (id) => {
    if (TIPO_A_MANO[id]) return TIPO_A_MANO[id];
    if (MOBILITA.test(id)) return 'Mobilità';
    if (/plyometric|depth-jump/.test(id)) return 'Pliometria';
    if (CARDIO.test(id) && !/^suspension|-bound$/.test(id)) return 'Cardio';
    if (SALTI.test(id)) return 'Pliometria';
    if (OLIMPICI.test(id)) return 'Potenza';
    if (/push-up/.test(id) && !/suspension/.test(id)) return 'Corpo libero';
    if (/suspension/.test(id)) return ISOLATI.test(id) ? 'Isolamento' : 'Funzionale';
    if (FUNZIONALI.test(id) && !/wrist|calf-press/.test(id)) return 'Funzionale';
    if (ISOLATI.test(id)) return 'Isolamento';
    return PESANTI.test(id) ? 'Forza' : 'Ipertrofia';
};
// l'attrezzo si legge nel nome; quando non c'è scritto, dagli oggetti che si vedono nel movimento
const ATTREZZO = [
    ['Cinghie da sospensione', /suspension/],
    ['Macchine cardio', /ride$|cycling|bike|trainer|stair-climber|versaclimber|rowing|ski-erg/],
    ['Kettlebell', /kettlebell/], ['Manubri', /dumbbell|zottman|tate-press|cross-body-hammer|alternating-hammer|goblet-squat|man-maker|devil-press|dead-bug-weighted|loaded-wrist|controlled-forearm/],
    ['Cavi', /cable|bayesian|tricep-pushdown|lat-pulldown|straight-bar-bench|high-to-low/],
    ['Macchina', /machine|smith|lever|hammer-strength|selectorized|leg-press|calf-press|hack-squat|pendulum|hamstring-curl|captains-chair/],
    ['Elastici', /band|pallof/],
    ['Bilanciere', /barbell|trap-bar|ez-bar|landmine|meadows|deadlift|rack-pull|zercher|jm-press|z-press|behind-the-neck|bradford|pendlay|yates|seal-row|chest-supported-t-bar|pause-squat|power-clean|hang-clean|jerk|snatch|b-stance-hip|overhead-hold|cuban|spider-curl|front-raise-and/],
    ['Piccoli attrezzi', /plate|belt|backpack|towel|ball|roller|broomstick|slider|sled|ropes|foam|weighted|walking-lunge-with-twist/],
];
const ATTREZZO_A_MANO = {
    'nordic-hamstring-curl': 'Corpo libero', 'bodyweight-deadlift': 'Corpo libero', 'bodyweight-spinal-jefferson-curl': 'Corpo libero', 'single-legged-romanian-deadlifts': 'Corpo libero', 'romanian-deadlift-hamstring-sweeps': 'Corpo libero',
    'barbell-hack-squat': 'Bilanciere', 'inverted-row': 'Corpo libero', 'machine-goblet-sissy-squat': 'Macchina', 'machine-45-degree-back-extension': 'Corpo libero', 'towel-isometric-curls': 'Piccoli attrezzi',
};
const attrezzoDi = (id) => {
    if (ATTREZZO_A_MANO[id]) return ATTREZZO_A_MANO[id];
    const dal = ATTREZZO.find(([, re]) => re.test(id));
    if (dal) return dal[0];
    const [, ...cose] = INDICE[id].file.m, ha = (re) => cose.some((n) => re.test(n));
    return ha(/kettlebell/) ? 'Kettlebell' : ha(/dumbbell/) ? 'Manubri' : ha(/^(bar|bar-|ez|trapbar)/) ? 'Bilanciere' : 'Corpo libero';
};

const GRUPPO_A_MANO = [[/^(burpee|squat-thrusts|devil-press|man-maker|.*get-up|.*windmill|wall-ball|bear-crawl|.*carry|suspension-burpee)$/, 'Funzionale']];
export const RACCOLTA = Object.entries(NOMI).map(([id, name]) => {
    const { muscoli } = INDICE[id], type = tipoDi(id), primo = [...muscoli].sort((a, b) => b[1] - a[1])[0][0];
    return {
        name, id, type, attrezzo: attrezzoDi(id), aliases: [], en: id.replace(/-/g, ' '),
        group: type === 'Cardio' ? 'Cardio' : type === 'Mobilità' ? 'Mobilità' : ['Potenza', 'Pliometria'].includes(type) && !/push-up/.test(id) ? 'Funzionale' : GRUPPO_A_MANO.find(([re]) => re.test(id))?.[1] || GRUPPO[primo],
        sotto: sottoDi(id),
    };
});
