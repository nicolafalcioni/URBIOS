// Zoom della pagina bloccato apposta su iPhone e iPad: ingrandita, l'app si scompone. Safari ignora `maximum-scale`,
// quindi il pizzico si ferma qui (gli eventi gesture* li manda solo lui) e il doppio tocco con touch-action.
// Col trackpad del Mac non si tocca niente (serve un dito: pointer coarse).
export const bloccaZoom = () => {
    if (typeof window === 'undefined' || !window.matchMedia('(pointer: coarse)').matches) return;
    document.documentElement.style.touchAction = 'manipulation';
    for (const tipo of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(tipo, (e) => e.preventDefault(), { passive: false });
};
