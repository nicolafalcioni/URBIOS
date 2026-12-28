import React, { useState } from 'react';

export const Field = ({ label, ...props }) => (
    <label className="block mb-3">
        <span className="fld-label">{label}</span>
        <input {...props} className="fld" />
    </label>
);

export const guaio = (pwd, pwd2) => (pwd.length < 8 ? 'La password deve avere almeno 8 caratteri.' : pwd !== pwd2 ? 'Le due password non coincidono.' : null);

// I due campi per scegliere la password dell'archivio: archivio nuovo (`StartScreen`) o vecchio che non l'aveva (`Proteggi`)
export const NuovaPassword = ({ pwd, setPwd, pwd2, setPwd2 }) => {
    const [vedi, setVedi] = useState(false);
    const tipo = vedi ? 'text' : 'password';
    return (
        <>
            <Field label="Password, almeno 8 caratteri" type={tipo} value={pwd} onChange={(e) => setPwd(e.target.value)} autoComplete="new-password" />
            <Field label="Ripeti la password" type={tipo} value={pwd2} onChange={(e) => setPwd2(e.target.value)} autoComplete="new-password" />
            <label className="st-vedi"><input type="checkbox" checked={vedi} onChange={(e) => setVedi(e.target.checked)} /> Mostra password</label>
            <p>Solo tu puoi aprire l’archivio. Subito dopo ti do un codice di recupero: serve se la dimentichi.</p>
        </>
    );
};
