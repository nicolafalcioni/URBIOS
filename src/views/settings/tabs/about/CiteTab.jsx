import React, { useRef, useState } from 'react';
import { Page, Group, Btn } from '../../ui/kit';
import { copyText, selectNode } from '../../ui/clipboard';
import { CITAZIONE } from '../../../../brand/chiSiamo';

// "Come citarci": URBIOS è gratuito; a chi lo usa per tesi e pubblicazioni chiediamo di citarlo (APA 7 e BibTeX)
const [prima, opera, dopo] = CITAZIONE.apa;

const Citation = ({ label, children, text, k, state, onCopy, mono }) => {
    const ref = useRef(null);
    const st = state[k];
    return (
        <Group
            title={label}
            aside={
                <Btn variant="secondary" size="sm" icon={st === 'ok' ? 'check' : 'copy'} onClick={() => onCopy(k, text, ref.current)}>
                    {st === 'ok' ? 'Copiata' : 'Copia'}
                </Btn>
            }
        >
            <div ref={ref} className={mono ? 'st-code !mt-0 whitespace-pre-wrap' : 'st-text'} style={mono ? undefined : { paddingLeft: '1.6em', textIndent: '-1.6em' }}>
                {children}
            </div>
            {st === 'sel' && <p className="st-hint mt-3">Testo selezionato: ora copialo.</p>}
        </Group>
    );
};

export const CiteTab = () => {
    const [state, setState] = useState({});
    const onCopy = async (k, text, node) => {
        const ok = await copyText(text);
        if (!ok) selectNode(node);
        setState({ [k]: ok ? 'ok' : 'sel' });
        if (ok) setTimeout(() => setState({}), 2200);
    };
    return (
        <Page
            narrow
            title="Come citare URBIOS"
            intro="URBIOS è gratuito e lo resterà. Se lo usi per una tesi, una pubblicazione, un poster o un lavoro di ricerca, citalo: è il modo più semplice per sostenere il progetto e permetterci di continuare a migliorarlo."
        >
            <Citation label="APA 7" k="apa" text={prima + opera + dopo} state={state} onCopy={onCopy}>
                {prima}<i>{opera}</i>{dopo}
            </Citation>
            <Citation label="BibTeX · LaTeX, Zotero, Mendeley" k="bib" text={CITAZIONE.bibtex} state={state} onCopy={onCopy} mono>
                {CITAZIONE.bibtex}
            </Citation>
            <p className="st-hint mt-5">
                Nel testo puoi scrivere, per esempio: «I dati sono stati raccolti ed elaborati con URBIOS {CITAZIONE.nelTesto}». Grazie!
            </p>
        </Page>
    );
};
