// Mac (Chrome/Edge) con la cartella in iCloud Drive: controlla se un altro dispositivo ha scritto qualcosa e lo unisce.
// Il lavoro vero è in engine.js; qui ci sono solo i momenti in cui farlo. Si unisce da solo, senza domande.
import { useCallback, useEffect, useRef, useState } from 'react';
import { stripExample } from '../example/example';
import { save, collect, mergeSources, commit, park } from './engine';
import { scelte, summary } from './merge';
import { busy } from './busy';
import { protect } from './history';

export const SYNC_ON = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.userAgent); // solo ecosistema Apple, per ora
const EVERY = 20000;
const PROBLEMS = { MANCA: 'manca', CHIAVE: 'chiave', VERSIONE: 'versione', ALTRO_ARCHIVIO: 'altro', ILLEGGIBILE: 'illeggibile' };
const RETRY = [null, 'manca', 'illeggibile']; // stati in cui ha senso riprovare da soli (iCloud può essere a metà)

export const useMacSync = (app) => {
    const [news, setNews] = useState(''); // cosa è arrivato: una riga, poi sparisce
    const [notice, setNotice] = useState([]); // file nella cartella che non si possono unire
    const [epoch, setEpoch] = useState(0); // dopo un'unione le schermate ripartono dai dati nuovi
    const appRef = useRef(app);
    appRef.current = app;
    const seen = useRef({ foreign: new Map(), unreadable: 0, protezioni: 0, senzaStorico: 0 });

    const reset = useCallback(() => {
        seen.current = { foreign: new Map(), unreadable: 0, protezioni: 0, senzaStorico: 0 };
        setNews('');
        setNotice([]);
    }, []);

    const args = () => {
        const a = appRef.current;
        const f = a.folderRef.current;
        const crypt = { master: a.encryptedRef.current ? a.masterRef.current : null, keyBlock: a.keyBlockRef.current, strip: stripExample };
        return f && a.dbRef.current && { dir: f.dir, mtime: f.mtime, crypt, data: a.dbRef.current, sync: a.syncRef.current };
    };

    // una cosa alla volta, in fila con i salvataggi
    const queued = (fn) => {
        const a = appRef.current;
        const job = a.chainRef.current.then(fn);
        a.chainRef.current = job.catch(() => {});
        return job;
    };

    // all'apertura, o dopo aver messo la password: finisce anche un lavoro rimasto a metà. Se non riesce riprova, tre volte al massimo.
    const proteggi = async (x) => {
        if (!x.crypt.master || seen.current.protezioni >= 3) return;
        seen.current.protezioni++;
        if (await protect(x.dir, x.crypt.master, x.crypt.keyBlock).catch(() => false)) seen.current.protezioni = 3;
    };

    const write = useCallback(async (data, f) => {
        const a = appRef.current;
        const s = a.sessioneRef.current;
        const x = { ...args(), data };
        const done = await save(x);
        f.mtime = done.mtime;
        if (s !== a.sessioneRef.current) return; // intanto si è usciti o si è aperto un altro archivio
        a.syncRef.current = done.sync;
        seen.current.senzaStorico = done.storico ? 0 : seen.current.senzaStorico + 1;
        if (seen.current.senzaStorico === 3) setNews('Salvo, ma non riesco a scrivere nella cartella Storico: controlla lo spazio sul computer');
        await proteggi(x);
    }, []);

    const run = async () => {
        const a = appRef.current;
        const x = args();
        if (!x) return;
        const f = a.folderRef.current, s = a.sessioneRef.current;
        const altro = () => s !== a.sessioneRef.current; // un altro archivio (o nessuno): qui non si tocca più niente
        try {
            const collected = await collect(x);
            if (altro()) return;
            x.sync = a.syncRef.current = collected.sync; // le versioni riconosciute come già unite non si rileggono più
            seen.current.unreadable = 0;
            // un file che non si unisce si segnala solo se c'è ancora al giro dopo (può essere in arrivo da iCloud)
            const counts = new Map(collected.foreign.map((n) => [n, (seen.current.foreign.get(n) || 0) + 1]));
            const fresh = collected.foreign.filter((n) => counts.get(n) === 2);
            seen.current.foreign = counts;
            if (fresh.length) setNotice(fresh);
            if (!collected.sources.length) {
                await proteggi(x);
                if (altro()) return;
                a.setFolderProblem((p) => (RETRY.includes(p) ? null : p));
                return;
            }
            const merged = await mergeSources({ ...x, sources: collected.sources });
            if (altro()) return;
            if (merged.changed && busy()) return; // c'è qualcosa a metà: si riprova al giro dopo
            const done = await commit({ ...x, collected, merged });
            f.mtime = done.mtime;
            if (altro()) return;
            a.syncRef.current = done.sync;
            a.keyBlockRef.current = done.keyBlock;
            a.setFolderProblem(null);
            await a.applied(x.data, merged.data, merged.changed);
            if (altro()) return;
            if (merged.changed) setEpoch((n) => n + 1);
            if (merged.changed || scelte(merged.conflicts).length) setNews(summary(merged));
        } catch (e) {
            if (altro()) return;
            console.error('Unione non riuscita', e);
            if (e.code === 'ILLEGGIBILE' && ++seen.current.unreadable < 3) return;
            a.setFolderProblem(PROBLEMS[e.code] || (e.name === 'NotAllowedError' ? 'permesso' : e.code === 'CAMBIATO' ? null : 'errore'));
        }
    };

    const check = useCallback(() => queued(async () => {
        const a = appRef.current;
        if (!SYNC_ON || !RETRY.includes(a.folderProblem)) return;
        await run();
    }), []);

    const open = app.status === 'open' && app.folderActive;
    useEffect(() => {
        if (!SYNC_ON || !open) return undefined;
        const now = () => { if (document.visibilityState === 'visible') check(); };
        check();
        const t = setInterval(now, EVERY);
        window.addEventListener('focus', now);
        document.addEventListener('visibilitychange', now);
        return () => {
            clearInterval(t);
            window.removeEventListener('focus', now);
            document.removeEventListener('visibilitychange', now);
        };
    }, [open, check]);

    // non si riesce a unire (altra password, versione più nuova...): il lavoro aperto va nello Storico
    const setAside = useCallback(() => queued(() => { const x = args(); return x && park(x); }), []);

    return { news, notice, epoch, save: write, check, setAside, reset, closeNews: useCallback(() => setNews(''), []), closeNotice: () => setNotice([]) };
};
