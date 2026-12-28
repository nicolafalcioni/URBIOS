import React from 'react';
import { iconaDi } from './icone.js';

// L'icona accanto al nome di un alimento. Il posto resta anche quando l'icona manca, così i nomi stanno in fila; il nome è sempre scritto
// accanto, quindi per chi usa il lettore di schermo l'immagine tace. Con l'aspetto retrò non si vede (pasti.css).
export const Cibo = ({ n }) => { const id = iconaDi(n); return <i className="ci" aria-hidden="true">{id && <img key={id} src={`./icone/${id}.webp`} alt="" width="128" height="128" loading="lazy" decoding="async" draggable="false" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} />}</i>; };
