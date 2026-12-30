// I dati delle figure del libro delle formule. Non si scrivono a mano: li produce `figure()` in test/esperimenti.js e test/validazione.test.js li rifà.
// formule: [equazione, [media, dev. st.] uomini, donne]; categorie: [nome, alimenti, media, dev. st.]; ricalcolo: [voce, prima, dopo]; numero: [alimenti, media, dev. st.]
export const PERSONE = { n: 1000, eta: [30, 59], bmi: [19, 32], M: { h: [163, 190], grasso: [12, 30] }, F: { h: [150, 176], grasso: [20, 40] } }; // le persone simulate della figura 1
export const FIGURE = {
    formule: [['mifflin',[1679,177],[1322,154]],['harris',[1747,216],[1394,128]],['katch',[1731,249],[1405,196]],['schofield_30_59',[1803,160],[1425,101]],['schofield_wh_30_59',[1786,159],[1403,95]]],
    categorie: [['Verdure e ortaggi',146,-13.2,9.4],['Legumi',34,-8.3,5.5],['Frutta',94,-3.5,8.3],['Carni fresche',87,0,0.2],['Carni trasformate e conservate',56,0,0.2],['Formaggi e latticini',47,0.1,0.2],['Frattaglie',30,0.2,0.3],['Prodotti della pesca',87,0.2,0.4],['Ricette Italiane',51,0.2,3.2],['Cereali e derivati',87,1.8,4.5],['Dolci',42,3.2,3.5]],
    copertura: [['Calcio',78.7],['Ferro',76.8],['Fosforo',73.3],['Potassio',67.4],['Sodio',66.4],['Riboflavina (B2)',62.9],['Tiamina (B1)',61.4],['Niacina (B3)',56.7],['Fibre',50.7],['Zinco',39.4],['Vitamina A',38.1],['Magnesio',38],['Rame',37],['Vitamina C',31.7],['Selenio',20],['Vitamina E',14.3],['Folati (B9)',11.4],['Manganese',9.2],['Vitamina B6',6.8],['Vitamina B12',3.8],['Biotina (B7)',0.4],['Acido pantotenico (B5)',0.3],['Vitamina D',0.1],['Vitamina K',0],['Iodio',0]],
    ricalcolo: [['kcal',[11.5,7.9],[1.4,0.9]],['c',[13.6,10.6],[2.3,0.8]],['p',[12.1,8.5],[2.4,0.8]],['f',[13.6,9.5],[2.2,0.8]]],
    numero: [[1,11.3,0.8],[2,8.7,0.9],[4,6.6,0.8],[8,4.9,0.6],[16,3.5,0.3],[32,2.5,0.2]],
    distribuzione: {'classi':[0,0.1,0.5,1.5,3.8,8.7,15.5,20,20.1,14.7,8.6,4.1,1.6,0.6,0.1,0.1],'media':0,'ds':3.9},
};
