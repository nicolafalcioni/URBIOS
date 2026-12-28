import React from 'react';
import { Pagina3D } from '../../../../esercizi3d/Pagina3D';
import { magazzino } from '../../../../esercizi3d/dati';
import { getExerciseImages, getMovimento3D } from '../logic/exerciseMedia';

// Il movimento in 3D nel programma. I dati non stanno in questo file: si leggono dall'app paziente, pubblicata sullo stesso sito. Aperto da solo senza internet, restano le foto.
const file3D = magazzino('../paziente/', 'urbios-esercizi3d-pro');

export const Movimento = ({ nome, sesso, exerciseDB, onClose }) => (
    <Pagina3D id={getMovimento3D(nome)} nome={nome} donna={sesso === 'F'} foto={getExerciseImages(nome, exerciseDB).slice(0, 2)} prendi={file3D.prendi} onClose={onClose} />
);
