// Tra una figura e l'altra URBIOS non sparisce: si avvolge a spirale attorno al telefono (in piedi) o al computer (sdraiata), e scorre.
import { figura, sorte, GIRO, VERDE, ONDA, GLICINE, LATTE } from '../../src/patient/ui/mondo/figure/base.js';

const spirale = (nome, { raggio, lungo, giri, sdraiata, mezzo }) => Object.assign(figura({
    nome, etichetta: 'Una spirale di perline', dura: 4, posa: 1, ciclo: [0, 1e6], dondolo: 0, liscio: .15,
    // una su tre si vede: è una scia, non un muro
    punti: (n) => Array.from({ length: n }, (_, i) => ({ u: sorte(i * 3.17), via: sorte(i * 5.71) ** 1.6, a: sorte(i * 9.13) * GIRO, m: i % 3 ? 0 : .75 + .7 * sorte(i * 4.4), k: i % 5 < 2 ? VERDE : i % 5 < 4 ? ONDA : i % 2 ? GLICINE : LATTE, x: 0, y: 0, z: 0 })),
    muovi: (o, q, S, c) => {
        const u = (q.u + c * .035) % 1, g = u * giri * GIRO - c * .35, r = raggio * (.92 + .5 * u) + q.via * .55 * Math.cos(q.a), lungoLei = (u - .5) * 2 * lungo + q.via * .5 * Math.sin(q.a);
        const lato = Math.cos(g) * r;
        o.x = sdraiata ? lungoLei : lato; o.y = sdraiata ? lato : -lungoLei; o.z = Math.sin(g) * r * .55;
        o.s = q.m * Math.min(1, Math.sin(Math.PI * u) * 3.2);   // alle due punte svanisce
    },
}), mezzo && { mezzo });
export const attornoAlTelefono = spirale('spirale-telefono', { raggio: 2.05, lungo: 3.5, giri: 2.4 });
export const attornoAlComputer = spirale('spirale-computer', { raggio: 2.5, lungo: 2.7, giri: 2, sdraiata: true, mezzo: [4.05, 2.55, 0] });
