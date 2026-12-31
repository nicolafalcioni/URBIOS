import React, { useState } from 'react';
import { PWD, Utente } from '../../components/ui/password';

export const Field = ({ label, ...props }) => (
    <label className="block mb-3">
        <span className="fld-label">{label}</span>
        <input {...props} className="fld" />
    </label>
);

export const guaio = (pwd, pwd2) => (pwd.length < 8 ? 'La password deve avere almeno 8 caratteri.' : pwd !== pwd2 ? 'Le due password non coincidono.' : null);

// I due campi per scegliere la password dell'archivio: archivio nuovo (`StartScreen`) o vecchio che non l'aveva (`Proteggi`). Vanno dentro un <form>
export const NuovaPassword = ({ pwd, setPwd, pwd2, setPwd2 }) => {
    const [vedi, setVedi] = useState(false);
    const tipo = vedi ? 'text' : 'password';
    return (
        <>
            <Utente />
            <Field label="Password, almeno 8 caratteri" {...PWD.nuova} type={tipo} value={pwd} onChange={(e) => setPwd(e.target.value)} />
            <Field label="Ripeti la password" {...PWD.ripeti} type={tipo} value={pwd2} onChange={(e) => setPwd2(e.target.value)} />
            <label className="st-vedi"><input type="checkbox" checked={vedi} onChange={(e) => setVedi(e.target.checked)} /> Mostra password</label>
            <p>Solo tu puoi aprire l’archivio. Subito dopo ti do un codice di recupero: serve se la dimentichi.</p>
        </>
    );
};
