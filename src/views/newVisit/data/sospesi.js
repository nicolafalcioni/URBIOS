// Le cose «Da finire» di un paziente: la visita non ancora salvata, le diete e le schede lasciate a metà.
import { planName } from '../../../components/patient/diet/guided/guidedLogic';

// `percorso` ricorda solo il tipo di visita scelto: da solo non fa una visita in sospeso
export const hasDraftData = (d) => Object.entries(d || {}).some(([k, v]) => k !== 'percorso' && (Array.isArray(v) ? v.length > 0 : String(v ?? '') !== ''));

const recenti = (a, b) => String(b.quando || '').localeCompare(String(a.quando || ''));
const piena = (s) => (s.weeks || []).some((w) => (w.days || []).some((d) => (d.exercises || []).some((e) => String(e.name || '').trim())));

export const dieteSospese = (visite = []) => visite.filter((v) => v.dietStatus === 'draft')
    .map((v) => ({ id: v.id, nome: planName(v), data: v.data, quando: v.dietSavedAt })).sort(recenti);
// solo le schede segnate in bozza: quelle senza stato sono di prima che esistesse, e non si tirano fuori adesso
export const schedeSospese = (schede = []) => schede.filter((s) => s.stato === 'draft' && piena(s))
    .map((s) => ({ id: s.id, nome: String(s.titolo || '').trim(), data: s.data, quando: s.updatedAt })).sort(recenti);
