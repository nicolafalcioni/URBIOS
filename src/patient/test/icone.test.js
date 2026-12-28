// Le icone degli alimenti: ogni nome trova la sua, e i file sono esattamente quelli che servono.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { ICONE, iconaDi } from '../ui/icone.js';

const legge = (f) => JSON.parse(readFileSync(new URL(f, import.meta.url)));
const prova = (o) => { for (const [n, i] of Object.entries(o)) assert.equal(iconaDi(n), i, n); };

test('ogni icona nominata ha il suo file, e non ce ne sono di troppo', () => {
    const file = readdirSync(new URL('../icone/', import.meta.url)).filter((f) => f.endsWith('.webp')).map((f) => f.slice(0, -5));
    assert.deepEqual(file.sort(), [...ICONE].sort());
});

test('i 900 alimenti del database: senza icona solo quelli che non ne hanno una giusta', () => {
    assert.deepEqual(legge('../data/foods.json').map(([n]) => n).filter((n) => !iconaDi(n)), ['Carrube', 'Lumaca, cruda', 'Gomme da masticare, lastrine e confetti']);
});

test('vince l’alimento, non il condimento né l’ingrediente', () => prova({
    'Olio di cocco': 'virgin-coconut-oil', 'Uva, succo, in cartone': 'fruit-juice', 'Pasta al sugo di pomodoro': 'pasta', 'Fior di latte': 'mozzarella', 'Latte di soia': 'plant-milk', "Burro d'arachidi": 'peanut-butter',
    'Fegato di pollo': 'chicken-liver', 'Farina di castagne': 'flour', 'Parmigiana di melanzane': 'aubergine', 'Ravioli al vapore': 'vegetable-gyoza', 'Pesche secche': 'peach', 'Pesce spada': 'swordfish', 'Salsiccia di suino, secca': 'cured-sausage',
}));

test('nomi scritti a mano: singolare, accenti, apostrofi, maiuscole', () => prova({
    'PETTO DI POLLO alla griglia': 'chicken-breast', 'Olio extravergine d’oliva': 'olive-oil', 'Caffè': 'coffee', 'Tè verde': 'iced-tea', 'Uovo sodo': 'hard-boiled-egg', 'Mela': 'apple', 'Tonno al naturale': 'tuna-in-brine', 'Penne rigate · Barilla': 'penne',
}));

test('quello che non è un alimento resta senza icona', () => { for (const n of ['Detersivo', 'Carta igienica', 'Proteine in polvere', 'Pellicola', 'Tovaglioli', 'Shampoo', '', undefined]) assert.equal(iconaDi(n), null, String(n)); });
