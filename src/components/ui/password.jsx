import React from 'react';

// Perché Portachiavi, Chrome e gli altri gestori riconoscano una password servono, insieme: un vero <form> con il suo tasto «submit»,
// un nome utente (qui fisso, perché l'archivio non ha utenti), `name` e `autoComplete` giusti, e i due campi della conferma nello stesso form.
// Uso: <form onSubmit={…}><Utente /><input {...PWD.attuale} … /></form>; a operazione riuscita si chiama `riuscita()`.
const BASE = { autoCapitalize: 'none', autoCorrect: 'off', spellCheck: false };
export const PWD = {
    attuale: { ...BASE, id: 'current-password', name: 'password', autoComplete: 'current-password' },
    nuova: { ...BASE, id: 'new-password', name: 'new-password', autoComplete: 'new-password', passwordrules: 'minlength: 8;' },
    ripeti: { ...BASE, id: 'confirm-password', name: 'confirm-password', autoComplete: 'new-password', passwordrules: 'minlength: 8;' },
};
// invisibile ma presente: con display:none i gestori non lo leggono
const FUORI = { position: 'absolute', width: 1, height: 1, margin: 0, padding: 0, border: 0, opacity: 0, overflow: 'hidden', pointerEvents: 'none' };
export const Utente = ({ nome = 'Archivio URBIOS' }) => <input type="text" name="username" autoComplete="username" value={nome} readOnly tabIndex={-1} aria-hidden="true" style={FUORI} />;
// alcuni gestori scrivono nel campo senza avvisare React: al momento dell'invio vale quello che c'è nel campo
export const scritta = (e, campo) => e?.currentTarget?.elements?.[campo.name]?.value || '';
// la pagina non cambia indirizzo dopo l'accesso: così Chrome capisce che è andato a buon fine e propone di salvare
export const riuscita = () => window.history.replaceState(window.history.state, '', window.location.href);
