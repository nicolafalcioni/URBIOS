// URBIOS viva nel sito: la stessa sfera di perline dell'app (motore e figure di src/patient/ui/mondo). Una tela sola, dietro alla pagina:
// sta nel palco (`data-figura`, una o più figure) più vicino al centro dello schermo. Quando il palco cambia non scivola: scoppia, e lo sciame si riforma in quello nuovo.
// Dopo una modifica: npx esbuild site/fonte/lei.js --bundle --minify --format=iife --outfile=site/lei.js
import { motore, N } from '../../src/patient/ui/mondo/motore.js';
import { liquido } from '../../src/patient/ui/mondo/forme.js';
import { lei } from '../../src/patient/ui/mondo/figure/lei.js';
import { uovo } from '../../src/patient/ui/mondo/figure/uovo.js';
import { tazza } from '../../src/patient/ui/mondo/figure/tazza.js';
import { mela } from '../../src/patient/ui/mondo/figure/mela.js';
import { ciotola } from '../../src/patient/ui/mondo/figure/ciotola.js';
import { atleta } from '../../src/patient/ui/mondo/figure/atleta.js';
import { luna } from '../../src/patient/ui/mondo/figure/luna.js';
import { aereo } from '../../src/patient/ui/mondo/figure/aereo.js';
import { inApp } from '../../src/patient/ui/mondo/figure/inApp.js';
import { attornoAlTelefono, attornoAlComputer } from './spirale.js';

const FIGURE = {
    lei, uovo: inApp(uovo, { largo: 1.5, alto: 1.5 }), tazza: inApp(tazza, { largo: 1.45, alto: 1.5 }), mela: inApp(mela, { largo: 1.25, alto: 1.45 }), ciotola: inApp(ciotola, { largo: 1.45, alto: 1.5 }),
    atleta: inApp(atleta, { largo: 1.35, alto: 1.65, giu: .12 }), luna: inApp(luna, { largo: 1.4, alto: 1.5 }), aereo,
    telefono: attornoAlTelefono, computer: attornoAlComputer,
};

// su uno schermo grande fanno da palco anche i telefoni, i computer e i fogli: tra una figura e l'altra lo sciame ci gira attorno. Le sezioni con uno sfondo lo coprirebbero
if (innerWidth > 760) document.querySelectorAll('.app > .tel:not(.solo-tel), .app > .mac, .app > .fogli').forEach((el) => { if (!el.closest('.buio, .cielo')) el.dataset.figura = el.matches('.mac') ? 'computer' : 'telefono'; });
const palchi = [...document.querySelectorAll('[data-figura]')], tela = document.createElement('canvas');
if (palchi.length) {
    tela.className = 'lei-tela'; tela.setAttribute('aria-hidden', 'true'); document.body.prepend(tela);
    const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches, tel = innerWidth <= 760, quante = tel ? 3600 : N, m = motore(tela, { calmo, quante });
    if (!m) tela.remove();
    else {
        document.documentElement.classList.add('con-lei');
        liquido.livello = .3; m.stato.incollata = true; m.stato.appoggiata = tel; if (tel) tela.classList.add('appoggiata');
        // Sul telefono la tela sta nella pagina, intorno al palco: scorre con lei, senza inseguirla (Safari scorre prima di avvisare). Risponde di quanto si è spostata
        const posa = (el) => { if (!tel) return 0; const r = el.getBoundingClientRect(), h = tela.offsetHeight, prima = tela.getBoundingClientRect().top, y = Math.max(0, Math.min(document.body.offsetHeight - h, scrollY + r.top + r.height / 2 - h / 2)); tela.style.top = `${y}px`; return prima - tela.getBoundingClientRect().top; };
        const fatte = new Map(), forma = (nome) => { if (!fatte.has(nome)) fatte.set(nome, Object.assign(FIGURE[nome].crea(quante), { volo: 2 })); return fatte.get(nome); };
        let ora = null, attesa = 0, accesa = false, giro = 0;
        const nomi = (el) => el.dataset.figura.split(' '), mostra = () => { const l = nomi(ora), f = forma(l[giro % l.length]); if (m.stato.forma !== f) m.vai(f, 1); };
        const scegli = () => {
            attesa = 0;
            // il palco più vicino al centro; se sono tutti lontani la tela si spegne
            const c = innerHeight / 2, l = palchi.map((el) => { const r = el.getBoundingClientRect(); return { el, r, d: Math.abs(r.top + r.height / 2 - c) }; }).filter((x) => x.r.height && x.r.bottom > -80 && x.r.top < innerHeight + 80 && x.d < innerHeight * (innerWidth > 760 ? .7 : 1)).sort((a, b) => a.d - b.d)[0];
            if (!l) { if (accesa) { accesa = false; m.attivo(false); tela.style.opacity = 0; } return; }
            if (l.el !== ora) { const prima = ora; ora = l.el; giro = 0; const giu = posa(ora); if (prima) m.salta(forma(nomi(ora)[0]), ora, giu); else { m.stato.box = ora; mostra(); } }
            if (!accesa && !document.hidden) { accesa = true; m.attivo(true); tela.style.opacity = 1; }
        };
        const poi = () => { if (!attesa) attesa = requestAnimationFrame(scegli); };
        addEventListener('scroll', poi, { passive: true }); addEventListener('resize', poi); if (tel) new ResizeObserver(() => { if (ora) posa(ora); }).observe(document.body);
        document.addEventListener('visibilitychange', () => { if (document.hidden) { accesa = false; m.attivo(false); } else scegli(); });
        // al passaggio del mouse le perline si scostano, al tocco schizzano via e tornano
        if (matchMedia('(pointer: fine)').matches) { addEventListener('pointermove', (e) => { m.stato.dito = { x: e.clientX, y: e.clientY }; }, { passive: true }); document.addEventListener('pointerleave', () => { m.stato.dito = null; }); }
        palchi.forEach((el) => el.addEventListener('pointerdown', (e) => m.schizzo(e.clientX, e.clientY - (tel ? tela.getBoundingClientRect().top : 0))));
        scegli();
        // un palco con più figure le mostra a turno (i pasti della giornata)
        if (!calmo) setInterval(() => { if (accesa && nomi(ora).length > 1) { giro += 1; mostra(); } }, 4600);
        // le altre forme si preparano a pagina ferma, una per volta: al cambio non c'è attesa
        const altre = [...new Set(palchi.flatMap(nomi))]; let k = 0;
        const prossima = () => { if (k < altre.length) { forma(altre[k++]); setTimeout(prossima, 120); } }; setTimeout(prossima, 1400);
    }
}
