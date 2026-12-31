import React, { useState } from 'react';
import { useArchive } from '../../../../storage/ArchiveProvider';
import { PWD, riuscita, scritta, Utente } from '../../../../components/ui/password';
import { guaio } from '../../../start/NuovaPassword';
import { Page, Group, Btn, Field, Status, Note } from '../../ui/kit';

const errText = (e) =>
    e && e.message === 'WRONG_SECRET' ? 'Password non corretta.' : e && e.message === 'NO_CRYPTO' ? 'Questo browser non supporta la cifratura.' : 'Errore: ' + ((e && e.message) || e);

const Pwd = ({ label, value, onChange, campo }) => {
    const [vedi, setVedi] = useState(false);
    return (
        <div className="max-w-sm mb-3">
            <Field label={label} {...campo} type={vedi ? 'text' : 'password'} value={value} onChange={(e) => onChange(e.target.value)} />
            <label className="st-vedi"><input type="checkbox" checked={vedi} onChange={(e) => setVedi(e.target.checked)} /> Mostra password</label>
        </div>
    );
};

// Salvataggio del file archivio e cifratura con password
export const SecurityTab = ({ onClose }) => {
    const a = useArchive();
    const [open, setOpen] = useState(null); // enable | change | recovery
    const [p0, setP0] = useState('');
    const [p1, setP1] = useState('');
    const [p2, setP2] = useState('');
    const [msg, setMsg] = useState(null); // { text, bad }
    const [busy, setBusy] = useState(false);

    const reset = (which) => {
        setOpen(which);
        setP0('');
        setP1('');
        setP2('');
        setMsg(null);
    };
    const run = async (fn, okMsg) => {
        setBusy(true);
        setMsg(null);
        try {
            await fn();
            riuscita();
            if (okMsg) setMsg({ text: okMsg });
            setOpen(null);
        } catch (e) {
            setMsg({ text: errText(e), bad: true });
        }
        setBusy(false);
    };
    const invia = (fn) => (e) => { e.preventDefault(); fn(scritta(e, PWD.attuale), scritta(e, PWD.nuova), scritta(e, PWD.ripeti)); };
    const conNuova = (fn) => invia((vecchia, nuova, ancora) => {
        const er = guaio(nuova, ancora);
        if (er) return setMsg({ text: er, bad: true });
        fn(vecchia, nuova);
    });

    const when = a.lastSavedAt ? new Date(a.lastSavedAt).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }) : null;

    return (
        <Page title="Sicurezza e archivio" intro="I dati restano solo su questo dispositivo. Il tuo file archivio è la copia che conta.">
            <Group title="Salvataggio" icon="save">
                <p className="mb-2">
                    {a.dirty ? <Status tone="warn">Modifiche non ancora salvate nel file</Status> : <Status tone="ok">Tutto salvato{when ? ` alle ${when}` : ''}</Status>}
                </p>
                <p className="st-hint mb-4">
                    Il browser tiene una copia di lavoro solo per non perdere nulla se aggiorni la pagina: il file va salvato a ogni sessione.
                </p>
                <div className="st-btns">
                    <Btn icon="save" disabled={busy} onClick={() => run(() => a.saveFile())}>
                        Salva archivio ora
                    </Btn>
                    <Btn
                        variant="danger"
                        icon="logout"
                        onClick={() => {
                            onClose();
                            a.openExitDialog();
                        }}
                    >
                        Esci e cancella dal browser…
                    </Btn>
                </div>
            </Group>

            <Group title="Cifratura" icon="lock">
                <p className="mb-4">
                    {a.encrypted ? <Status tone="ok">Archivio cifrato con password</Status> : a.ephemeral ? <Status tone="ok">Demo: non si salva niente</Status> : <Status tone="warn">Manca la password</Status>}
                </p>
                {!a.cryptoAvailable && <p className="st-error mb-3">Questo browser non supporta la cifratura.</p>}

                {!a.encrypted && !a.ephemeral && open !== 'enable' && (
                    <Btn icon="lock" onClick={() => reset('enable')} disabled={!a.cryptoAvailable}>
                        Metti la password
                    </Btn>
                )}
                {!a.encrypted && open === 'enable' && (
                    <form className="st-box" onSubmit={conNuova((_, nuova) => run(() => a.enableEncryption(nuova)))}>
                        <Utente />
                        <Pwd label="Nuova password (min. 8 caratteri)" campo={PWD.nuova} value={p1} onChange={setP1} />
                        <Pwd label="Ripeti la password" campo={PWD.ripeti} value={p2} onChange={setP2} />
                        <div className="st-btns">
                            <Btn type="submit" disabled={busy}>
                                Attiva
                            </Btn>
                            <Btn variant="secondary" onClick={() => setOpen(null)}>
                                Annulla
                            </Btn>
                        </div>
                    </form>
                )}

                {a.encrypted && (
                    <>
                        <div className="st-btns">
                            <Btn variant="secondary" onClick={() => reset('change')}>
                                Cambia password
                            </Btn>
                            <Btn variant="secondary" onClick={() => reset('recovery')}>
                                Nuovo codice di recupero
                            </Btn>
                            <Btn variant="secondary" icon="lock" onClick={() => a.lock()}>
                                Blocca ora
                            </Btn>
                        </div>
                        {open === 'change' && (
                            <form className="st-box mt-4" onSubmit={conNuova((vecchia, nuova) => run(() => a.changePassword(vecchia, nuova), 'Password cambiata. Salva il file per rendere effettiva la modifica.'))}>
                                <Utente />
                                <Pwd label="Password attuale" campo={PWD.attuale} value={p0} onChange={setP0} />
                                <Pwd label="Nuova password (min. 8 caratteri)" campo={PWD.nuova} value={p1} onChange={setP1} />
                                <Pwd label="Ripeti la nuova password" campo={PWD.ripeti} value={p2} onChange={setP2} />
                                <Btn type="submit" disabled={busy}>
                                    Conferma
                                </Btn>
                            </form>
                        )}
                        {open === 'recovery' && (
                            <form className="st-box mt-4" onSubmit={invia((vecchia) => run(() => a.regenerateRecoveryCode(vecchia)))}>
                                <Utente />
                                <p className="st-hint mb-3">Genera un nuovo codice: il vecchio smette di funzionare.</p>
                                <Pwd label="Password attuale" campo={PWD.attuale} value={p0} onChange={setP0} />
                                <Btn type="submit" disabled={busy}>
                                    Genera nuovo codice
                                </Btn>
                            </form>
                        )}
                    </>
                )}
                {msg && (
                    <Note tone={msg.bad ? 'bad' : 'ok'} className="mt-4">
                        {msg.text}
                    </Note>
                )}
            </Group>

            <Group title="Come funziona" icon="info">
                <ul className="st-text space-y-1.5 list-disc pl-4 text-[13.5px]">
                    <li>Nessun dato esce da questo dispositivo: non esistono server né account online.</li>
                    <li>Se aggiorni o chiudi la pagina con modifiche non salvate, il browser ti avvisa.</li>
                    <li>Con «Esci» il file viene salvato e i dati vengono cancellati dal browser: nulla resta su questo dispositivo.</li>
                    <li>Per cambiare computer porta con te il file (e la password); sul vecchio computer usa «Esci».</li>
                    <li>Senza password e senza codice di recupero un archivio cifrato non è recuperabile da nessuno.</li>
                </ul>
            </Group>
        </Page>
    );
};
