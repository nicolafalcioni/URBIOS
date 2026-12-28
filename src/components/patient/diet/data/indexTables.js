// Tabelle per gli indici nutrizionali (analysis/indices.js). Il database alimenti non contiene indice glicemico né ORAC:
// qui si assegnano per nome, con regole provate in ordine (vince la prima). Nome già passato da normName: minuscolo, senza accenti né virgole.
// Un alimento senza regola resta "senza dato": mai un valore inventato.

// ---------------------------------------------------------------- indice glicemico (glucosio = 100)
// 'm' = media misurata, tabella 1 di Atkinson, Foster-Powell, Brand-Miller, Diabetes Care 2008;31:2281 (doi 10.2337/dc08-1239)
// 's' = stima: alimento simile della stessa tabella, i valori che gli autori suggeriscono per i cibi poveri di carboidrati
//       (verdure 40, farinacei 70, latticini 30), o valori di raccolte secondarie dove le misure variano molto (farro 40–63, segale 50–65)
const GI_RULES = [
    // piatti composti e voci che confonderebbero le regole sotto
    [/^(ravioli|tortellini|lasagna)/, 49, 's'],
    [/^(pasta e fagioli|pasta (al|alla|alle|aglio|cacio|burro|integrale al))/, 49, 's'],
    [/^(pasta di semola integrale)/, 48, 'm'],
    [/^pasta di semola/, 49, 'm'],
    [/^pasta all uovo/, 49, 's'],
    [/^gnocchi/, 69, 's'],
    [/^polenta|^farina di mais/, 68, 's'],
    [/^pizza/, 75, 's'],
    [/^(riso soffiato|nuvole di gamberi)/, 87, 's'],
    [/^riso integrale/, 68, 'm'],
    [/^riso venere/, 68, 's'],
    [/^riso basmati/, 58, 's'],
    [/^riso (brillato)/, 73, 'm'],
    [/^(riso|risotto|farina di riso|pomodori al riso)/, 73, 's'],
    // cereali
    [/^farro/, 52, 's'],
    [/^couscous/, 65, 'm'],
    [/^(tabule)/, 65, 's'],
    [/^grano saraceno/, 49, 's'],
    [/^mais dolce/, 52, 'm'],
    [/^mais$/, 52, 's'],
    [/^miglio/, 67, 's'],
    [/^orzo/, 28, 'm'],
    [/^quinoa/, 53, 's'],
    [/^(fiocchi d avena|farina d avena)/, 55, 'm'],
    [/^muesli/, 57, 'm'],
    [/^corn flakes/, 81, 'm'],
    [/^pane di segale/, 58, 's'],
    [/^pane (di tipo integrale)/, 74, 'm'],
    [/^pane (di tipo semintegrale)/, 74, 's'],
    [/^pane azzimo/, 70, 'm'],
    [/^pane (bianco|formato rosetta)/, 75, 'm'],
    [/^(pane|panini|pangrattato|panino|hamburger fast|cheese burger)/, 75, 's'],
    [/^(crackers|fette biscottate|grissini|biscotti|cornetti|croissants|farina di (frumento|segale)|semola|savoiardi|merendine|crostata|torta|pan di spagna|panettone|wafer|baba|cannoli|pastiera)/, 70, 's'],
    // legumi
    [/^(ceci|hummus|falafel)/, 28, 'm'],
    [/^lenticchie/, 32, 'm'],
    [/^fagiolini/, 40, 's'],
    [/^fagioli/, 24, 's'],
    [/^(soia bevanda)/, 34, 'm'],
    [/^(soia yogurt)/, 34, 's'],
    [/^(soia secca|farina di soia)/, 16, 'm'],
    // patate e verdure
    [/^patatine fritte confezionate/, 56, 'm'],
    [/^(patate fritte|patatine fritte)/, 63, 'm'],
    [/^patate/, 78, 'm'],
    [/^(gateau|fecola di patate)/, 78, 's'],
    [/^carote/, 39, 'm'],
    [/^zucca/, 64, 'm'],
    [/^(minestrone cotto|minestre in scatola)/, 48, 's'],
    // frutta
    [/^mele (cotogne|disidratate)/, 36, 's'],
    [/^mele fresche/, 36, 'm'],
    [/^arance.*succo/, 50, 'm'],
    [/^(arance)/, 43, 'm'],
    [/^(clementine|mandaranci|mandarini|pompelmo|limoni)/, 43, 's'],
    [/^banane/, 51, 'm'],
    [/^ananas/, 59, 'm'],
    [/^mango/, 51, 'm'],
    [/^cocomero/, 76, 'm'],
    [/^datteri/, 42, 'm'],
    [/^pesche sciroppate/, 43, 'm'],
    [/^(pesche|peschenoci)/, 43, 's'],
    [/^pere (?!candite)/, 38, 's'],
    [/^uva succo/, 50, 's'],
    [/^uva/, 53, 's'],
    [/^kiwi/, 53, 's'],
    [/^(fragole|lamponi|mora di rovo|mirtilli|ribes)/, 40, 's'],
    [/^(ciliege|amarene) fresche/, 22, 's'],
    [/^prugne/, 39, 's'],
    [/^albicocche/, 34, 's'],
    [/^(succo di frutta)/, 50, 's'],
    [/^castagn|^farina di castagne/, 54, 's'],
    // latte, dolci, bevande
    [/^latte di vacca (pastorizzato|uht) intero/, 39, 'm'],
    [/^latte di vacca pastorizzato scremato/, 37, 'm'],
    [/^latte di vacca condensato/, 65, 's'],
    [/^(latte|crema di latte|panna)/, 38, 's'],
    [/^yogurt.*(frutta|aromatizzato)/, 41, 'm'],
    [/^yogurt/, 30, 's'],
    [/^gelato confezionato/, 51, 'm'],
    [/^(marmellata)/, 49, 'm'],
    [/^miele/, 61, 'm'],
    [/^zucchero/, 65, 'm'],
    [/^(caramelle|canditi|gomme|torrone|lenti colorate)/, 65, 's'],
    [/^(cioccolato|crema di nocciole)/, 40, 'm'],
    [/^(aranciata|bevanda tipo cola)/, 59, 'm'],
    [/^pop corn/, 65, 'm'],
];
const GI_CATEGORY = { 'Verdure e ortaggi': [40, 's'], 'Formaggi e latticini': [30, 's'] };

export const giOf = (name, category) => {
    const r = GI_RULES.find(([re]) => re.test(name));
    if (r) return { value: r[1], measured: r[2] === 'm' };
    const c = GI_CATEGORY[category];
    return c ? { value: c[0], measured: false } : null;
};

// ---------------------------------------------------------------- ORAC totale (μmol TE per 100 g)
// USDA, Oxygen Radical Absorbance Capacity (ORAC) of Selected Foods, 2007 (pubblico dominio). Nel 2012 l'USDA ha ritirato la
// tabella dal sito: la capacità antiossidante in provetta non predice effetti sulla salute. Qui resta un dato descrittivo.
const ORAC_RULES = [
    [/^mele disidratate/, 6681], [/deliziose/, 4275], [/granny smith/, 3898], [/^mele fresche golden/, 2670], [/^mele fresche senza buccia/, 2573], [/^mele fresche/, 3082],
    [/^albicocche fresche/, 1115], [/^carciof/, 6552], [/^asparagi.*cotti/, 1644], [/^asparagi/, 2150], [/^avocado/, 1933], [/^banane/, 879], [/^basilico/, 4805],
    [/^fagioli\b.*(cotti|scatola)/, 904], [/^fagioli dall occhio secchi/, 4343], [/^fagioli borlotti secchi/, 7779], [/^fagiolini freschi/, 759],
    [/^barbabietole rosse crude/, 1767], [/^mora di rovo/, 5347], [/^mirtilli/, 6552], [/^pane di segale/, 1963], [/^pane di tipo integrale/, 1421],
    [/^broccoletti di rapa cotti/, 1552], [/^broccoletti di rapa crudi/, 3083], [/^broccolo a testa cotto/, 2386], [/^broccolo a testa crudo/, 1362],
    [/^cavolo cappuccio rosso/, 2252], [/^cavolo cappuccio verde crudo/, 508], [/^cavolo verza cotto/, 2050], [/^cioccolato al latte/, 7528], [/^cioccolato fondente/, 20823],
    [/^carote cotte/, 317], [/^carote/, 666], [/^cavolfiore cotto/, 620], [/^cavolfiore crudo/, 829], [/^sedano crudo/, 497], [/^(fiocchi d avena)/, 1708], [/^corn flakes/, 2359],
    [/^ciliege fresche/, 3365], [/^ceci secchi$/, 847], [/^cacao amaro/, 80933], [/^mais dolce/, 413], [/^cetrioli/, 214], [/^ribes/, 3387], [/^datteri/, 3895],
    [/^melanzane crude/, 933], [/^melanzane cotte/, 245], [/^finocchi crudi/, 3383], [/^aglio/, 5346], [/^pompelmo/, 1548], [/^uva bianca/, 1118], [/^uva (nera|fresca)/, 1260], [/^uva secca/, 3037],
    [/^guava/, 1990], [/^kiwi/, 882], [/^porri crudi/, 490], [/^limoni succo/, 1225], [/^lenticchie secche$/, 7282], [/^lattuga a cappuccio/, 1423], [/^lattug/, 1447],
    [/^mango/, 1002], [/^melone d inverno/, 241], [/^melone/, 315], [/^peschenoci/, 750], [/^mandorle/, 4454], [/^anacardi/, 1948], [/^nocciole/, 9645], [/^macadamia/, 1695], [/^noci pecan/, 17940], [/^pinoli/, 7983], [/^noci/, 13541],
    [/^olio di arachide/, 106], [/^olio di oliva extra/, 1150], [/^cipolle crude/, 1034], [/^arance.*succo/, 726], [/^arance/, 1819], [/^prezzemolo/, 1301],
    [/^pesche fresche/, 1814], [/^pesche sciroppate/, 436], [/^burro d arachidi/, 3432], [/^pere fresche/, 2941], [/^piselli (surgelati|freschi$)/, 600], [/^piselli secchi/, 524], [/^menta/, 13978],
    [/^peperoni.*verdi crudi/, 923], [/^peperoni gialli crudi/, 965], [/^peperoni.*rossi.*crudi|^peperoni crudi/, 791], [/^peperoni.*cotti/, 847], [/^ananas fresco/, 385],
    [/^prugne secche/, 6552], [/^prugne/, 6259], [/^patate cotte arrosto/, 1138], [/^patate.*crude/, 1058], [/^zucca gialla/, 483], [/^ravanelli/, 1736], [/^lamponi/, 4882], [/^rughetta/, 1904], [/^salvia/, 32004],
    [/^soia secca/, 5764], [/^germogli di soia/, 962], [/^pepe nero/, 27618], [/^spinaci crudi/, 1515], [/^spinaci surgelati/, 1687], [/^zucchine.*(crude|chiare$)/, 180], [/^fragole/, 3577],
    [/^(clementine|mandaranci|mandarini)/, 1620], [/^pomodori (succo)/, 486], [/^pomodori passata/, 694], [/^(pomodori pelati|sugo di pomodoro)/, 406], [/^pomodori san marzano/, 546], [/^pomodor(i|ini).*freschi/, 367], [/^cocomero/, 142],
    [/vino da pasto rosso/, 3873], [/vino da pasto bianco/, 392],
];
export const oracOf = (name) => ORAC_RULES.find(([re]) => re.test(name))?.[1] ?? null;

// ---------------------------------------------------------------- gruppi dell'indice di adeguatezza mediterranea
// Alberti-Fidanza: pane, cereali, legumi, patate, verdure, frutta (con la frutta secca), pesce, oli vegetali, vino
// contro latte, formaggi, carne, uova, grassi animali, dolci e bibite. null = non classificabile (piatti misti, salse, birra e liquori).
const SWEET = /^(biscotti|cornetti|croissants|zucchero|miele|marmellata|aranciata|bevanda tipo cola|cannoli|pan di spagna|pastiera|torta|.*candit[ei]|frutta mista caramellata|gelato|pasta di mandorle)/;
const MED_DISH = /^(pizza napoletana|sugo di pomodoro|pesto|pasta (al sugo|al pesto|aglio|e fagioli|alle vongole|integrale al sugo)|riso al sugo|polenta al sugo|gnocchi al (sugo|pesto)|trota al forno|merluzzo in umido|alici|spigola|sogliola|carciofi alla romana|pomodori al riso|castagnaccio|zucchine grigliate|falafel|hummus|tabule)/;
const MEAT_DISH = /^(brasato|ragu|spezzatino|scaloppina|frittata|kebab|besciamella)/;
const MED_CAT = new Set(['Cereali e derivati', 'Legumi', 'Verdure e ortaggi', 'Frutta', 'Frutta secca a guscio e semi oleaginosi', 'Prodotti della pesca']);
const OTHER_CAT = new Set(['Latte e yogurt', 'Formaggi e latticini', 'Uova', 'Carni fresche', 'Carni trasformate e conservate', 'Frattaglie', 'Fast-food a base di carne', 'Dolci']);
export const maiGroupOf = (name, category) => {
    if (SWEET.test(name) || MEAT_DISH.test(name)) return 'other';
    if (MED_DISH.test(name) || /vino da pasto|spumante/.test(name)) return 'med';
    if (category === 'Oli e grassi') return /^(burro$|lardo|sego|strutto|margarina)/.test(name) ? 'other' : /fegato/.test(name) ? null : 'med';
    if (/^soia (bevanda|yogurt)|^pop corn|^fecola/.test(name)) return 'med';
    return MED_CAT.has(category) ? 'med' : OTHER_CAT.has(category) ? 'other' : null;
};

// ---------------------------------------------------------------- indice infiammatorio
// Parametri del Dietary Inflammatory Index (Shivappa 2014, doi 10.1017/S1368980013002115): effetto, media mondiale, deviazione standard.
// Solo i 15 riletti in una tabella pubblicata ad accesso aperto (doi 10.1038/s41598-026-35645-9); gli altri 30 non si stimano.
export const INFLAMMATION = [
    { k: 'kcal', label: 'Energia', effect: 0.18, mean: 2056, sd: 338 },
    { k: 'proteins', label: 'Proteine', effect: 0.021, mean: 79.4, sd: 13.9 },
    { k: 'available_carbohydrates', label: 'Carboidrati', effect: 0.097, mean: 272.2, sd: 40 },
    { k: 'total_fiber', label: 'Fibre', effect: -0.663, mean: 18.8, sd: 4.9, zeroIn: 'animal' },
    { k: 'lipids', label: 'Grassi totali', effect: 0.298, mean: 71.4, sd: 19.4 },
    { k: 'cholesterol', label: 'Colesterolo', effect: 0.11, mean: 279.4, sd: 51.2, zeroIn: 'plant' },
    { k: 'sfa', label: 'Grassi saturi', effect: 0.373, mean: 28.6, sd: 8 },
    { k: 'n3', label: 'Omega-3', effect: -0.436, mean: 1.06, sd: 1.06 },
    { k: 'n6', label: 'Omega-6', effect: -0.159, mean: 10.8, sd: 7.5 },
    { k: 'vitamin_a_retinol_equivalent', label: 'Vitamina A', effect: -0.401, mean: 983.9, sd: 518.6 },
    { k: 'vitamin_c', label: 'Vitamina C', effect: -0.424, mean: 118.2, sd: 43.46, zeroIn: 'animal' },
    { k: 'vitamin_d', label: 'Vitamina D', effect: -0.446, mean: 6.26, sd: 2.21, zeroIn: 'plant' },
    { k: 'vitamin_e', label: 'Vitamina E', effect: -0.419, mean: 8.73, sd: 1.49 },
    { k: 'iron', label: 'Ferro', effect: 0.032, mean: 13.35, sd: 3.71 },
    { k: 'niacin', label: 'Niacina', effect: -0.246, mean: 25.9, sd: 11.77 },
];
export const DII_TOTAL = 45;

// ---------------------------------------------------------------- varietà nutraceutica (conteggio di URBIOS, non un indice pubblicato)
export const FAMILIES = [
    { label: 'Olio extravergine', short: 'Olio evo', icon: 'drop', why: 'polifenoli dell’oliva', re: /^olio di oliva extra/ },
    { label: 'Pesce azzurro e salmone', short: 'Pesce', icon: 'fish', why: 'omega-3 EPA e DHA', re: /^(salmone|sgombro|sard|acciuga|alici|aringa|tonno)/ },
    { label: 'Frutta secca a guscio', short: 'Noci', icon: 'acorn', why: 'grassi insaturi e fitosteroli', re: /^(noci|nocciole|mandorle|pistacchi|anacardi|macadamia|pinoli)/ },
    { label: 'Legumi', short: 'Legumi', icon: 'pod', why: 'fibre e isoflavoni', re: /^(ceci|fagioli\b|lenticchie|fave|piselli|lupini|soia (secca|bevanda|yogurt)|hummus|falafel|pasta e fagioli)/ },
    { label: 'Cavoli e broccoli', short: 'Cavoli', icon: 'tree', why: 'glucosinolati', re: /^(cavol|broccol|cime|rughetta|rape|ravanelli)/ },
    { label: 'Aglio, cipolla e porri', short: 'Cipolla', icon: 'onion', why: 'composti solforati', re: /^(aglio|cipoll|porri)/ },
    { label: 'Frutti rossi e uva nera', short: 'Frutti rossi', icon: 'cherries', why: 'antociani', re: /^(mirtilli|lamponi|mora|ribes|fragole|ciliege fresche|amarene|melagrane|uva nera)/ },
    { label: 'Agrumi', short: 'Agrumi', icon: 'orange-slice', why: 'flavanoni', re: /^(aranc[ei] |clementine|limoni|mandar|pompelmo)/ },
    { label: 'Verdure a foglia', short: 'Foglie verdi', icon: 'leaf', why: 'luteina e folati', re: /^(spinaci|bieta|cicoria|lattug|radicchio|indivia|scarola|agretti|tarassaco|foglie)/ },
    { label: 'Pomodoro', short: 'Pomodoro', icon: 'tomato', why: 'licopene', re: /^pomodor|sugo di pomodoro/ },
    { label: 'Cereali integrali e in chicco', short: 'Integrali', icon: 'grains', why: 'fibre e beta-glucani', re: /^(farro|orzo|avena|quinoa|grano saraceno|miglio|fiocchi d avena|farina d avena|(?!biscotti|crackers).*\bintegral[ei])/ },
    { label: 'Tè e cacao', short: 'Tè e cacao', icon: 'tea-bag', why: 'flavanoli', re: /^(te foglie|cacao|cioccolato fondente)/ },
];
