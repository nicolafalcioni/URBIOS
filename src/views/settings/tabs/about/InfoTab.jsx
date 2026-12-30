import React from 'react';
import { LICENZE } from '../../../../esercizi3d/licenze.js';
import { UrbiosLogo } from '../../../../brand/UrbiosLogo';
import { TEAM, TESTI, conTitolo } from '../../../../brand/chiSiamo';

// Le stesse frasi della pagina «Chi siamo» del sito: testi e nomi stanno in src/brand/chiSiamo.js
const grande = 'text-[28px] sm:text-[34px] font-semibold leading-tight tracking-[-0.03em]';
const piano = 'text-[16px] leading-relaxed text-[color:var(--muted)]';
const Sezione = ({ children }) => <section className="pt-14 sm:pt-20">{children}</section>;

export const InfoTab = () => {
    const [capo, ...altri] = TEAM;
    const { premio, nome, gratis } = TESTI;
    return (
        <div className="fade-enter max-w-2xl mx-auto py-6 md:py-10 text-[color:var(--ink)]">
            <UrbiosLogo size={64} />
            <h1 className="mt-6 text-[40px] sm:text-[56px] font-semibold leading-none tracking-[-0.04em]">{TESTI.titolo}</h1>
            <p className={`mt-4 ${piano}`}>{TESTI.sotto}</p>

            <Sezione>
                <p className={piano}>{capo.ruolo}</p>
                <h2 className={`mt-1 ${grande}`}>{conTitolo(capo)}</h2>
                <p className={`mt-8 ${piano}`}>{altri[0].ruolo}</p>
                <ul className="mt-2 grid sm:grid-cols-2 gap-x-8 gap-y-1.5 text-[18px] leading-relaxed">{altri.map((p) => <li key={p.cognome}>{conTitolo(p)}</li>)}</ul>
            </Sezione>

            <Sezione>
                <h2 className={grande}>{premio.titolo}</h2>
                <p className={`mt-3 ${piano}`}>{premio.testo}</p>
                <a className="inline-block mt-3 text-[16px] underline underline-offset-4" href={premio.link} target="_blank" rel="noopener noreferrer">{premio.tasto}</a>
            </Sezione>

            <Sezione>
                <h2 className={grande}>{nome.titolo}</h2>
                <ul className="mt-5 grid sm:grid-cols-2 gap-x-8 gap-y-6">
                    {nome.voci.map(([parola, pezzi, testo]) => (
                        <li key={parola}>
                            <b className="block text-[30px] font-semibold leading-tight tracking-[-0.02em]" aria-label={parola}>{pezzi.map((p, i) => <span key={i} style={i % 2 ? undefined : { opacity: 0.2 }}>{p}</span>)}</b>
                            <p className={`mt-1 ${piano}`}>{testo}</p>
                        </li>
                    ))}
                </ul>
            </Sezione>

            <Sezione>
                <h2 className={grande}>{gratis.titolo}</h2>
                {gratis.testi.map((t) => <p key={t} className={`mt-3 ${piano}`}>{t}</p>)}
            </Sezione>

            <p className="mt-16 text-[12px] text-[color:var(--muted)] leading-relaxed">
                Versione 1 · © 2026 URBIOS Software · Tutti i diritti riservati.
            </p>
            <p className="mt-3 text-[11px] text-[color:var(--muted)] leading-relaxed">
                Muscoli degli esercizi principali: <em>free-exercise-db</em> (github.com/yuhonas/free-exercise-db), dataset di pubblico dominio (Unlicense). Figure ed esercizi in 3D: licenza MIT. Lettura dei PDF: <em>unpdf</em> (MIT) e <em>PDF.js</em> di Mozilla (Apache 2.0). Calcolo dei grammi: <em>YALPS</em> (MIT). Codice fiscale: <em>codice-fiscale-ts</em> (MIT).
            </p>
            <details className="mt-2 text-[11px] text-[color:var(--muted)] leading-relaxed">
                <summary className="cursor-pointer">Licenze degli esercizi in 3D</summary>
                {LICENZE.map(([n, t]) => <p key={n} className="mt-3" style={{ whiteSpace: 'pre-line' }}><b>{n}</b>{'\n' + t}</p>)}
            </details>
        </div>
    );
};
