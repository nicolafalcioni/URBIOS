// 'M', 'F' oppure '' se in anagrafica non c'è: nessun calcolo sceglie al posto del professionista
export const sessoNoto = (s) => (/^\s*[mf]/i.test(String(s ?? '')) ? String(s).trim()[0].toUpperCase() : '');
