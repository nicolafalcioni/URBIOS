// L'attrezzo di ogni esercizio del catalogo, per il filtro. Di quelli scritti dal professionista vale il suo, o si capisce dal nome.
import { RACCOLTA } from './raccolta.js';
const PER_ATTREZZO = {
    Bilanciere: ['Panca piana bilanciere', 'Spinte panca inclinata', 'Panca declinata', 'Rematore Bilanciere', 'Rematore T-bar', 'Stacco da terra', 'Good morning', 'Squat', 'Squat frontale', 'Affondi con bilanciere', 'Stacco rumeno', 'Hip thrust', 'Glute bridge', 'Military Press', 'Tirate al mento', 'Shrug bilanciere', 'Curl Bilanciere', 'Curl panca Scott', 'French press', 'Panca presa stretta'],
    Manubri: ['Panca piana manubri', 'Panca inclinata manubri', 'Croci manubri', 'Pullover manubrio', 'Rematore manubrio', 'Goblet squat', 'Squat bulgaro', 'Affondi', 'Step-up', 'Shoulder press manubri', 'Arnold press', 'Alzate Laterali', 'Alzate frontali', 'Shrug manubri', 'Curl manubri', 'Hammer curl', 'Curl concentrato', 'Estensioni tricipiti sopra la testa', 'Kickback tricipiti', 'Farmer walk'],
    Cavi: ['Croci ai cavi', 'Lat Machine', 'Lat Machine presa stretta', 'Pulley Basso', 'Pulldown a braccia tese', 'Kickback ai cavi (glutei)', 'Face pull', 'Curl ai cavi', 'Pushdown Tricipiti', 'Pushdown con corda', 'Crunch ai cavi'],
    Macchina: ['Chest press', 'Pec deck', 'Hack squat', 'Leg Press', 'Leg Extension', 'Leg Curl', 'Leg curl da seduto', 'Adduttori (macchina)', 'Abduttori (macchina)', 'Calf in piedi', 'Calf da seduto', 'Alzate posteriori'],
    Kettlebell: ['Kettlebell swing'],
    'Corpo libero': ['Piegamenti (Push-up)', 'Dip alle parallele (petto)', 'Trazioni (Pull-ups)', 'Trazioni presa supina (Chin-up)', 'Hyperextension', 'Dip alle parallele (tricipiti)', 'Crunch', 'Crunch inverso', 'Plank', 'Plank laterale', 'Sollevamento gambe alla sbarra', 'Russian twist', 'Bicycle crunch', 'Mountain climber', 'Box jump'],
    'Macchine cardio': ['Corsa su tapis roulant', 'Camminata inclinata', 'Cyclette', 'Ellittica', 'Vogatore'],
    'Piccoli attrezzi': ['Ab wheel', 'Salto con la corda'],
    Elastici: [],
    'Cinghie da sospensione': [],
};
const DAL_NOME = [
    ['Cinghie da sospensione', /cinghie|trx|sospensione/],
    ['Elastici', /elastic|band\b/],
    ['Bilanciere', /bilanciere|barbell|\bez\b/],
    ['Manubri', /manubri|manubrio|dumbbell/],
    ['Kettlebell', /kettlebell/],
    ['Cavi', /\bcav[io]\b|cable|pulldown|pushdown|pulley|lat machine/],
    ['Macchina', /machine|macchina|multipower|smith|pec deck|leg press|leg extension|leg curl|hack/],
    ['Macchine cardio', /tapis|cyclette|spin|ellittic|vogatore|stepper/],
    ['Corpo libero', /piegament|push ?up|trazion|pull ?up|\bdip|plank|crunch|burpee|corpo libero|sit ?up|mountain/],
];
const INDICE = new Map(Object.entries(PER_ATTREZZO).flatMap(([a, l]) => l.map((n) => [n, a])));
export const ATTREZZI = Object.keys(PER_ATTREZZO);
RACCOLTA.forEach((e) => INDICE.set(e.name, e.attrezzo));
export const attrezzoDi = (nome, nomeCatalogo) => INDICE.get(nomeCatalogo || nome) || DAL_NOME.find(([, re]) => re.test(String(nome).toLowerCase().replace(/-/g, ' ')))?.[0] || 'Altro';
