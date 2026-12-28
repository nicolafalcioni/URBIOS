import { createContext, useContext } from 'react';

// Quello che serve a più schermate della scheda senza passare da ogni componente (lo riempie TrainingPlan):
// exerciseDB · guarda(nome): apre il movimento in 3D · scegliMuscoli(esercizio): apre la finestra dei muscoli
export const EserciziCtx = createContext({ exerciseDB: null, guarda: () => {}, scegliMuscoli: () => {} });
export const useEsercizi = () => useContext(EserciziCtx);
