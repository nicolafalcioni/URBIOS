// Telefoni piccoli (iPhone SE e simili): la pagina si disegna su una larghezza da telefono normale e poi si rimpicciolisce tutta insieme,
// così testi, tasti e figure restano in proporzione e se ne vedono di più. La classe `piccolo` accende gli stili di `ui/piccolo.css`.
// Da chiamare prima di disegnare: motore 3D, tastiera e fogli misurano già la pagina nuova.
export const larghezzaPiccolo = (w, h) => {
    const corto = Math.min(w, h), lungo = Math.max(w, h);
    if (!(corto > 0) || (corto > 350 && lungo > 700) || corto > 380) return null;   // 375×812 (iPhone mini) ha già il suo spazio
    return corto <= 350 ? 380 : 412;
};
export const adattaPiccolo = (w = window.screen.width, h = window.screen.height) => {
    const largo = larghezzaPiccolo(w, h), meta = document.querySelector('meta[name=viewport]');
    if (!largo || !meta) return false;
    const scala = Math.floor((Math.min(w, h) / largo) * 1000) / 1000;
    // il massimo resta la scala della pagina: toccando un campo Safari non ingrandisce
    meta.setAttribute('content', `width=${largo}, viewport-fit=cover, maximum-scale=${scala}`);
    document.documentElement.classList.add('piccolo');
    return true;
};
export const ePiccolo = () => typeof document !== 'undefined' && document.documentElement.classList.contains('piccolo');
