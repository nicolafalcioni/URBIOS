import React from 'react';
import { iconaDi } from '../../../../patient/ui/icone';
import './foodIcon.css';

// L'icona accanto al nome di un alimento: le stesse dell'app paziente (src/patient/icone), lette dal suo sito perché il programma è un file solo.
// Il posto resta anche quando l'icona manca, così i nomi stanno in fila. Se il sito non risponde (o il programma è aperto da un file) spariscono tutte e resta il testo.
const lontane = () => document.documentElement.classList.add('senza-icone');
export const FoodIcon = ({ name }) => {
    if (window.location.protocol === 'file:') return null;
    const id = iconaDi(name);
    return <i className="fi" aria-hidden="true">{id && <img key={id} src={`../paziente/icone/${id}.webp`} alt="" width="128" height="128" loading="lazy" decoding="async" draggable="false" onError={lontane} />}</i>;
};
// Icona e nome insieme: se il nome va a capo resta tutto a destra dell'icona. `children` = il testo, se non è solo il nome.
export const FoodName = ({ name, children }) => <i className="fn"><FoodIcon name={name} /><i>{children || name}</i></i>;
