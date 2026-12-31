import React, { useState } from 'react';
import { UrbiosLogo } from '../../brand/UrbiosLogo';
import { useArchive } from '../../storage/ArchiveProvider';
import { SettingsModal } from '../../views/settings/SettingsModal';
import { Anello, Tondo } from './pezzi';

// il marchio, come una collaborazione: logo com'è, URBIOS × University. Porta agli studi, la home del programma
const Marchio = ({ onClick }) => <button type="button" className="un-marchio" aria-label="URBIOS × University, i tuoi studi" onClick={onClick}><UrbiosLogo size={28} /><span><b>URBIOS</b><i>×</i>University</span></button>;
const Voce = ({ icon, children, ...altro }) => <button type="button" className="un-voce" {...altro}><span className="un-voce-i">{typeof icon === 'string' ? <i className={`ph ${icon}`} /> : icon}</span><span>{children}</span></button>;

// il salvataggio sta qui e non sopra le schermate (la pastiglia in basso è nascosta da university.css)
// `inProva` = conferma le modifiche al protocollo non ancora salvate: premere «Salva» vale anche per loro
const Salva = ({ inProva }) => {
    const { dirty: sporco, ephemeral, lastSavedAt, saveFile } = useArchive(), dirty = sporco || !!inProva, [stato, setStato] = useState('');
    if (ephemeral) return <Voce icon="ph-eye" disabled>Demo, non si salva</Voce>;
    const salva = async () => { setStato('Salvo…'); if (inProva) { inProva(); await new Promise((r) => { setTimeout(r, 60); }); } try { await saveFile(); setStato(''); } catch (e) { setStato(''); alert('Salvataggio non riuscito: ' + (e.message || e)); } };
    return <Voce icon={dirty ? 'ph-floppy-disk' : 'ph-check'} disabled={!!stato} onClick={salva} data-attesa={dirty || undefined}>{stato || (dirty ? 'Salva' : lastSavedAt ? `Salvato ${new Date(lastSavedAt).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}` : 'Salvato')}</Voce>;
};

// tre righe e la freccia: verso sinistra chiude, verso destra apre
const Righe = ({ apre }) => <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={apre ? { transform: 'scaleX(-1)' } : undefined}><path d="M3 6h13M3 12h10M3 18h13M21 8.5 17.5 12l3.5 3.5" /></svg>;
// il menù compatto (solo icone, il nome passandoci sopra) si ricorda su questo computer: è una preferenza, non un dato
const STRETTO = 'urbios.university.stretto';
const eStretto = () => { try { return localStorage.getItem(STRETTO) === '1'; } catch { return false; } };

// Il guscio del programma: menù a sinistra, sempre uguale, e la schermata a destra
export const Guscio = ({ app, studio, storia, p, fase, onVai, onStudi, inProva, className = '', children }) => {
    const [impostazioni, setImpostazioni] = useState(''), [stretto, setStretto] = useState(eStretto);
    const stringi = () => { setStretto(!stretto); try { localStorage.setItem(STRETTO, stretto ? '0' : '1'); } catch { /* vale finché si resta qui */ } };
    return (
        <div className={`un ${stretto ? 'is-stretto' : ''}`}>
            <nav className="un-menu" aria-label="URBIOS x University">
                <div className="un-cima"><Marchio onClick={onStudi} /><Tondo nome={stretto ? 'Allarga il menù' : 'Compatta il menù'} aria-expanded={!stretto} onClick={stringi}><Righe apre={stretto} /></Tondo></div>
                <Voce icon="ph-folders" aria-current={!studio ? 'page' : undefined} onClick={onStudi}>Studi</Voce>
                {studio && (
                    <div className="un-menu-s">
                        <b title={studio.titolo}>{studio.titolo}</b>
                        {p.fasi.map((x) => <Voce key={x.id} icon={<Anello size={36} parte={x.parte} icon={x.icon} />} aria-current={fase === x.id ? 'page' : undefined} onClick={() => onVai(x.id)}>{x.nome}</Voce>)}
                    </div>
                )}
                <footer>
                    {storia && storia.quanti.some(Boolean) && <div className="un-storia"><Tondo icon="ph-arrow-u-up-left" nome="Annulla l’ultima azione" disabled={!storia.quanti[0]} onClick={storia.indietro} /><Tondo icon="ph-arrow-u-up-right" nome="Rimetti l’azione annullata" disabled={!storia.quanti[1]} onClick={storia.avanti} /></div>}
                    <Salva inProva={inProva} />
                    {studio && <Voce icon="ph-article" aria-current={fase === 'risultati' ? 'page' : undefined} onClick={() => onVai('risultati')}>Risultati</Voce>}
                    {studio && <Voce icon="ph-clock-counter-clockwise" aria-current={fase === 'registro' ? 'page' : undefined} onClick={() => onVai('registro')}>Audit trail</Voce>}
                    <Voce icon="ph-gear" onClick={() => setImpostazioni('tutte')}>Impostazioni</Voce>
                    <Voce icon="ph-quotes" onClick={() => setImpostazioni('cita')}>Citazione</Voce>
                    <Voce icon="ph-arrow-left" onClick={app.onBack}>Torna a URBIOS</Voce>
                </footer>
            </nav>
            <main className={className}>{children}</main>
            {impostazioni && <SettingsModal scope="university" initial={impostazioni === 'cita' ? 'cita' : undefined} db={app.db} onUpdateDb={app.onUpdateDb} onClose={() => setImpostazioni('')} />}
        </div>
    );
};
