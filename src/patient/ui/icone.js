// L'icona di un alimento, dal suo nome: vale per i 900 del database, per quello che scrive il professionista e per i prodotti scansionati.
// Vince la regola che trova la parola PIÙ A SINISTRA (in italiano l'alimento viene prima: «Olio di cocco» è olio, «Pasta al pesto» è pasta);
// a parità di posto vince quella che riconosce di più («Pane di tipo integrale» batte «Pane»), poi quella scritta prima.
// Se nessuna calza non si mostra niente: meglio nessuna icona che una sbagliata. Le immagini stanno in ../icone (README lì).
const REGOLE = `
fruit-juice: succ[oh]i? di frutta|uva,? succo|succ[oh]i?\\b
orange-juice: aranc[ei]\\w*( bionde| rosse)?,? succo|succo d.\\s?aranci|spremut|aranciat
lemon-juice: limon[ei],? succo|succo di limon
apple-juice: succo di mel
pineapple-juice: succo d.\\s?ananas
tomato-puree: pomodor[io],? (succo|passata)|passata|succo di pomodor|polpa di pomodor
bean: pasta e (fagioli|ceci|lenticchie|legumi)
bolognese-sauce: ragu
pesto: pesto
bechamel-sauce: besciamella
tomato-sauce: sugo|salsa (di|al) pomodor
pizza-dough: pizz[ae]\\b
focaccia: pizza bianca|focacc|schiacciat
lasagne-sheets: lasagn|cannelloni
filled-pasta: raviol|tortell|agnolott|cappellett|pasta ripiena
vegetable-gyoza: ravioli al vapore|gyoza
noodles: noodles|ramen|udon|soba|spaghetti (fritti|di soia|di riso)
spaghetti: spaghett|bucatini|vermicell
linguine: linguin|bavette
tagliatelle: tagliatell|fettuccin|pasta all.\\s?uovo|pasta fresca
pappardelle: pappardell
penne: penn[ae]\\b
fusilli: fusill
farfalle: farfall
rigatoni: rigaton|paccher|mezze maniche|tortiglion
macaroni: maccheron
orecchiette: orecchiett|trofie
gnocchi: gnocch
pasta: past[ae]\\b
black-rice: riso,? (venere|nero|integrale venere)
brown-rice: riso,?( \\w+)? integrale
breakfast-cereal: riso,? soffiato|corn ?flakes|bastoncini di crusca|cereali( da| per la)? colazione|cereali\\b
wild-rice: riso,? (selvaggio|rosso)
rice: ris[oi]\\b|risott|arancin|supplì|suppli\\b|sushi|sake\\b
farro: farro
buckwheat: grano saraceno
spelt: frumento|grano\\b|germe di (frumento|grano)|kamut|spelta
grains: crusca|miglio|teff|amaranto|sorgo
bulgur: bulgur|bulghur|tabul
couscous: cous ?cous
quinoa: quinoa
polenta: polent
pearl-barley: orzo\\b
rolled-oats: fiocchi d.\\s?avena|avena|porridge
muesli: muesli|musli
granola: granola
granola-bar: barrett
whole-wheat-flour: farina.{0,18}integrale
rye-flour: farina di segale
corn-flour: farina di mais
buckwheat-flour: farina di grano saraceno
almond-flour: farina di mandorl
flour: farin
semolina: semol
cornstarch: mais,? amido|amido|fecola|maizena
sweetcorn: mais\\b|pannocchi|pop ?corn
tortilla-chips: nachos|tortilla chips|doritos
breadcrumbs: pangrattat|pan grattat
sandwich-bread: fett[ae] biscottat|pan ?carre|pan bauletto|pane (in cassetta|per tramezzin|da toast)|tramezzin|toast
country-bread: pane.{0,14}(semi)?integrale|pane ai? cereali|pane casereccio
sourdough-bread: pane (di segale|nero|al malto|a lievitazione)
pita-bread: pane (azzimo|arabo)|pita\\b
baguette: baguette|filon
ciabatta: ciabatt
burger-bun: hamburger, fast|cheese ?burger|panino.{0,6}(hamburger|fast)
bread-roll: panin[io]\\b|rosett|pane formato rosetta
bagel: bagel
tortilla: tortill|wrap\\b
flatbread: piadin|crescia\\b
breads: pane\\b|bruschett|crostin|grissin
cracker: crackers?\\b|gallett|schiacciatin
brioche: cornett|croissant|brioche|briosch|panetton|pandor|merendine, tipo brios
cookie: biscott|frollin|wafer
pancake: pancake
crepe: crepe|crespell
waffle: waffle
edamame: edamame
soy-sauce: soia,? salsa|salsa di soia|tamari
plant-milk: soia,? bevanda|(latte|bevanda)( vegetale)? (di|d.|alla|alle|all.)\\s?(soia|mandorl|avena|riso)|bevanda vegetale
yogurt: soia,? yogurt|yogh?urt|skyr
tofu: tofu
plant-proteins: soia,? isolato|tempeh
seitan: seitan
sprouts: germogli
soybean: soia\\b
meat-substitute: (burger|hamburger|polpette|bistecca) (di (soia|legumi|ceci|verdure)|veg)
hummus: hummus
falafel: falafel
chickpea: cec[ie]\\b
white-bean: fagioli,? (cannellini|bianchi|di spagna)
pinto-bean: fagioli,? borlotti
black-bean: fagioli,? neri
red-kidney-bean: fagioli,? rossi
bean: fagiol[io]\\b
runner-bean: fagiolini a corallo|taccole
green-bean: fagiolin
broad-bean: fav[ae]\\b|favette
red-lentil: lenticchi[ae],? (rosse|decorticate)
lentil: lenticchi
legumes: legum|lupini
pea: pisell
garlic: aglio\\b
samphire: agretti|barba di frate|salicornia
white-asparagus: asparagi,? bianchi
asparagus: asparag
beetroot: barbabietol|rap[ae] ross
chard: biet[ae]\\b|bietol|coste\\b
broccolini: broccoletti di rapa|cime di rapa|friariell
romanesco: (broccol|cavol)\\w* romanesco
broccoli: broccol|cavolo broccolo
artichoke-heart: cuori di carciofo
artichoke: carciof
celery: card[io]\\b|sedano
celeriac: sedano ?rapa
carrot: carot
cauliflower: cavolfior
brussels-sprout: cavol(i|etti) di bruxelles|cavolini
red-cabbage: cavolo( cappuccio)?,? (rosso|viola)
savoy-cabbage: cavolo,? verza|verz[ae]\\b
cavolo-nero: cavolo,? nero
kale: cavolo,? riccio|kale
chinese-cabbage: cavolo,? cinese|pak ?choi
kohlrabi: cavolo,? rapa
sauerkraut: crauti
cabbage: cavol|cappuccio|sarmale
gherkin: cetriolin
cucumber: cetriol
belgian-endive: cicoria,? witloof|indivia belga
leafy-greens: cicori|catalogna|tarassaco|dente di leone|foglie di rapa|ortic
chicory: scarol|indivi|radicchio,? verde
red-onion: cipoll[ae],? (ross|di tropea)
spring-onion: cipollott
white-onion: cipollin
onion: cipoll
shallot: scalogn
fennel: finocchi[oe]?\\b
lambs-lettuce: valerian|songino|soncino
romaine-lettuce: lattuga romana
lettuce: lattug|iceberg
radicchio: radicchi
rocket: rughett|rucol
rice: insalata di riso
seafood: insalata di mare
mixed-salad-leaves: insalat|misticanz
aubergine: melanzan|parmigiana di melanzan|parmigiana\\b
yellow-bell-pepper: peperoni?,? gialli?\\b
green-bell-pepper: peperoni?,? verdi?\\b
bell-pepper: peperon[ei]\\b
chili-pepper: peperoncin
leek: porr[io]\\b
turnip: rap[ae]\\b
radish: ravanell
baby-spinach: spinacin
spinach: spinac
pumpkin: zucc(a|he)\\b
courgette: zucchin|fiori di zucca
oyster-mushroom: funghi.{0,14}pleurot
porcini: (funghi )?porcini
truffle: tartuf
mushrooms: fung[oh]|champignon|prataiol
sweet-potato: patat[ae] (dolc|american)|batat
mashed-potato: pure\\b|purea|gateau
potato: patat
jerusalem-artichoke: topinambur
cherry-tomato: pomodorin|pomodor[io] (ciliegin|datterin|pachino)|datterini
tomato-paste: pomodor[io],? (conserva|concentrato)|concentrato di pomodoro|conserva di pomodoro
crushed-tomatoes: pomodor[io],? pelati|pelati\\b
sun-dried-tomatoes: pomodor[io],? secchi
tomato: pomodor
basil: basilico
mint: menta\\b
black-pepper: pepe\\b
parsley: prezzemolo
rosemary: rosmarino
sage: salvia
oregano: origano
thyme: timo\\b
cinnamon: cannella
turmeric: curcuma
ginger: zenzero
curry-powder: curry
saffron: zafferano
spices: spezie
herbs: erbe\\b|erbette|aromi
capers: capper
vegetable-stock: minestr|zupp|vellutat|passat[oi] di|crema di (verdur|zucca|carot|legum|asparag|cipoll|fung|poll|pomodor|piselli|zucchin)
vegetables: vegetali|verdur|ortagg|contorn|caponat|ratatouill
dried-apricot: albicocch?[ae]\\w*,? (disidratat|secc)
apricot: albicocc
watermelon: cocomer|anguri
fruits: fic(o|hi) d.\\s?india|macedoni|frutt[aoi]\\b|cocktail di frutta|frutta|cachi|kaki|lot[io]\\b|nespol|anona|babaco|feijoa|guava|papai?a|papay|canditi
date: datter[io]\\b
fig: fic(o|hi)\\b
pomegranate: melagran|melogran
quince-paste: mel[ae] cotogn|cotognat
granny-smith-apple: mel[ae].{0,12}(granny|verd)
apple: mel[ae]\\b
honeydew-melon: melone,? d.\\s?inverno
melon: melon
pear: per[ae]\\b
nectarine: pesch[ei] ?noc|nettarin
peach: pesc(a|he)\\b|percoc
prune: prugn[ae],? secc
plum: prugn|susin
raisins: uva,? (secca|passa|sultanina)|uvett
red-grape: uva,? (nera|rossa)
grape: uva\\b
pineapple: ananas
avocado: avocado|guacamole
banana: banan
kiwi: kiwi
lychee: litchi|lychee
mango: mango
passion-fruit: passiflor|maracuj|frutto della passione
cherry: amaren|cilieg
red-berries: frutti di bosco|ribes
strawberry: fragol
raspberry: lampon
blackberry: mor[ae] di rovo|more\\b
blueberry: mirtill
blood-orange: aranc[ei]\\w* (ross|moro|sanguinell|tarocc)|pompelm
orange: aranc
mandarin: clementin|mandaran|mandarin
lime: lime\\b
lemon: limon
green-olive: oliv[ae],? (verd|nocellar|giarraff)
black-olive: oliv[ae],? (nere|taggiasch)
olive: oliv[ae]\\b
desiccated-coconut: cocco,? (essiccat|rape|grattug)|farina di cocco
coconut-milk: latte di cocco
coconut: cocco\\b
peanut: arachid|noccioline
chestnut: castagn[ae]\\b|castagnacc|marron
almond: pasta di mandorl|mandorl
hazelnut: nocciol[ae]\\b
pecan: noci pecan|pecan
nutmeg: noce moscata
macadamia-nut: (noci (di )?)?macadamia
brazil-nut: noci (del brasile|brasilian)
walnut: noc[ie]\\b
pine-nuts: pinoli
pistachio: pistacch
cashew-nut: anacard
mixed-nuts: frutta secca|frutta a guscio
chia-seeds: semi di chia|chia\\b
pumpkin-seed: semi di zucca
sunflower-seeds: semi di girasole
sesame-seeds: semi di sesamo|sesamo
nuts-and-seeds: semi\\b
tahini: tahin
peanut-butter: burro d.\\s?arachidi|crema d.\\s?arachidi
olive-oil: olio( extravergine| extra vergine|,? evo)?( d.| di)?\\s?oliva|olio evo|olio extra|olio( a crudo)?$
peanut-oil: olio di arachid
virgin-coconut-oil: olio di cocco
sesame-oil: olio di sesamo
sunflower-oil: olio di (girasole|semi)
walnut-oil: olio di noc
vegetable-oil: oli[oi]\\b|olii
margarine: margarin
ghee: ghee|burro chiarificato
butter: burro\\b
guanciale: lardo|guanciale
lard: strutto|sugna|sego\\b
rib-eye-steak: (bovino.{0,24}|bistecca di |)(costata|entrecote)|fiorentina
cooked-beef: roast ?beef|brasat|spezzatin|stufat|arrosto|kebab|straccett|(carne bovina.{0,14}|carne )in scatola
beef-steak: bistecc|tagliat[ae]\\b
minced-chicken: macinat\\w* di (pollo|tacchino)
minced-beef: (carne )?macinat|carne trita|tartar[ea]? di manzo
meatball: polpett
burger-patty: hamburger|burger|svizzer
beef: bovin|manzo|carpaccio|carne (di manzo|bovina|rossa)|scottona
turkey: scaloppin\\w* di tacchino|(petto|fesa) di tacchino|tacchino,? (fesa|petto)
veal: vitell[oi]\\b|scaloppin
lamb-shank: agnello,? coscio|cosci\\w* d.\\s?agnello
lamb: agnell|abbacchi|pecora\\b|capra\\b|caprett|montone
pork-chop: maiale,? bistecca|(bistecca|braciola|costolett\\w*) di maiale|braciol
pork-loin: maiale.{0,14}lombo|lonza|arista|lombo
pork-tenderloin: filetto di maiale
pork-shoulder: maiale.{0,14}spalla
baby-back-ribs: costin|puntine
sweet-and-sour-sauce: agrodolce
pork: maial|suino\\b
duck: anatr
whole-chicken: pollo,? intero|galletto
chicken-wing: pollo,? ala|al(a|i|ette) di pollo
chicken-leg: pollo,? (fuso|coscia)|(fus[oi]|cosc[ei]\\w*) di pollo
chicken-breast: pollo,? petto|petto di pollo|fettin\\w* di pollo
chicken-thigh: pollo,? sovracoscio|sovracosc\\w* di pollo
breaded-fish: chicken nuggets|nuggets|cotoletta|bastoncini( di pesce|\\b)|merluzzo.{0,20}bastoncini
chicken: poll[oi]\\b
turkey: affettato di tacchino
poultry: tacchin|faraon|gallin|oca\\b|fagian|piccion|quagli
venison: cervo|daino|cinghial|capriol
cured-ham: bresaol|capocoll|coppa\\b|speck|prosciutto,? crudo|culatell|crudo di parma
ham: prosciutt
lardons: cicciol
mortadella: mortadell
pancetta: pancetta arrotolata
streaky-bacon: pancett|bacon
cured-sausage: salam[ei]|soppressat|salsiccia.{0,14}secca|cacciator|finocchion
bratwurst: wurstel|wuerstel
sausage: salsicc|cotechin|zampon|luganeg
duck-foie-gras: pate\\b
charcuterie: affettat|salum
chicken-liver: fegat
meats: carn[ei]\\b|animell|cervello|coratell|cuore di|lingua di|milza|polmon|rene\\b|trippa|frattagli|bufalo\\b|cavallo|conigli|struzzo|rana\\b|canguro
anchovy: acciug|alic[ie]\\b
smoked-salmon: salmone,? affumicat
salmon: salmon
cod: merluzz|nasell|baccal|stoccafiss|cuori di merluzzo
herring: aring
sole: sogliol|platess|rombo\\b|halibut
sea-bream: orat[ae]\\b|dentic|sarag|pagell|mormor|occhiat|salpa\\b|boga\\b
sea-bass: spigol|branzin
sardine: sard(a|e|ina|ine)\\b
mackerel: sgombr|maccarell|suro\\b|sugarell
tuna-in-oil: tonno.{0,4}(sott.\\s?olio|all.\\s?olio|sottolio)
tuna-in-brine: tonno.{0,14}(salamoia|naturale|scatol)
tuna: tonn[oi]\\b
trout: trot[ae]\\b
swordfish: pesce spada
monkfish: rana pescatrice|coda di rospo
octopus: polp[oi]\\b|moscardin
squid: calamar|seppi|totan
mussel: cozz[ae]|mitil
oyster: ostric
scallop: capesant
seafood: vongol|frutti di mare|molluschi
prawn: gamber|mazzancoll|scamp[io]\\b|nuvole di gamberi
lobster: aragost|astic
crab: granchi|surimi
fish: pesc[ei]\\b|anguill|capiton|carpa\\b|cefal|bottarg|cerni|coregon|corvin|lattarin|lucci|melu\\b|palomb|razza\\b|scorfan|storion|caviale|tinca|trigli|filetti di pesce
sweetened-condensed-milk: latte.{0,30}condensato
kefir: kefir
whipped-cream: panna (da montare|montata)|crema chantilly
cream: panna\\b|crema di latte
milk: latte\\b
goat-cheese: cacioricott|caprin|robiol
cottage-cheese: fiocchi di (latte|formaggio)
cream-cheese: (formaggio|crema).{0,10}spalmabile|philadelphia|crescenz|stracchin|certosa
processed-cheese: formaggin|sottilett|fettine di formaggio
provolone: burrin|butirr|caciocavall|provol|scamorz
hard-cheese: caciott|latteria\\b|caciot
brie: brie\\b
camembert: camembert
cheddar: cheddar
gorgonzola: gorgonzol|dolce verde|roquefort
edam: edam
emmental: emm?ent
feta: feta\\b|primo ?sale
mozzarella: fior di latte|mozzarell|bufala\\b
burrata: burrat|stracciatella di bufala
gouda: fontina|gouda
gruyere: gr[ou]+vier|gruyer
taleggio: taleggi|italico
mascarpone: mascarpone
grana-padano: grana
parmesan: parmigian
pecorino: pecorin
ricotta: ricott
mountain-cheese: asiago|montasio|malga|bitto
cheeses: formagg|latticin
hard-boiled-egg: uov[oa].{0,40}(sod[oe]|coque)
egg-white: (uov[oa].{0,14})?album
egg-yolk: (uov[oa].{0,14})?tuorl
eggs: uov[oa]\\b|frittat|omelette
brown-sugar: zucchero.{0,4}(di canna|integrale|grezzo)
icing-sugar: zucchero a velo
sugar: zuccher
sweetener: dolcificant|stevia|eritritolo
gummy-bear: caramell|gelatine alla frutta
chocolate-chips: lenti colorate|gocce di cioccolato
dark-chocolate: cioccolat\\w*,? fondente
white-chocolate: cioccolat\\w* bianco
chocolate-hazelnut-spread: crema.{0,14}(nocciol|cacao|spalmabile al cioccolato)|nutella|gianduia
chocolate: cioccolat|barretta al cocco|wafer ricoperto
apricot-jam: (marmellata|confettura) (di|alle) albicocc
strawberry-jam: (marmellata|confettura) (di|alle) fragol
marmalade: marmellata (di|d.)\\s?aranc
jam: marmellat|confettur|composta
honey: miele|pappa reale
maple-syrup: sciroppo d.\\s?acero
syrup: sciropp
ice-cream: gelat[oi]|ghiacciol|sorbett|gelato misto
pie-crust: crostat|pastiera
cake: tort[ae]\\b|pan di spagna|plum ?cake|ciambell|merendin|muffin
madeleine: savoiard
tiramisu: tiramis
cheesecake: cheese ?cake
creme-caramel: budin|creme? caramel|panna cotta
desserts: dolc[ei]\\b|cannol|baba.? al|baba\\b|pasticcin
soda: cola\\b|coca|bibit|bevanda (gassata|zuccherata|tipo)|gassos
ketchup: ketchup
mayonnaise: maiones
mustard: senape
stock-cube: dad[oi]\\b
stocks: brod[oi]
yeast: lievito
cocoa-powder: cacao
iced-tea: te\\b
chamomile: camomill|tisan|infus
latte: cappuccin|latte macchiato|caffe ?latte
coffee: caffe
balsamic-vinegar: aceto balsamico
vinegars: aceto
salt: sale\\b
water: acqua
smoothie: frullat|smoothie|centrifugat
beer: birra
white-wine: vino.{0,10}bianco
red-wine: vino.{0,10}rosso
sparkling-wine: spumant|prosecc|champagne
wine: vino\\b|aperitiv
cognac: marsala|vermouth|liquor|brandy|grappa|whisky|rum\\b|amaro\\b|limoncello|superalcolic
vegetable-spring-roll: involtini primavera
sauces: salsa\\b
`.trim().split('\n').map((r) => { const i = r.indexOf(':'); return [r.slice(0, i), new RegExp('\\b(?:' + r.slice(i + 2) + ')')]; });
export const ICONE = [...new Set(REGOLE.map((r) => r[0]))];

const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’`´]/g, "'").trim();
const note = new Map();   // i nomi già cercati: gli elenchi si ridisegnano spesso
export const iconaDi = (nome) => {
    const n = norm(nome);
    if (!note.has(n)) { let dove = Infinity, largo = 0, id = null; for (const [i, re] of REGOLE) { const m = re.exec(n); if (m && (m.index < dove || (m.index === dove && m[0].length > largo))) { dove = m.index; largo = m[0].length; id = i; } } note.set(n, id); }
    return note.get(n);
};
