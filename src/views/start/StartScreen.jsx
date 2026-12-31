import React, { useEffect, useRef, useState } from 'react';
import { UrbiosLogo } from '../../brand/UrbiosLogo';
import { ShaderCanvas } from '../../components/visuals/ShaderCanvas';
import { useArchive } from '../../storage/ArchiveProvider';
import { readFileAsText } from '../../storage/fileIO';
import { ALLOW_DEMO_ENTRY } from '../../config';
import { canInstall, install, howTo, isIos, ICONA } from '../../install';
import { InstallaIphone } from '../InstallaIphone';
import { SYNC_ON } from '../../storage/sync/useMacSync';
import { PHONE_SYNC } from '../../storage/sync/usePhoneSync';
import { ask } from '../../components/ui/ask';
import { CARTELLA, LAB } from '../../programma';
import { PWD, riuscita, scritta, Utente } from '../../components/ui/password';
import { Field, NuovaPassword, guaio } from './NuovaPassword';

const errText = (e) =>
    ({
        WRONG_SECRET: 'Password o codice non corretti.',
        CORRUPTED: 'Il file è danneggiato o è stato modificato: non è possibile aprirlo.',
        NOT_URBIOS: 'Questo file non è un archivio URBIOS.',
        TOO_NEW: 'Il file è stato creato con una versione più recente di URBIOS.',
        NO_CRYPTO: 'Questo browser non permette la cifratura (apri URBIOS da un browser aggiornato).',
        NOT_ENCRYPTED: "L'archivio non è cifrato: non serve il codice di recupero.",
        MANCA: `Non trovo più la cartella ${CARTELLA}. Premi "Cerca un’altra cartella" e indica dov’è.`,
        VUOTA: 'In quella cartella non c’è un archivio URBIOS.',
        ALTRO_ARCHIVIO: 'Quella è già la cartella di un archivio. Per crearne un altro fai una cartella nuova.',
        PERMESSO: 'Senza il tuo consenso non posso usare la cartella.',
    }[e && (e.code && typeof e.code === 'string' ? e.code : e.message)] || 'Errore imprevisto: ' + ((e && e.message) || e));

const Card = ({ children }) => <div className="st-uni-c">{children}</div>;

const Btn = ({ children, onClick, variant = 'dark', disabled, className = '', type = 'button' }) => (
    <button type={type} onClick={onClick} disabled={disabled} className={`${variant === 'dark' ? 'vw-next' : 'vw-back'} w-full disabled:opacity-50 disabled:pointer-events-none ${className}`} style={{ minWidth: 0 }}>
        {children}
    </button>
);

const MarcaUni = () => <div className="st-uni"><UrbiosLogo size={92} /><h1><b>URBIOS</b><i>×</i>University</h1></div>;

// uni = ingresso di URBIOS x University: stesso archivio, marchio suo e l'esempio al posto della demo
export const StartScreen = ({ uni = false }) => {
    const a = useArchive();
    const fileInput = useRef(null);
    const [mode, setMode] = useState('home'); // home | new | secret | recover
    const [source, setSource] = useState(null); // { kind:'file', text, name } | { kind:'working' }
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const [canvasSize, setCanvasSize] = useState(300);
    const heroRef = useRef(null);

    const [help, setHelp] = useState(false); // istruzioni a mano, quando il browser non apre la sua finestra

    // alla prima apertura si propone subito l'installazione; una volta risposto torna solo arrivando dalla pagina «Installa» del sito (#installa)
    const [proponi, setProponi] = useState(() => !uni && canInstall() && (!localStorage.getItem('urbios_installa_visto') || window.location.hash === '#installa'));
    const chiudiProposta = () => {
        localStorage.setItem('urbios_installa_visto', '1');
        setProponi(false);
        setHelp(false);
    };

    // chi ha già la cartella vede una schermata con un tasto solo; se il browser ha già il consenso si entra da soli
    const [tutte, setTutte] = useState(false);
    const autoFatto = useRef(false);
    useEffect(() => {
        if (autoFatto.current || !a.folderSupported || !a.hasFolder || a.status !== 'start') return;
        autoFatto.current = true;
        if (sessionStorage.getItem('urbios_uscito')) return;
        a.folderAllowed().then((ok) => {
            if (!ok) return;
            if (a.resumeInfo && a.resumeInfo.dirty) onResume();
            else onFolder(false);
        }).catch(() => {});
    }, []);

    // form
    const [pwd, setPwd] = useState('');
    const [pwd2, setPwd2] = useState('');
    const [secret, setSecret] = useState('');
    const [code, setCode] = useState('');

    useEffect(() => {
        // la sfera sta sempre nello schermo, con spazio sotto per le azioni
        const resize = () => setCanvasSize(Math.round(Math.max(170, Math.min(window.innerWidth * 0.74, window.innerHeight * (window.innerWidth < 640 ? 0.29 : 0.36), 340))));
        resize();
        window.addEventListener('resize', resize);
        return () => window.removeEventListener('resize', resize);
    }, []);

    // la sfera segue appena il puntatore (solo con mouse: sul touch resta ferma)
    useEffect(() => {
        const el = heroRef.current;
        if (!el || !window.matchMedia('(pointer: fine)').matches) return undefined;
        const move = (e) => {
            el.style.setProperty('--px', ((e.clientX / window.innerWidth) * 2 - 1).toFixed(3));
            el.style.setProperty('--py', ((e.clientY / window.innerHeight) * 2 - 1).toFixed(3));
        };
        window.addEventListener('pointermove', move);
        return () => window.removeEventListener('pointermove', move);
    }, []);

    // se la sessione è "bloccata" si va direttamente alla richiesta password
    useEffect(() => {
        if (a.status === 'locked') {
            setSource({ kind: 'working' });
            setMode('secret');
        }
    }, [a.status]);

    const go = (m) => {
        setMode(m);
        setError('');
        setPwd('');
        setPwd2('');
        setSecret('');
        setCode('');
    };

    const run = async (fn) => {
        setBusy(true);
        setError('');
        try {
            await fn();
        } catch (e) {
            if (!e || e.name !== 'AbortError') setError(errText(e)); // AbortError = finestra di scelta chiusa
        }
        setBusy(false);
    };

    // ---- azioni ----
    const onFile = (e) => {
        const file = e.target.files && e.target.files[0];
        e.target.value = '';
        if (!file) return;
        run(async () => {
            // su iPhone aprire un file sostituisce la copia di lavoro: ciò che non è partito andrebbe perso
            if (PHONE_SYNC && a.resumeInfo?.dirty && !(await ask('Su questo iPhone ci sono modifiche non ancora inviate al Mac. Se apri un file adesso le perdi: premi Annulla, poi «Continua da dove eri».', 'Apri lo stesso'))) return;
            const text = await readFileAsText(file);
            const res = await a.openFileText(text, file.name);
            if (res.ok && a.folderSupported) a.offerFolder();
            if (res.needsSecret) {
                setSource({ kind: 'file', text, name: file.name });
                go('secret');
            }
        });
    };

    const onFolder = (choose) =>
        run(async () => {
            const info = await a.readFromFolder(choose);
            const res = await a.openFromFolder(info);
            if (res.needsSecret) {
                setSource({ kind: 'folder', info, name: `La tua cartella ${CARTELLA}` });
                go('secret');
            }
        });

    const onResume = () =>
        run(async () => {
            const res = await a.resumeWorking();
            if (res.needsSecret) {
                setSource({ kind: 'working' });
                go('secret');
            }
        });

    // dal form (tasto o Invio) si sceglie la cartella; dal tasto «Crea senza» no
    const onCreate = (form, senzaCartella) => {
        const nuova = form.elements[PWD.nuova.name].value;
        if (!a.cryptoAvailable) return setError(errText(new Error('NO_CRYPTO')));
        const g = guaio(nuova, form.elements[PWD.ripeti.name].value);
        if (g) return setError(g);
        run(async () => {
            if (PHONE_SYNC && a.resumeInfo?.dirty && !(await ask('Su questo iPhone ci sono modifiche non ancora inviate al Mac. Se crei un archivio nuovo le perdi: torna indietro e premi «Continua da dove eri».', 'Crea lo stesso'))) return;
            const dir = a.folderSupported && !senzaCartella ? await a.pickEmptyFolder() : null; // prima di tutto: serve il clic
            await a.createArchive({ password: nuova, dir });
            riuscita();
        });
    };

    const onSecret = (e) => {
        e.preventDefault();
        const secret = scritta(e, PWD.attuale);
        run(async () => {
            if (!secret) throw new Error('WRONG_SECRET');
            if (source.kind === 'folder') await a.openFromFolder(source.info, secret);
            else if (source.kind === 'file') {
                await a.openFileText(source.text, source.name, secret);
                if (a.folderSupported) a.offerFolder();
            } else await a.resumeWorking(secret);
            riuscita();
        });
    };

    const onRecover = (e) => {
        e.preventDefault();
        const pwd = scritta(e, PWD.nuova), g = guaio(pwd, scritta(e, PWD.ripeti));
        if (g) return setError(g);
        run(async () => {
            if (source.kind === 'folder') {
                await a.recoverFromText(source.info.testo || source.info.riserva, source.name, code, pwd);
                a.attachFolder(source.info.dir, source.info.mtime);
            } else if (source.kind === 'file') await a.recoverFromText(source.text, source.name, code, pwd);
            else await a.recoverWorking(code, pwd);
            riuscita();
        });
    };

    // ---- viste ----
    const Err = () => (error ? <p className="text-[13px] mb-3" style={{ color: 'var(--ink)', fontWeight: 600 }}>{error}</p> : null);

    let body;
    if (mode === 'home') {
        const r = a.resumeInfo;
        const scelta = (icon, titolo, testo, onClick, cls = '') => (
            <button type="button" className={`st-carta ${cls}`} onClick={onClick} disabled={busy}>
                <i className={`ph ${icon}`} aria-hidden="true"></i>
                <span>
                    <b>{titolo}</b>
                    <small>{testo}</small>
                </span>
            </button>
        );
        body = (
            <div className="w-full">
                <input type="file" ref={fileInput} onChange={onFile} accept=".json,application/json" className="hidden" />
                {r && (
                    <button type="button" className="st-riprendi rise" onClick={onResume} disabled={busy}>
                        <span className="min-w-0 text-left">
                            <b>Continua da dove eri</b>
                            <span>
                                Ultima modifica {new Date(r.savedAt).toLocaleString('it-IT', { dateStyle: 'short', timeStyle: 'short' })}
                                {r.encrypted ? ', con password' : ''}
                                {r.dirty ? (PHONE_SYNC ? ', non ancora inviata al Mac' : ', non ancora salvata nel file') : ''}
                            </span>
                        </span>
                        <i className="ph-bold ph-arrow-right" aria-hidden="true"></i>
                    </button>
                )}
                <div className="st-due rise">
                    {scelta('ph-folder-open', 'Apri il mio archivio', LAB ? 'Ho già usato il Laboratorio' : 'Ho già usato URBIOS', () => (a.folderSupported ? onFolder(false) : fileInput.current.click()))}
                    {scelta('ph-plus-circle', 'Comincio da zero', r || a.hasFolder ? 'Un archivio nuovo' : 'È la prima volta', () => go('new'))}
                    {ALLOW_DEMO_ENTRY && scelta('ph-play-circle', uni ? 'Studio di esempio' : 'Guardo la demo', uni ? 'Studio con dati simulati' : LAB ? 'Dati finti' : 'Pazienti finti', a.enterDemo)}
                </div>
                <div className="st-altro">
                    {canInstall() && (
                        <button type="button" onClick={async () => { if (isIos()) setProponi(true); else if (!(await install())) setHelp(true); }}>
                            {isIos() ? 'Aggiungi alla Home' : 'Installa sul computer'}
                        </button>
                    )}
                    {location.protocol.startsWith('http') && (
                        <>
                            <a href={import.meta.env.DEV ? 'http://localhost:5300/' : '../'}>Vai al sito</a>
                            <a href={`${import.meta.env.DEV ? 'http://localhost:5300/' : '../'}tutorial.html#aiuto`} target="_blank" rel="noopener">Serve una mano?</a>
                        </>
                    )}
                    {a.folderSupported && a.hasFolder && <button type="button" onClick={() => onFolder(true)}>Cerca un’altra cartella</button>}
                    {a.folderSupported && <button type="button" onClick={() => fileInput.current.click()}>{LAB ? 'Avevo il Laboratorio dentro URBIOS' : 'Ho un file salvato altrove'}</button>}
                    {a.legacyFound && (
                        <button type="button" onClick={() => run(a.importLegacy)} disabled={busy}>
                            <i className="ph ph-clock-counter-clockwise" aria-hidden="true"></i> Recupera i dati della versione precedente
                        </button>
                    )}
                </div>
                {!a.folderSupported && window.innerWidth > 700 && !isIos() && (
                    <p className="st-aiuto">
                        <a href="https://www.google.com/chrome/" target="_blank" rel="noopener noreferrer" className="underline font-bold">Installa Chrome, è gratis e funziona alla grande!</a> Con Chrome URBIOS salva l’archivio da solo.
                    </p>
                )}
                {help && <p className="st-aiuto">{howTo()}</p>}
                <Err />
            </div>
        );
    } else if (mode === 'secret') {
        const file = source && source.kind === 'file' ? source.name : '';
        body = (
            <Card>
                {file && <p className="st-file">{file}</p>}
                <form onSubmit={onSecret}>
                    <Utente />
                    <Field label="Password" {...PWD.attuale} type="password" value={secret} onChange={(e) => setSecret(e.target.value)} autoFocus />
                    <Err />
                    <Btn type="submit" disabled={busy}>{busy ? 'Apertura…' : 'Apri'}</Btn>
                </form>
                <div className="st-sotto">
                    {a.status !== 'locked' && <button type="button" onClick={() => go('home')}>Indietro</button>}
                    <button type="button" onClick={() => go('recover')}>Password dimenticata</button>
                </div>
            </Card>
        );
    } else if (mode === 'recover') {
        body = (
            <Card>
                <h3 className="text-lg font-bold mb-1">Recupero con codice</h3>
                <p className="text-xs text-gray-500 mb-4">Inserisci il codice di recupero ricevuto alla creazione dell'archivio e scegli una nuova password.</p>
                <form onSubmit={onRecover}>
                    <Field label="Codice di recupero" name="recovery-code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="XXXX-XXXX-XXXX-XXXX-XXXX" autoComplete="off" autoCapitalize="characters" />
                    <Utente />
                    <Field label="Nuova password, almeno 8 caratteri" {...PWD.nuova} type="password" value={pwd} onChange={(e) => setPwd(e.target.value)} />
                    <Field label="Ripeti la nuova password" {...PWD.ripeti} type="password" value={pwd2} onChange={(e) => setPwd2(e.target.value)} />
                    <Err />
                    <Btn type="submit" disabled={busy}>{busy ? 'Recupero…' : 'Recupera e imposta password'}</Btn>
                </form>
                <div className="st-sotto"><button type="button" onClick={() => go('secret')}>Indietro</button></div>
            </Card>
        );
    }

    if (mode === 'new') {
        const cartella = a.folderSupported;
        return (
            <form className={`start-wrap st-home st-new${uni ? ' is-uni' : ''}`} onSubmit={(e) => { e.preventDefault(); onCreate(e.currentTarget); }}>
                <div className="st-testa">
                    <h1>Il tuo nuovo archivio</h1>
                </div>
                <div className={`st-passi ${cartella ? '' : 'solo'}`}>
                    <section className="st-passo">
                        <h2>{cartella && <span>1</span>} Proteggilo</h2>
                        <NuovaPassword {...{ pwd, setPwd, pwd2, setPwd2 }} />
                    </section>
                    {cartella && (
                        <section className="st-passo">
                            <h2><span>2</span> Dagli una casa</h2>
                            <p>Premi il tasto qui sotto. Nella finestra che si apre:</p>
                            <ol>
                                <li><i className="ph ph-desktop" aria-hidden="true"></i><span>{SYNC_ON ? <>Vai su <b>iCloud Drive</b> (per lavorare anche da iPhone)</> : <>Vai sulla <b>Scrivania</b></>}</span></li>
                                <li><i className="ph ph-folder-plus" aria-hidden="true"></i><span>Premi <b>Nuova cartella</b> e chiamala <b>{CARTELLA}</b></span></li>
                                <li><i className="ph ph-check" aria-hidden="true"></i><span>Premi <b>Seleziona</b>, poi <b>Consenti</b></span></li>
                            </ol>
                            <p>Da lì in poi salva da solo, con una copia di riserva. {SYNC_ON ? 'URBIOS non li manda a nessuno: in iCloud Drive li copia Apple sui tuoi dispositivi.' : 'I file non escono dal computer.'}</p>
                        </section>
                    )}
                </div>
                <div className="st-fine">
                    <Err />
                    <button type="submit" className="st-crea" disabled={busy}>
                        {busy ? 'Creazione…' : cartella ? 'Scegli la cartella e crea' : 'Crea il mio archivio'}
                    </button>
                    <div className="st-altro">
                        <button type="button" onClick={() => go('home')}>Indietro</button>
                        {cartella && <button type="button" onClick={(e) => onCreate(e.currentTarget.form, true)} disabled={busy}>La cartella non va? Crea senza, e salvi tu</button>}
                    </div>
                </div>
            </form>
        );
    }

    const scala = mode === 'recover' ? 0.34 : window.innerWidth < 640 ? 0.5 : 0.6; // con la sola password c'è posto per la sfera
    if (mode === 'home' && a.folderSupported && a.hasFolder && !tutte) {
        const inSospeso = a.resumeInfo && a.resumeInfo.dirty;
        return (
            <div className={`start-wrap st-home${uni ? ' is-uni' : ''}`}>
                <input type="file" ref={fileInput} onChange={onFile} accept=".json,application/json" className="hidden" />
                <div className="st-testa">
                    {uni ? <MarcaUni /> : <div className="st-sfera">
                        <ShaderCanvas size={canvasSize} className="rounded-full" />
                        <span style={{ fontSize: canvasSize * 0.27 }} aria-hidden="true">Ciao</span>
                    </div>}
                    <p>{uni ? 'I tuoi studi sono qui, su questo computer.' : LAB ? 'Il tuo Laboratorio è qui, su questo computer.' : 'Il tuo archivio è qui, su questo computer.'}</p>
                </div>
                <div className="st-fine">
                    <button type="button" className="st-crea st-entra" onClick={() => (inSospeso ? onResume() : onFolder(false))} disabled={busy} autoFocus>
                        {busy ? 'Apro…' : 'Entra'} <i className="ph ph-arrow-right" aria-hidden="true"></i>
                    </button>
                    <Err />
                    <div className="st-altro">
                        {error && <button type="button" onClick={() => onFolder(true)}>Cerca la cartella</button>}
                        <button type="button" onClick={() => setTutte(true)}>Un altro archivio</button>
                    </div>
                </div>
            </div>
        );
    }
    if (mode === 'home') {
        return (
            <div className={`start-wrap st-home${uni ? ' is-uni' : ''}`}>
                {!uni && <p className="st-marca">{LAB ? 'URBIOS Laboratorio' : 'URBIOS'}</p>}
                <div className="st-testa">
                    {uni ? <MarcaUni /> : <div className="st-sfera">
                        <ShaderCanvas size={canvasSize} className="rounded-full" />
                        <span style={{ fontSize: canvasSize * 0.27 }} aria-hidden="true">Ciao</span>
                    </div>}
                    <p>{uni ? 'Progettazione, conduzione e analisi di studi' : LAB ? 'Questo è il Laboratorio. Da dove partiamo?' : 'Da dove partiamo?'}</p>
                </div>
                {body}
                <p className="start-foot">I dati restano solo su questo dispositivo</p>
                {proponi && a.status !== 'locked' && isIos() && <InstallaIphone onClose={chiudiProposta} />}
                {proponi && a.status !== 'locked' && !isIos() && (
                    <div className="st-velo">
                        <div className="st-proposta rise" role="dialog" aria-modal="true" aria-labelledby="st-proposta-t">
                            <div className="st-testata">
                                <img src={ICONA} alt="" width="104" height="104" />
                                <h2 id="st-proposta-t">Il tuo {LAB ? 'laboratorio' : 'studio'}, a un {isIos() ? 'tocco' : 'clic'}.</h2>
                            </div>
                            <ul>
                                <li><i className="ph ph-cursor-click" aria-hidden="true"></i><span>{isIos() ? 'La sua icona nella schermata Home' : 'La sua icona nel Dock o nel menù Start'}</span></li>
                                <li><i className="ph ph-arrows-out" aria-hidden="true"></i><span>Tutto lo schermo, senza schede in mezzo</span></li>
                                <li><i className="ph ph-lightning" aria-hidden="true"></i><span>{isIos() ? 'Due tocchi, niente da scaricare' : 'Due clic, niente da scaricare'}</span></li>
                            </ul>
                            {help && <p className="st-aiuto">{howTo()}</p>}
                            <button type="button" className="st-si" onClick={async () => { if (help) chiudiProposta(); else if (await install()) chiudiProposta(); else setHelp(true); }}>
                                {help ? 'Ho capito' : LAB ? 'Installa il Laboratorio' : 'Installa URBIOS'}
                            </button>
                            <button type="button" className="st-no" onClick={chiudiProposta}>Continua nel browser</button>
                        </div>
                    </div>
                )}
            </div>
        );
    }
    return (
        <div className={`start-wrap st-chiave${uni ? ' is-uni' : ''}`}>
            {/* Solo password e recupero (home e archivio nuovo escono prima): la sfera nasce già piccola e senza saluto */}
            {uni ? <MarcaUni /> : <><div className="start-hero-box" style={{ height: Math.round(canvasSize * scala) }}>
                <div ref={heroRef} className="start-hero" style={{ width: canvasSize, height: canvasSize, transform: `translate(calc(var(--px, 0) * 10px), calc(var(--py, 0) * 8px)) scale(${scala})` }}>
                    <div className="start-float">
                        <ShaderCanvas size={canvasSize} className="rounded-full" />
                    </div>
                </div>
            </div>
            <p className="start-brand">U R B I O S</p></>}
            <div className="start-body">{body}</div>
            <p className="start-foot">I dati restano solo su questo dispositivo</p>
        </div>
    );
};
