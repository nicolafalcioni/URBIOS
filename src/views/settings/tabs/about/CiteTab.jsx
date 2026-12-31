import React, { useRef, useState } from 'react';
import { Page, Group, Btn } from '../../ui/kit';
import { copyText, selectNode } from '../../ui/clipboard';
import { CITAZIONE } from '../../../../brand/chiSiamo';

// "Come citarci": citazione per tesi e pubblicazioni, in APA 7 e BibTeX. Tono sobrio: niente «gratuito», niente ringraziamenti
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
            intro="Se URBIOS è stato utilizzato per una tesi, una pubblicazione, un poster o un lavoro di ricerca, si prega di citarlo come segue."
        >
            <Citation label="APA 7" k="apa" text={prima + opera + dopo} state={state} onCopy={onCopy}>
                {prima}<i>{opera}</i>{dopo}
            </Citation>
            <Citation label="BibTeX · LaTeX, Zotero, Mendeley" k="bib" text={CITAZIONE.bibtex} state={state} onCopy={onCopy} mono>
                {CITAZIONE.bibtex}
            </Citation>
            <p className="st-hint mt-5">
                Citazione nel testo: «I dati sono stati raccolti ed elaborati con URBIOS {CITAZIONE.nelTesto}».
            </p>
        </Page>
    );
};
