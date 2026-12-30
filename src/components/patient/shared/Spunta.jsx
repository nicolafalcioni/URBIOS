import './diario/diario.css';

// Una nota da tenere o no nel piano nuovo: è tutta un tasto, con la sua spunta.
export const Spunta = ({ nome, quando, testo, si, onCambia }) => (
    <label className="dt-spunta">
        <input type="checkbox" checked={si} onChange={(e) => onCambia(e.target.checked)} />
        <span><b>{nome}{quando && <small>{quando}</small>}</b><span>{testo}</span></span>
    </label>
);
