import React from 'react';

import { inLinea, leggiTex } from '../logic/leggiTex';

// Disegna in MathML le formule lette da logic/leggiTex.js. `alttext` è la formula su una riga: la usano i lettori di schermo e la copia del testo (copiaTesto).
const Fila = ({ l }) => <mrow>{l.map((n, i) => <Nodo key={i} n={n} />)}</mrow>;
const Nodo = ({ n }) => {
    const [tipo, a, b, c] = n;
    if (tipo === 'mfrac') return <mfrac><Fila l={a} /><Fila l={b} /></mfrac>;
    if (tipo === 'msqrt') return <msqrt><Fila l={a} /></msqrt>;
    if (tipo === 'mrow') return <Fila l={a} />;
    if (tipo === 'quad') return <mspace width="2em" />;
    if (tipo === 'recinto') return <mrow><mo stretchy="true">{a}</mo><Fila l={b} /><mo stretchy="true">{c}</mo></mrow>;
    if (tipo === 'barra') return <mo stretchy="false" lspace="0" rspace="0">{a}</mo>;
    if (tipo === 'grande') return <mo movablelimits="false" lspace="0" rspace=".17em">{a}</mo>;
    if (tipo === 'mtext') return <mi mathvariant="normal">{a.replace(/ /g, '\u00a0')}</mi>; // non <mtext>: per il MathML vale come uno spazio, e «MUFA + PUFA» perde l'aria attorno al +
    if (tipo === 'cases') return <mrow><mo stretchy="true">{'{'}</mo><mtable displaystyle="true" rowspacing=".35em" columnalign="left left" columnspacing="1.2em">{a.map((r, i) => <mtr key={i}>{r.map((x, j) => <mtd key={j} style={{ textAlign: 'left' }}><Fila l={x} /></mtd>)}</mtr>)}</mtable></mrow>;
    if (tipo === 'limiti') {
        const base = <Nodo n={a} />, sotto = b && <Fila l={b} />, sopra = c && <Fila l={c} />, grande = a[0] === 'grande';
        if (b && c) return grande ? <munderover>{base}{sotto}{sopra}</munderover> : <msubsup>{base}{sotto}{sopra}</msubsup>;
        if (b) return grande ? <munder>{base}{sotto}</munder> : <msub>{base}{sotto}</msub>;
        return grande ? <mover>{base}{sopra}</mover> : <msup>{base}{sopra}</msup>;
    }
    return React.createElement(tipo, a === '⋅' ? { lspace: '.22em', rspace: '.22em' } : /^[()[\]]$/.test(a) ? { stretchy: 'false' } : null, a);
};
export const Tex = ({ children }) => <math displaystyle="true" alttext={inLinea(children)}><Fila l={leggiTex(children)} /></math>;
// testo con simboli in mezzo: «la quota $q_i$ del pasto»
export const ConSimboli = ({ children }) => children.split('$').map((x, i) => (i % 2 ? <math key={i} alttext={inLinea(x)}><Fila l={leggiTex(x)} /></math> : x));

// Chi copia un pezzo del libro ottiene le formule su una riga, con le frazioni e le radici al loro posto
export const copiaTesto = (e) => {
    const s = window.getSelection();
    if (!s.rangeCount || s.isCollapsed) return;
    const div = document.createElement('div');
    div.append(s.getRangeAt(0).cloneContents());
    const formule = [...div.querySelectorAll('math[alttext]')];
    if (!formule.length) return; // niente formule: la copia normale va bene
    formule.forEach((m) => m.replaceWith(m.getAttribute('alttext') + (m.hasAttribute('displaystyle') ? '\u00a0\u00a0 ' : '')));
    div.style.cssText = 'position:fixed;left:-9999px;top:0;width:800px';
    e.currentTarget.append(div); // gli a capo si leggono solo da ciò che è disegnato
    const testo = div.innerText;
    div.remove();
    e.clipboardData.setData('text/plain', testo); e.preventDefault();
};
