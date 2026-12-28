// iPhone e iPad: lì il browser non scrive nelle cartelle, quindi il file si manda con «Salva su File» e l'archivio
// del Mac si riceve scegliendolo. Qui si ricorda l'ultimo archivio ricevuto (`base`) e l'ultimo invio.
import { useCallback, useRef, useState } from 'react';
import { isIos } from '../../install';
import { stripExample } from '../example/example';
import { folderSupported } from '../folder';
import { readFileAsText } from '../fileIO';
import { saveWorking, loadWorking } from '../workingCopy';
import { readSource, readWithPassword, buildText } from './engine';
import { receive, phoneFileName } from './phone';
import { equal, scelte } from './merge';
import { busy } from './busy';
import { DA_IPHONE } from '../../programma';
import { stamp, head } from './lineage';

export const PHONE_SYNC = typeof window !== 'undefined' && isIos() && !folderSupported();
const fail = (code) => Object.assign(new Error(code), { code });

export const usePhoneSync = (app) => {
    const [screen, setScreen] = useState(null); // null = chiusa, altrimenti { thenExit }
    const [epoch, setEpoch] = useState(0); // dopo una ricezione le schermate ripartono dai dati nuovi
    const appRef = useRef(app);
    appRef.current = app;
    const base = useRef(null);
    const sent = useRef(null); // { rev, at }: ultimo invio non ancora confermato dal Mac

    const crypt = () => {
        const a = appRef.current;
        return { master: a.encryptedRef.current ? a.masterRef.current : null, keyBlock: a.keyBlockRef.current, strip: stripExample };
    };

    const persist = useCallback(async () => {
        const a = appRef.current, s = a.sessioneRef.current;
        if (a.ephemeralRef.current) return;
        try {
            const text = base.current ? await buildText(base.current, {}, crypt()) : null;
            if (!s.aperta || s !== a.sessioneRef.current) return; // si è usciti: niente deve restare nel telefono
            await saveWorking({ text, sent: sent.current }, 'base');
        } catch (e) {
            console.error('Riferimento per la sincronizzazione non salvato', e);
        }
    }, []);

    const reset = useCallback(() => {
        base.current = null;
        sent.current = null;
        setScreen(null);
    }, []);

    // archivio appena aperto da un file: è il punto di partenza
    const setBase = useCallback(async (data) => {
        base.current = data;
        sent.current = null;
        await persist();
    }, [persist]);

    // «Continua da dove eri»
    const load = useCallback(async (master) => {
        const a = appRef.current, s = a.sessioneRef.current;
        try {
            const rec = await loadWorking('base');
            const letto = rec?.text ? (await readSource(rec.text, { master, strip: stripExample })).data : null;
            if (!rec || s !== a.sessioneRef.current) return;
            sent.current = rec.sent || null;
            if (letto) base.current = letto;
        } catch (e) {
            console.error('Riferimento per la sincronizzazione non letto', e); // senza, l'unione non cancella nulla
        }
    }, []);

    // il file va preparato PRIMA del tocco: iOS apre il foglio di condivisione solo subito dopo
    const prepare = useCallback(async () => {
        const a = appRef.current;
        const data = a.dbRef.current, sessione = a.sessioneRef.current;
        const sync = stamp(a.syncRef.current, data);
        const text = await buildText(data, sync, crypt());
        return { file: new File([text], phoneFileName(), { type: 'application/json' }), sync, data, sessione };
    }, []);

    const markSent = useCallback(async ({ sync, data, sessione }) => {
        const a = appRef.current;
        if (sessione !== a.sessioneRef.current) return; // il foglio di condivisione si è chiuso quando era già aperto un altro archivio
        a.syncRef.current = sync;
        sent.current = { rev: head(sync), at: Date.now() };
        await a.sent(data);
        await persist();
    }, [persist]);

    // il file scelto in «Prendi dal Mac»: si unisce da solo
    const take = useCallback(async (file, secret) => {
        const a = appRef.current, s = a.sessioneRef.current;
        const altro = () => { if (s !== a.sessioneRef.current) throw fail('CHIUSO'); };
        if (file.name.startsWith(DA_IPHONE)) throw fail('DAL_TELEFONO');
        const data = a.dbRef.current;
        const { incoming, key } = await readWithPassword(await readFileAsText(file), crypt(), secret);
        altro();
        const r = receive({ data, sync: a.syncRef.current, base: base.current, incoming });
        const changed = !equal(data, r.data);
        if (changed && busy()) throw fail('OCCUPATO');
        if (key) a.adopt(key);
        if (r.old && key) { await a.received(data, data, r.pending); await persist(); } // la copia nel telefono si riscrive cifrata
        if (r.old) return { doppi: [], added: [], removed: [], changed: false, confirmed: false, pending: r.pending };
        if (incoming.keys && (incoming.sync.keysRev || 0) > (a.syncRef.current.keysRev || 0)) a.keyBlockRef.current = incoming.keys;
        const confirmed = !!sent.current && !!incoming.sync.chain?.includes(sent.current.rev);
        a.syncRef.current = r.sync;
        await a.received(data, r.data, r.pending);
        altro();
        base.current = incoming.data;
        if (confirmed) sent.current = null;
        await persist();
        if (changed) setEpoch((n) => n + 1);
        return { doppi: scelte(r.conflicts), added: r.additions, removed: r.removals, changed, confirmed, pending: r.pending };
    }, [persist]);

    return {
        screen,
        open: useCallback((options = {}) => setScreen(options), []),
        close: useCallback(() => setScreen(null), []),
        epoch,
        reset,
        setBase,
        load,
        persist,
        prepare,
        markSent,
        take,
        // vero dopo un invio, finché un file preso dal Mac non mostra che è arrivato
        unconfirmed: () => !!sent.current,
    };
};
