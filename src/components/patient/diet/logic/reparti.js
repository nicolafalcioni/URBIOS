// Reparti del supermercato, nell'ordine in cui si incontrano. Puro: lo usano le stampe e l'app del paziente.
export const REPARTI = ['Ortofrutta', 'Pane e forno', 'Macelleria', 'Salumi', 'Pescheria', 'Latte, uova e formaggi', 'Pasta, riso e cereali', 'Legumi e frutta secca', 'Olio e condimenti', 'Dolci e colazione', 'Surgelati', 'Bevande', 'Altro'];
const [ORTO, PANE, CARNE, SALUMI, PESCE, LATTE, PASTA, LEGUMI, CONDI, DOLCI, GELO, BERE, ALTRO] = REPARTI;

// categorie del database alimenti che bastano da sole; le altre (cereali, prodotti vari, ricette, etnici) si leggono dal nome
const CATEGORIE = {
    'Verdure e ortaggi': ORTO, Frutta: ORTO,
    'Carni fresche': CARNE, Frattaglie: CARNE, 'Carni trasformate e conservate': SALUMI,
    'Prodotti della pesca': PESCE,
    'Latte e yogurt': LATTE, 'Formaggi e latticini': LATTE, Uova: LATTE,
    Legumi: LEGUMI, 'Frutta secca a guscio e semi oleaginosi': LEGUMI,
    'Oli e grassi': CONDI, Dolci: DOLCI, 'Bevande alcoliche': BERE,
};

// eccezioni che valgono più della categoria (nomi senza accenti, minuscoli; la prima che vale decide)
const ECCEZIONI = [
    [ALTRO, /liofilizzat|^patatine.*busta/],
    [LATTE, /^soia, yogurt/],
    [GELO, /surgelat|\bgelato|sorbetto|ghiacciol/],
    // piatti pronti
    [ALTRO, /^(pasta|riso|gnocchi|ravioli|polenta)( integrale)? (e |al |alla |alle |burro|cacio|aglio|cantonese)/],
    [BERE, /\bsucco\b|^spremuta|, bevanda$/],
    [CONDI, /^olive?\b|^pomodor.*(passata|pelati|conserva|concentrato)|^passata\b|^pepe\b/],
    [DOLCI, /sciroppat|candit|^pasta di mandorle|^burro d.arachidi/],
    [LEGUMI, /(albicocche|fichi|mele|pesche|prugne|uva|datteri).*(secc|disidratat|mandorlat)|^datteri/],
    [PASTA, /^farina\b/],
    [ORTO, /^fagiolini|^(piselli|fave), fresc|^cocco, fresco/],
    [LATTE, /^burro\b/],
    [CARNE, /^salsiccia.*fresca/],
];

// quando la categoria non c'è (o non basta): conta soprattutto l'inizio del nome
const PAROLE = [
    [ALTRO, /^(riso|pasta) (cantonese|e fagioli)|^(frittata|brasato|parmigiana|gateau|lasagn|besciamella|nachos|kebab|falafel|sarmale|involtini|nuvole di|ravioli al vapore|spaghetti fritti|pollo (all.ananas|alle mandorle)|maiale in|gamberetti con|frutta mista caramellata|hummus|tabule|minestr(a|e)\b|cheese ?burger|hamburger.*fast|chicken nuggets|panino\b.*fast|patatine.*fast)|detersiv|sapone|shampoo|carta (igienica|forno|da cucina)|dentifricio|spugn/],
    [CONDI, /^(sugo|ragu|pesto|maionese|ketchup|senape|salsa|soia, salsa|aceto|sale\b|dad[oi]\b|olio|oli+\b|margarina|lardo|sego|strutto|origano|cannella|curry|curcuma|zafferano|noce moscata|paprika|spezie|capperi|sottacet)/],
    [DOLCI, /^(biscott|fette biscottate|pancake|cornett|croissant|brioche|corn ?flakes|fiocchi d.avena|muesli|cereali|bastoncini di crusca|riso, soffiato|zucchero|miele|marmellata|confettura|cioccolat|cacao|crema di nocciole|caramell|torron|lenti colorate|gomme|merendin|barretta|wafer|savoiardi|panettone|pandoro|colomba|torta|crostata|baba|cannoli|pan di spagna|pastiera|castagnaccio|budino|dolcificante|te\b|the\b|tisana|camomilla|caffe|orzo solubile|pappa reale)/],
    [BERE, /^(acqua|aranciata|bevanda|bibita|cola\b|vino|birra|spumante|prosecco|liquore|latte di (soia|riso|avena|mandorla|cocco))/],
    [PANE, /^(pane|pangrattato|panin|piadin|pizz|focacci|crackers?|grissini|taralli|friselle|gallette|tigell|lievito|pop ?corn)/],
    [PASTA, /^(pasta|spaghetti|penne|fusilli|rigatoni|lasagne|riso|farro|orzo|frumento|couscous|cous cous|grano|mais|polenta|miglio|quinoa|avena|amaranto|bulgur|crusca|germe|farina|semola|amido|fecola|gnocchi|ravioli|tortellin)/],
    [LEGUMI, /^(legumi|ceci|fagioli|fave|lenticchie|lupini|piselli|soia|cicerchie|arachidi|carrube|castagne|mandorle|nocciole|noci|pinoli|pistacchi|anacardi|macadamia|cocco|semi di|frutta secca|sesamo)/],
    [SALUMI, /^(bresaola|capocollo|ciccioli|coppa|cotechino|mortadella|pancetta|prosciutto|salame|salami|salsiccia|soppressata|speck|w[uü]rstel|zampone|carne bovina|pate|affettat|guanciale)/],
    [CARNE, /^(spezzatino|scaloppin|bovino|vitell|manzo|bufalo|cavallo|agnell|capra|capretto|pecora|maiale|suino|anatra|faraona|gallina|oca|pollo|tacchino|coniglio|cervo|daino|cinghiale|fagiano|piccione|quaglia|struzzo|lumaca|rana|animelle|cervello|coratella|cuore di|fegato di (?!merluzzo)|lingua|milza|polmone|rene|trippa|hamburger|macinat|carne|bistecca|fesa|petto di|arista|lonza)/],
    [CONDI, /^fegato di merluzzo/],
    [PESCE, /^(acciug|alic|anguilla|capitone|aringa|boga|carpa|cefalo|bottarga|cernia|coregone|corvina|dentice|halibut|lattarini|luccio|melu|merluzzo|nasello|baccala|stoccafisso|mormora|occhiata|orata|pagello|palombo|pesce|razza|rombo|salmone|salpa|sarago|sard|scorfano|sgombro|sogliola|spigola|branzino|platessa|storione|caviale|tinca|tonno|triglia|trota|suro|calamar|totan|cozz|ostric|polpo|seppi|vongol|aragosta|astice|gamber|scampi|granchio|surimi)/],
    [LATTE, /^(latte|crema di latte|panna|yogurt|kefir|formagg|brie|burrin|butirro|caciocavallo|cacioricotta|caciott|camembert|cheddar|crescenza|dolce verde|edam|emmenthal|feta|fior di latte|fontina|gorgonzola|grana|groviera|italico|latteria|mascarpone|mozzarella|parmigiano|pecorino|provol|ricotta|robiola|scamorza|stracchino|taleggio|asiago|burrata|fiocchi|skyr|uov|albume|tuorlo)/],
    [ORTO, /^(aglio|agretti|asparag|barbabietol|bieta|broccol|carciof|cardi|carot|cavol|verza|cetriol|cicoria|cipoll|finocch|fiori di zucca|foglie di rapa|germogli|indivia|lattug|lattughino|radicchio|rughetta|rucola|scarola|tarassaco|melanzan|peperon|porr|rape|ravanell|sedano|spinac|zucc(a|hin)|funghi|tartufo|patat|topinambur|pomodor|basilico|menta|prezzemolo|rosmarino|salvia|zenzero|vegetali|minestrone|verdur|insalat|frutt|albicoc|cocomero|anguria|fich|loti|kaki|cachi|melagran|mel[ae]\b|melone|nespol|per[ae]\b|pesc(a|he)|prugn|susin|uva|ananas|anona|avocado|babaco|banan|feijoa|guava|kiwi|litchi|mango|papaia|passiflora|amaren|cilieg|fragol|lampon|mora\b|more\b|mirtill|ribes|aranc|clementin|limon|mandaranc|mandarin|pompelmo)/],
];

const pulito = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const trova = (regole, n) => (regole.find(([, re]) => re.test(n)) || [])[0];

export const repartoDi = (nome, categoria) => {
    const n = pulito(nome);
    return trova(ECCEZIONI, n) || CATEGORIE[categoria] || trova(PAROLE, n) || ALTRO;
};
