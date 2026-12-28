// La sorpresa da computer: accanto all'iPhone si può scegliere un Nokia 3310. L'app lì non arriva, e lo dice lui sullo schermo.
// Il telefono è un disegno vettoriale ricalcato su una foto; lo schermo è un canvas da 84×48 pixel, come quello vero.
const CORPO = 'M125 5C139.2 4.9 154.2 5 165 5.5C175.8 6 182.8 6.6 190 8C197.2 9.4 202.7 11.5 208 14C213.3 16.5 218.2 19.2 222 23C225.8 26.8 228.3 30 231 37C233.7 44 236 54.5 238 65C240 75.5 241.8 87.5 243 100C244.2 112.5 244.5 123.3 245 140C245.5 156.7 245.9 175.8 246 200C246.1 224.2 245.8 263.3 245.5 285C245.2 306.7 244.9 310.8 244 330C243.1 349.2 241.5 376.7 240 400C238.5 423.3 236.7 448.7 235 470C233.3 491.3 231.7 515.5 230 528C228.3 540.5 227.7 540.4 225 545C222.3 549.6 218.5 552.8 214 555.5C209.5 558.2 205.3 559.6 198 561C190.7 562.4 182.2 563.2 170 564C157.8 564.8 140 565.5 125 565.5C110 565.5 92.2 564.8 80 564C67.8 563.2 59.5 562.8 52 561C44.5 559.2 39.3 556.5 35 553C30.7 549.5 28.3 548.8 26 540C23.7 531.2 22.8 518.3 21 500C19.2 481.7 16.8 451.7 15 430C13.2 408.3 11.2 391.7 10 370C8.8 348.3 8 328.3 7.5 300C7 271.7 6.9 226.7 7 200C7.1 173.3 7.3 157.5 8 140C8.7 122.5 9.5 110 11 95C12.5 80 15 60.8 17 50C19 39.2 20.2 35.3 23 30C25.8 24.7 29.2 21.3 34 18C38.8 14.7 44.3 12 52 10C59.7 8 67.8 6.8 80 6C92.2 5.2 110.8 5.1 125 5Z';
const ANELLO = 'M125 5.3C139.2 5.3 154.2 5.5 165 6.3C175.8 7.1 183.2 8.1 190 10C196.8 11.9 202 14.3 206 18C210 21.7 211.7 25 214 32C216.3 39 217.8 48.7 220 60C222.2 71.3 224.8 85 227 100C229.2 115 231.5 135 233 150C234.5 165 235.6 176.7 236 190C236.4 203.3 236.3 217.5 235.5 230C234.7 242.5 233.2 254.7 231 265C228.8 275.3 225.3 283.7 222 292C218.7 300.3 214.7 308.5 211 315C207.3 321.5 204.7 325.3 200 331C195.3 336.7 188.8 344 183 349C177.2 354 171.3 357.8 165 361C158.7 364.2 151.7 366.4 145 368C138.3 369.6 131.7 370.5 125 370.5C118.3 370.5 111.2 369.4 105 368C98.8 366.6 93.5 364.6 88 362C82.5 359.4 77.5 356.8 72 352.5C66.5 348.2 60.3 342.1 55 336C49.7 329.9 44.7 323.7 40 316C35.3 308.3 30.7 300.2 27 290C23.3 279.8 20.2 266.7 18 255C15.8 243.3 14.8 232.5 14 220C13.2 207.5 13.2 193.3 13.5 180C13.8 166.7 14.8 153.3 16 140C17.2 126.7 19.2 113.3 21 100C22.8 86.7 25.2 71.3 27 60C28.8 48.7 30 38.8 32 32C34 25.2 35.7 22.6 39 19C42.3 15.4 45.2 12.6 52 10.5C58.8 8.4 67.8 7.2 80 6.3C92.2 5.4 110.8 5.3 125 5.3Z';
const FACCIA = 'M125 10C135 9.9 141.7 10.6 150 11.3C158.3 12.1 167.7 13.2 175 14.5C182.3 15.8 189.3 16.9 194 19C198.7 21.1 200.7 23.5 203 27C205.3 30.5 206.3 32.8 208 40C209.7 47.2 211.2 58.3 213 70C214.8 81.7 217.1 96.7 218.5 110C219.9 123.3 220.9 137.5 221.5 150C222.1 162.5 222.2 174.2 222 185C221.8 195.8 221.5 205 220.5 215C219.5 225 218.2 235.3 216 245C213.8 254.7 210.3 265.5 207 273C203.7 280.5 200.2 285 196 290C191.8 295 182 303 182 303C182 303 173 302 173 302C173 302 125 301 125 301C125 301 77 302 77 302C77 302 70 303.5 70 303.5C70 303.5 59 293.2 55 288.5C51 283.8 48.8 280.6 46 275C43.2 269.4 40.3 263.3 38 255C35.7 246.7 33.4 235.8 32 225C30.6 214.2 29.9 202.5 29.5 190C29.1 177.5 29.2 162.5 29.5 150C29.8 137.5 30.1 126.7 31 115C31.9 103.3 33.5 90.8 35 80C36.5 69.2 38.3 58.2 40 50C41.7 41.8 43 35.8 45 31C47 26.2 48.7 23.5 52 21C55.3 18.5 58.7 17.5 65 16C71.3 14.5 80 13 90 12C100 11 115 10.1 125 10Z';
const NAVI = 'M78 303C78.7 301.4 81.5 300.5 86 299.5C90.5 298.5 98.5 297.6 105 297C111.5 296.4 118 296 125 296C132 296 140.2 296.4 147 297C153.8 297.6 161.5 298.5 166 299.5C170.5 300.5 173.3 301.4 174 303C174.7 304.6 172.3 307 170 309C167.7 311 163.8 313.2 160 315C156.2 316.8 152.8 318.8 147 320C141.2 321.2 132.2 322.5 125 322.5C117.8 322.5 109.7 321.2 104 320C98.3 318.8 94.7 316.8 91 315C87.3 313.2 84.2 311 82 309C79.8 307 77.3 304.6 78 303Z';
const LATO = 'M33.5 381C33.3 378.4 34.4 375.2 36 373.5C37.6 371.8 39.8 370.6 43 370.5C46.2 370.4 51.2 371.7 55 373C58.8 374.3 62.8 376.4 66 378.5C69.2 380.6 72 383.2 74 385.5C76 387.8 77.8 390 78.3 392C78.8 394 78.4 396 77 397.3C75.6 398.6 73.2 399.3 70 399.6C66.8 399.9 62 399.9 58 399.2C54 398.5 49.5 397.2 46 395.5C42.5 393.8 39.1 391.4 37 389C34.9 386.6 33.7 383.6 33.5 381Z';
const MEZZO = 'M102 392C102.2 389.7 103.8 387.5 106 386C108.2 384.5 111.7 383.7 115 383C118.3 382.3 122.2 382 126 382C129.8 382 134.7 382.3 138 383C141.3 383.7 144.1 384.5 146 386C147.9 387.5 149.5 389.7 149.5 392C149.5 394.3 148.1 397.7 146 400C143.9 402.3 140.3 404.8 137 406C133.7 407.2 129.8 407.5 126 407.5C122.2 407.5 117.5 407.2 114 406C110.5 404.8 107 402.3 105 400C103 397.7 101.8 394.3 102 392Z';
const INCHIOSTRO = '#1C3B31';
const scritta = (x, y, t, corpo, ancora = 'middle') => `<text x="${x}" y="${y}" font-size="${corpo}" text-anchor="${ancora}">${t}</text>`;
const segno = (d, w = 1.4) => `<path d="${d}" fill="none" stroke="${INCHIOSTRO}" stroke-width="${w}"/>`;
const tasto = (forma, dx, dy, specchio) => { const t = `translate(${dx} ${dy})${specchio ? ' translate(252 0) scale(-1 1)' : ''}`; return `<path d="${forma}" transform="${t}" fill="url(#nk-tasto)" stroke="#14151B" stroke-width="2.6" paint-order="stroke"/>`; };
const RIGHE = [[0, 0, 0, 0], [3, 40.5, -3, 40.5], [5.5, 80.5, -5, 80.5], [8, 120.8, -7.5, 120.5]];
const TASTI = RIGHE.map(([a, b, c, d]) => tasto(LATO, a, b) + tasto(MEZZO, 0, b) + tasto(LATO, c, d, true)).join('');
const SCHERMO = 'M50 152Q125 148 201 152Q210.500 153 210.500 163C211 200 209 240 205.500 264Q204.500 269 199 269Q125 274 50 270.500Q45 270 44 263C41 240 40 190 41 161Q41.500 153 50 152Z';

const NOKIA = `<svg viewBox="0 0 250 570" aria-hidden="true">
<defs><linearGradient id="nk-corpo" x1="0" x2="1"><stop offset="0" stop-color="#8A8FA3"/><stop offset=".055" stop-color="#4A4D62"/><stop offset=".12" stop-color="#3A3C50"/><stop offset=".6" stop-color="#36384D"/><stop offset=".93" stop-color="#2B2D45"/><stop offset=".975" stop-color="#3C3F58"/><stop offset="1" stop-color="#6E7389"/></linearGradient>
<linearGradient id="nk-fondo" x1="0" x2="0" y1="0" y2="1"><stop offset=".9" stop-color="#14151F" stop-opacity="0"/><stop offset="1" stop-color="#14151F" stop-opacity=".6"/></linearGradient>
<linearGradient id="nk-faccia" x1="0" y1="0" x2="1" y2=".5"><stop offset="0" stop-color="#4E5166"/><stop offset=".45" stop-color="#3C3F53"/><stop offset="1" stop-color="#2C2F42"/></linearGradient>
<linearGradient id="nk-anello" x1="0" x2="1" y1=".2" y2="0"><stop offset="0" stop-color="#DDDDE1"/><stop offset=".5" stop-color="#C6C6CA"/><stop offset="1" stop-color="#A2A2AB"/></linearGradient>
<linearGradient id="nk-smusso" x1="0" x2="1"><stop offset="0" stop-color="#A9A9B2"/><stop offset=".5" stop-color="#B4B4BA"/><stop offset="1" stop-color="#E4E4E8"/></linearGradient>
<linearGradient id="nk-tasto" x1=".2" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#F1F1FA"/><stop offset=".55" stop-color="#CFCFD8"/><stop offset="1" stop-color="#9FA0A8"/></linearGradient>
<linearGradient id="nk-schermo" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5B8345"/><stop offset=".12" stop-color="#76995F"/><stop offset=".6" stop-color="#77A067"/><stop offset=".93" stop-color="#729A5C"/><stop offset="1" stop-color="#86A24F"/></linearGradient>
<linearGradient id="nk-cresta" x1="0" x2="1"><stop offset="0" stop-color="#23253A"/><stop offset=".6" stop-color="#555970"/><stop offset=".9" stop-color="#8F94AB"/><stop offset="1" stop-color="#3C3F53" stop-opacity="0"/></linearGradient>
<linearGradient id="nk-incavo" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#10121F"/><stop offset=".3" stop-color="#1A1D30"/><stop offset="1" stop-color="#22263B"/></linearGradient>
<clipPath id="nk-c1"><path d="${ANELLO}"/></clipPath><clipPath id="nk-c2"><path d="${SCHERMO}"/></clipPath><filter id="nk-velo" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.4"/></filter></defs>
<path d="${CORPO}" fill="url(#nk-corpo)"/><path d="${CORPO}" fill="url(#nk-fondo)"/>
<path d="${ANELLO}" fill="url(#nk-anello)" stroke="#1B1C28" stroke-width="1.600"/>
<g clip-path="url(#nk-c1)"><path d="${FACCIA}" fill="none" stroke="url(#nk-smusso)" stroke-width="15"/></g>
<path d="${FACCIA}" fill="url(#nk-faccia)" stroke="#1B1C28" stroke-width="1.500"/>
<path d="M126 14C133 30 133 74 126 95 120 74 120 30 126 14Z" fill="url(#nk-cresta)"/><g fill="#090A0F"><ellipse cx="125" cy="23.300" rx="5" ry="2"/><ellipse cx="125" cy="38.300" rx="5.200" ry="2.200"/><ellipse cx="124.600" cy="53.200" rx="3.200" ry="2.200"/><ellipse cx="124.600" cy="68" rx="3.200" ry="2.200"/><ellipse cx="125" cy="82.500" rx="5" ry="2.200"/></g>
<rect x="88.500" y="108.500" width="75.500" height="15.500" rx="1.200" fill="url(#nk-incavo)"/><path d="M89 109H163.500" stroke="#0B0D18" stroke-width="1.200"/><text x="92" y="121.200" font-size="13" font-weight="900" textLength="68.500" lengthAdjust="spacingAndGlyphs" fill="#F4F4FA">NOKIA</text>
<path d="${SCHERMO}" fill="none" stroke="#1D1F33" stroke-width="9" filter="url(#nk-velo)"/><path d="M215.500 150C220 180 217 235 208 262" fill="none" stroke="#8C91AC" stroke-width="2.200" stroke-linecap="round" filter="url(#nk-velo)"/>
<path d="${SCHERMO}" fill="url(#nk-schermo)" stroke="#10120F" stroke-width="1.200"/><g clip-path="url(#nk-c2)"><path d="${SCHERMO}" fill="none" stroke="#3F6326" stroke-width="7" opacity=".75" filter="url(#nk-velo)"/><path d="M210 158C210.500 200 208.500 240 205 266" fill="none" stroke="#D9E5BE" stroke-width="1.400"/></g>
<path d="${NAVI}" fill="url(#nk-tasto)" stroke="#1A1A1A" stroke-width="2"/><path d="M107 306.200Q126 309.500 145 306.200" fill="none" stroke="#2E9ADF" stroke-width="4.300" stroke-linecap="round"/>
<g fill="url(#nk-tasto)" stroke="#17181C" stroke-width="1.900" stroke-linejoin="round"><path d="M43 315.500L54 309.300Q57 308 60 311 71 321.500 85 327 90 329.500 87.500 333.500L75 350Q73 352 70.500 349.500 54 336 42.500 319.500 41 317 43 315.500Z"/><path d="M144 331.500Q172 327 191 309.500 195 306.800 199 309L209 315Q212.500 317 210 320.500 188 357 149 367 145.500 367.500 145 364.500L140 337Q139.500 332.500 144 331.500Z"/></g>
${segno('M64.500 322.600C58 321.500 58 334.500 65 333.600', 2.300)}${segno('M188.500 319.600Q193 318.500 197 318.600 197.800 322 197.600 326.500M156.600 341Q155 346 155.300 349.600 159 350 164 349.300', 2.100)}
${TASTI}
<g fill="${INCHIOSTRO}" font-weight="700">${[['1', 42.5, 385], ['2', 116, 398], ['3', 208, 385], ['4', 46.5, 425.5], ['5', 117, 438.5], ['6', 205.5, 425], ['7', 49, 464.5], ['8', 117, 479], ['9', 203.5, 464.5], ['0', 117.5, 519]].map(([t, x, y]) => scritta(x, y, t, 13)).join('')}${[['abc', 133.5, 398], ['def', 190, 391.5], ['ghi', 63, 432], ['jkl', 134, 438.5], ['mno', 191, 431.5], ['pqrs', 65, 471.5], ['tuv', 133.5, 479], ['wxyz', 188.5, 471.5]].map(([t, x, y]) => scritta(x, y, t, 8.2)).join('')}</g>
${segno('M50.500 388.500a3.300 3.300 0 1 0 6.600 0a3.300 3.300 0 1 0-6.600 0M62 388.500a3.300 3.300 0 1 0 6.600 0a3.300 3.300 0 1 0-6.600 0M53.800 391.800H65.300')}${segno('M47.500 503H60.500M50.700 497.700L57.300 508.300M57.300 497.700L50.700 508.300', 1.800)}${segno('M64.500 509.500H70.500M67.500 506.500V512.500', 1.200)}${segno('M126.500 516V519H137.500V516')}${segno('M196.500 497.500L194.500 506.500M201.200 497.500L199.200 506.500M192.800 500.500H204M192 503.700H203.200', 1.600)}${segno('M181 506L186 509.800H183.700V513H178.300V509.800H176Z', 1.200)}
<g fill="#17181F"><circle cx="118.500" cy="454" r="1"/><circle cx="133" cy="454.200" r="1"/></g></svg>`;

// ---- lo schermo ----
const LARGO = 84, ALTO = 48, FRASE = 'Beh, qua per il momento non ce l\'abbiamo ancora fatta ad arrivare. Però... never give up!!!';
// ogni lettera è una fila di colonne; il bit più basso è il pixel in alto
const LETTERE = { ' ': [0, 0], '!': [95], "'": [5, 3], ',': [80, 48], '.': [96, 96], ':': [54, 54], 0: [62, 65, 65, 62], 1: [66, 127, 64], 2: [98, 81, 73, 70], 3: [34, 73, 73, 54], 4: [24, 20, 18, 127, 16], 5: [39, 69, 69, 57], 6: [60, 74, 73, 48], 7: [1, 113, 9, 7], 8: [54, 73, 73, 54], 9: [6, 73, 41, 30],
    B: [127, 73, 73, 54], I: [65, 127, 65], O: [62, 65, 65, 62], P: [127, 9, 9, 6], R: [127, 9, 25, 102], S: [38, 73, 73, 50], U: [63, 64, 64, 63],
    a: [32, 84, 84, 120], b: [127, 68, 68, 56], c: [56, 68, 68, 40], d: [56, 68, 68, 127], e: [56, 84, 84, 88], f: [4, 126, 5], g: [24, 164, 164, 124], h: [127, 4, 4, 120], i: [125], l: [127], m: [124, 4, 4, 120, 4, 4, 120], n: [124, 4, 4, 120], o: [56, 68, 68, 56], p: [252, 68, 68, 56], q: [56, 68, 68, 252], r: [124, 8, 4], t: [4, 63, 68], u: [60, 64, 64, 124], v: [28, 32, 64, 32, 28], 'ò': [56, 69, 70, 56] };
// in grassetto come il suo: ogni colonna si allarga di un pixel
const colonne = (testo) => [...testo].flatMap((c) => { const l = LETTERE[c]; return [...l, 0].map((v, i) => v | (l[i - 1] || 0)).concat(0); });
const RIGA = colonne(FRASE), NOME = colonne('URBIOS').slice(0, -1);
const LOGO = 'M945.28,614.13 A317.54,317.54 0 1,0 940.29,670.16 A92.62,92.62 0 1,0 757.31,641.74 A211.69,211.69 0 0,1 378.07,741.14 A145.54,145.54 0 0,1 403.97,539.87 L534.29,436.27 A277.85,277.85 0 0,1 783.13,386.57 A105.85,105.85 0 0,1 859.53,478.14 A52.92,52.92 0 0,0 887.94,520.05 A105.85,105.85 0 0,1 945.28,614.13 Z';
// il logo di URBIOS ridotto a pixel, alto `lato`; più largo che alto perché i pixel del 3310 non sono quadrati
const logo = (alto) => {
    const lato = Math.round(alto * 1.19);
    const c = Object.assign(document.createElement('canvas'), { width: lato, height: alto }).getContext('2d'), k = lato / 647.1, h = alto / 647.1;
    c.setTransform(k, 0, 0, h, -304.2 * k, -290.6 * h); c.fill(new Path2D(LOGO));
    const d = c.getImageData(0, 0, lato, alto).data;
    return Array.from({ length: lato * alto }, (_, i) => i).filter((i) => d[i * 4 + 3] > 120).map((i) => [i % lato, Math.floor(i / lato)]);
};

// accensione: il logo, poi il nome con la barra che si riempie, poi la frase che scorre. → la funzione che spegne
const accendi = (tela) => {
    const c = tela.getContext('2d'), PX = 6, PY = 7, grande = logo(40), piccolo = logo(22), inizio = Date.now(), fermo = matchMedia('(prefers-reduced-motion: reduce)').matches;
    tela.width = LARGO * PX; tela.height = ALTO * PY;
    const punto = (x, y, w = 1, h = 1) => c.fillRect(x * PX, y * PY, w * PX, h * PY);
    const testo = (l, x, y, k = 1) => l.forEach((v, i) => { const px = x + i * k; if (px > -k && px < LARGO) for (let b = 0; b < 8; b++) if (v >> b & 1) punto(px, y + b * k, k, k); });
    const disegna = () => {
        const t = Date.now() - inizio - 1100;   // prima finisce di rimbalzare
        c.clearRect(0, 0, tela.width, tela.height); c.fillStyle = '#20270F';
        if (t < 0) return;
        if (t < 1700) return grande.forEach(([x, y]) => punto(x + 18, y + 4));
        if (t < 4600) {
            testo(NOME, Math.round((LARGO - NOME.length * 2) / 2), 10, 2);
            punto(10, 33, 64, 1); punto(10, 39, 64, 1); punto(9, 34, 1, 5); punto(74, 34, 1, 5);
            return punto(11, 35, Math.min(62, Math.floor((t - 1800) / 2500 * 62 / 4) * 4 + 2), 3);
        }
        const s = (t - 4600) / 1000, passo = fermo ? Math.floor(s / 2) * 40 : Math.floor(s * 42), ora = colonne(new Date().toTimeString().slice(0, 5));
        testo(ora, LARGO - 6 - ora.length, 0);
        piccolo.forEach(([x, y]) => punto(x + 29, y + 10));
        [0, 1, 2, 3].forEach((i) => { punto(0, 10 + i * 6, i ? 2 : 3, 5); punto(LARGO - (i ? 2 : 3), 10 + i * 6, i ? 2 : 3, 5); });
        testo(RIGA, (fermo ? 0 : LARGO) - passo % (RIGA.length + LARGO), 38);
    };
    disegna(); const giro = setInterval(disegna, 40);
    return () => clearInterval(giro);
};

// → il telefono al centro e la scelta a destra; `tel` è il telefono vero, che resta acceso sotto mentre si guarda l'altro
export const sceltaTelefono = (tel) => {
    const palco = document.createElement('div'), nav = document.createElement('nav'), nokia = document.createElement('div');
    palco.className = 'pt-palco'; nav.className = 'pt-modelli'; nav.setAttribute('aria-label', 'Scegli il telefono');
    nokia.className = 'pt-nokia'; nokia.hidden = true; nokia.innerHTML = `${NOKIA}<canvas role="img" aria-label="${FRASE}"></canvas>`;
    palco.append(tel, nokia);
    let spegni = () => {};
    const voci = ['iPhone', 'Nokia 3310'].map((nome, i) => {
        const b = document.createElement('button');
        b.type = 'button'; b.textContent = nome; b.setAttribute('aria-pressed', String(!i));
        b.onclick = () => {
            if (b.getAttribute('aria-pressed') === 'true') return;
            voci.forEach((v) => v.setAttribute('aria-pressed', String(v === b)));
            nokia.hidden = !i; tel.inert = !!i; tel.classList.toggle('is-via', !!i);
            spegni(); if (i) spegni = accendi(nokia.querySelector('canvas'));
        };
        return b;
    });
    nav.append(...voci);
    return { palco, nav };
};
