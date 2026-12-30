// I coefficienti delle equazioni del metabolismo basale, per i testi del libro delle formule. Il calcolo del piano è in clinicalFormulas.js:
// sono due trascrizioni indipendenti e i test le confrontano. Gli id schofield_18_29 e simili sono le equazioni FAO/OMS/UNU 1985 (nomi storici).
// RMR = w × peso + h × altezza + a × età + k, per uomo e donna
export const METABOLISMO = {
    mifflin: { nome: 'Mifflin-St Jeor', M: { w: 10, h: 6.25, a: -5, k: 5 }, F: { w: 10, h: 6.25, a: -5, k: -161 } },
    harris: { nome: 'Harris-Benedict', M: { w: 13.397, h: 4.799, a: -5.677, k: 88.362 }, F: { w: 9.247, h: 3.098, a: -4.33, k: 447.593 } },
    fao_0_12_formula: { nome: 'FAO, 0-12 mesi, allattamento artificiale', M: { w: 95 }, F: { w: 95 } },
    fao_0_12_breast: { nome: 'FAO, 0-12 mesi, allattamento al seno', M: { w: 85 }, F: { w: 85 } },
    schofield_0_3: { nome: 'FAO/OMS/UNU, 0-2 anni', M: { w: 60.9, k: -54 }, F: { w: 61, k: -51 } },
    schofield_3_9: { nome: 'FAO/OMS/UNU, 3-9 anni', M: { w: 22.7, k: 495 }, F: { w: 22.5, k: 499 } },
    schofield_10_17: { nome: 'FAO/OMS/UNU, 10-17 anni', M: { w: 17.5, k: 651 }, F: { w: 12.2, k: 746 } },
    schofield_18_29: { nome: 'FAO/OMS/UNU, 18-29 anni', M: { w: 15.3, k: 679 }, F: { w: 14.7, k: 496 } },
    schofield_30_59: { nome: 'FAO/OMS/UNU, 30-59 anni', M: { w: 11.6, k: 879 }, F: { w: 8.7, k: 829 } },
    schofield_60: { nome: 'FAO/OMS/UNU, da 60 anni', M: { w: 13.5, k: 487 }, F: { w: 10.5, k: 596 } },
    schofield_wh_18_29: { nome: 'Schofield con altezza, 18-29 anni', M: { w: 15.057, h: -0.1004, k: 705.8 }, F: { w: 13.623, h: 2.83, k: 98.2 } },
    schofield_wh_30_59: { nome: 'Schofield con altezza, 30-59 anni', M: { w: 11.472, h: -0.0263, k: 877.2 }, F: { w: 8.126, h: 0.0143, k: 843.7 } },
};
export const applicaMetabolismo = (c, { w, h, a }) => (c.w || 0) * w + (c.h || 0) * h + (c.a || 0) * a + (c.k || 0);
