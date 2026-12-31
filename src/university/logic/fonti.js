// Fonti dei metodi usati dal programma. Nei testi una citazione è la sigla tra quadre, `cita('holm')` → [@holm]:
// nel documento diventa il numero, in ordine di comparsa (stile Vancouver).
import { CITAZIONE } from '../../brand/chiSiamo.js';

// Controllate su PubMed (dicembre 2026). Fanno eccezione, perché non indicizzate, Holm (JSTOR 4615733) e Brzycki (editore). Una fonte nuova va prima verificata
const FONTI = {
    medas: 'Martínez-González MA, García-Arellano A, Toledo E, et al. A 14-item Mediterranean diet assessment tool and obesity indexes among high-risk subjects: the PREDIMED trial. PLoS One. 2012;7(8):e43134. doi:10.1371/journal.pone.0043134',
    weir: 'Weir JB. New methods for calculating metabolic rate with special reference to protein metabolism. J Physiol. 1949;109(1-2):1-9. doi:10.1113/jphysiol.1949.sp004363',
    jpUomini: 'Jackson AS, Pollock ML. Generalized equations for predicting body density of men. Br J Nutr. 1978;40(3):497-504. doi:10.1079/bjn19780152',
    jpDonne: 'Jackson AS, Pollock ML, Ward A. Generalized equations for predicting body density of women. Med Sci Sports Exerc. 1980;12(3):175-81.',
    dw: 'Durnin JV, Womersley J. Body fat assessed from total body density and its estimation from skinfold thickness: measurements on 481 men and women aged from 16 to 72 years. Br J Nutr. 1974;32(1):77-97. doi:10.1079/bjn19740060',
    evans: 'Evans EM, Rowe DA, Misic MM, Prior BM, Arngrímsson SA. Skinfold prediction equation for athletes developed using a four-component model. Med Sci Sports Exerc. 2005;37(11):2006-11. doi:10.1249/01.mss.0000176682.54071.5c',
    withers: 'Withers RT, Craig NP, Bourdon PC, Norton KI. Relative body fat and anthropometric prediction of body density of male athletes. Eur J Appl Physiol Occup Physiol. 1987;56(2):191-200. doi:10.1007/BF00640643',
    reilly: 'Reilly T, George K, Marfell-Jones M, Scott M, Sutton L, Wallace JA. How well do skinfold equations predict percent body fat in elite soccer players? Int J Sports Med. 2009;30(8):607-13. doi:10.1055/s-0029-1202353',
    slaughter: 'Slaughter MH, Lohman TG, Boileau RA, et al. Skinfold equations for estimation of body fatness in children and youth. Hum Biol. 1988;60(5):709-23.',
    siri: 'Siri WE. Body composition from fluid spaces and density: analysis of methods. 1961. Nutrition. 1993;9(5):480-91.',
    brozek: 'Brozek J, Grande F, Anderson JT, Keys A. Densitometric analysis of body composition: revision of some quantitative assumptions. Ann N Y Acad Sci. 1963;110:113-40. doi:10.1111/j.1749-6632.1963.tb17079.x',
    brzycki: 'Brzycki M. Strength testing: predicting a one-rep max from reps-to-fatigue. J Phys Educ Recreat Dance. 1993;64(1):88-90. doi:10.1080/07303084.1993.10606684',
    cooper: 'Cooper KH. A means of assessing maximal oxygen intake. Correlation between field and treadmill testing. JAMA. 1968;203(3):201-4.',
    yoyo: 'Bangsbo J, Iaia FM, Krustrup P. The Yo-Yo intermittent recovery test: a useful tool for evaluation of physical performance in intermittent sports. Sports Med. 2008;38(1):37-51. doi:10.2165/00007256-200838010-00004',
    foster: 'Foster C, Florhaug JA, Franklin J, et al. A new approach to monitoring exercise training. J Strength Cond Res. 2001;15(1):109-15.',
    ciclo: 'Elliott-Sale KJ, Minahan CL, Janse de Jonge XAK, et al. Methodological considerations for studies in sport and exercise science with women as participants. Sports Med. 2021;51(5):843-61. doi:10.1007/s40279-021-01435-8',
    homa: 'Matthews DR, Hosker JP, Rudenski AS, Naylor BA, Treacher DF, Turner RC. Homeostasis model assessment: insulin resistance and beta-cell function from fasting plasma glucose and insulin concentrations in man. Diabetologia. 1985;28(7):412-9. doi:10.1007/BF00280883',
    ipaq: 'Craig CL, Marshall AL, Sjöström M, et al. International physical activity questionnaire: 12-country reliability and validity. Med Sci Sports Exerc. 2003;35(8):1381-95. doi:10.1249/01.MSS.0000078924.61453.FB',
    CONSORT: 'Hopewell S, Chan AW, Collins GS, et al. CONSORT 2025 statement: updated guideline for reporting randomised trials. BMJ. 2025;389:e081123. doi:10.1136/bmj-2024-081123',
    crossover: 'Dwan K, Li T, Altman DG, Elbourne D. CONSORT 2010 statement: extension to randomised crossover trials. BMJ. 2019;366:l4378. doi:10.1136/bmj.l4378',
    STROBE: 'von Elm E, Altman DG, Egger M, et al. The Strengthening the Reporting of Observational Studies in Epidemiology (STROBE) statement: guidelines for reporting observational studies. PLoS Med. 2007;4(10):e296. doi:10.1371/journal.pmed.0040296',
    TREND: 'Des Jarlais DC, Lyles C, Crepaz N; TREND Group. Improving the reporting quality of nonrandomized evaluations of behavioral and public health interventions: the TREND statement. Am J Public Health. 2004;94(3):361-6. doi:10.2105/ajph.94.3.361',
    minimizzazione: 'Pocock SJ, Simon R. Sequential treatment assignment with balancing for prognostic factors in the controlled clinical trial. Biometrics. 1975;31(1):103-15.',
    borm: 'Borm GF, Fransen J, Lemmens WA. A simple sample size formula for analysis of covariance in randomized clinical trials. J Clin Epidemiol. 2007;60(12):1234-8. doi:10.1016/j.jclinepi.2007.02.006',
    cohen: 'Cohen J. A power primer. Psychol Bull. 1992;112(1):155-9. doi:10.1037/0033-2909.112.1.155',
    mmrm: 'Mallinckrodt CH, Clark SW, Carroll RJ, Molenbergh G. Assessing response profiles from incomplete longitudinal clinical trial data under regulatory considerations. J Biopharm Stat. 2003;13(2):179-90. doi:10.1081/BIP-120019265',
    kr: 'Kenward MG, Roger JH. Small sample inference for fixed effects from restricted maximum likelihood. Biometrics. 1997;53(3):983-97.',
    holm: 'Holm S. A simple sequentially rejective multiple test procedure. Scand J Stat. 1979;6(2):65-70.',
    urbios: CITAZIONE.apa.join(''),
};

export const cita = (...ids) => `[@${ids.join(';')}]`;
// «URBIOS (Falcioni et al., 2027) [3]»
export const URBIOS = `URBIOS ${CITAZIONE.nelTesto} ${cita('urbios')}`;
// [1, 2, 3, 5] → «1-3, 5»
const compatta = (n) => { const l = [...new Set(n)].sort((a, b) => a - b), out = []; for (let i = 0; i < l.length; i++) { let j = i; while (l[j + 1] === l[j] + 1) j++; out.push(j - i > 1 ? `${l[i]}-${l[j]}` : l.slice(i, j + 1).join(', ')); i = j; } return out.join(', '); };
// numera le citazioni dei blocchi di testo → { blocchi, fonti: [riferimento] }
export const numera = (blocchi) => {
    const ordine = [], n = (id) => { let i = ordine.indexOf(id); if (i < 0) i = ordine.push(id) - 1; return i + 1; };
    const fatti = blocchi.map((b) => (b.tipo === 'testo' ? { ...b, testo: b.testo.replace(/\[@([^\]]+)\]/g, (_, ids) => `[${compatta(ids.split(';').map(n))}]`) } : b));
    return { blocchi: fatti, fonti: ordine.map((id) => FONTI[id]) };
};
