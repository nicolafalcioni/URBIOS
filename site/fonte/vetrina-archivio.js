// Al posto di src/storage/ArchiveProvider dentro la vetrina: un archivio già salvato, che non scrive da nessuna parte.
const niente = () => {}, archivio = { status: 'open', ready: true, dirty: false, ephemeral: false, encrypted: false, folderActive: true, saveFile: niente, openExitDialog: niente, phoneSync: false, phone: {} };
export const useArchive = () => archivio;
export const ArchiveProvider = ({ children }) => children;
