// Ogni test statistico contro R, su centinaia di campioni casuali di ogni forma: piccoli, con valori ripetuti, sbilanciati, quasi costanti.
// Uso:  node src/research/logic/stats/confronto-r.mjs      (serve Rscript con jsonlite; esce con codice 1 se qualcosa non torna)
// Con valori ripetuti il limite inferiore di R 4.6 per il Wilcoxon appaiato esclude dalla coda il valore osservato: cambiando segno ai dati l'intervallo non si ribalta.
// Si prende quindi il limite superiore dei dati col segno cambiato, che è coerente con il p di R.
// Dove R si ferma perché i dati non variano, anche qui il p deve mancare.
import { spawn } from 'node:child_process';
import { anovaOneWay, anovaWelch, chiSquare, fisherRC, kruskalWallis, levene, mannWhitney, pearson, shapiroWilk, spearman, tTestIndependent, tTestPaired, wilcoxonSigned } from './tests.js';
import { linearRegression } from './regression.js';

let seme = 7; const caso = () => { seme = (seme * 1103515245 + 12345) % 2147483648; return seme / 2147483648; };
const gauss = () => Math.sqrt(-2 * Math.log(caso() + 1e-12)) * Math.cos(2 * Math.PI * caso()), intero = (a, b) => a + Math.floor(caso() * (b - a + 1)), tondo = (x, d) => Number(x.toFixed(d));
const FORME = [(n) => () => tondo(80 + 12 * gauss(), 1), () => () => tondo(5 + 2 * gauss(), 0), () => () => tondo(Math.exp(gauss()), 2), () => () => 7.3, () => () => (caso() < 0.85 ? 3 : 4), () => () => tondo(1e4 + gauss(), 3)];
const campione = (f, n) => { const g = f(n); return Array.from({ length: n }, g); };
const casi = [];
for (let i = 0; i < 900; i++) {
    const f = FORME[i % FORME.length], k = intero(3, 4), n = () => (i % 3 ? intero(3, 14) : intero(15, 60)), sposta = i % 2 ? 0 : tondo(gauss() * 3, 1), m = n();
    const gruppi = Array.from({ length: k }, (_, j) => campione(f, n()).map((x) => tondo(x + j * sposta, 3)));
    const x = campione(f, m), y = x.map((v) => tondo(v + sposta + (i % 5 ? gauss() : 0), 1)), z = campione(FORME[(i + 1) % 3], m), tab = Array.from({ length: intero(2, 3) }, () => Array.from({ length: intero(2, 3) }, () => intero(1, i % 2 ? 6 : 25)));
    casi.push({ intervalli: Math.max(m, gruppi[0].length, gruppi[1].length) <= 14 && i < 600, gruppi, x, y, z, tab: tab.map((r) => r.slice(0, tab[0].length).concat(Array(Math.max(0, tab[0].length - r.length)).fill(2))) });
}
const R = `
suppressWarnings({ library(jsonlite); casi <- fromJSON(file("stdin"), simplifyVector = FALSE)
v <- function(l) as.numeric(unlist(l)); s <- function(e) tryCatch({ r <- e; r <- as.numeric(r); if (any(is.nan(r) | is.na(r))) NA else ifelse(is.finite(r), r, sign(r) * 1e300) }, error = function(z) NA)
i <- function(d, e) if (d$intervalli) s(e) else "salta"
piatto <- function(x) sd(x) <= 1e-10 * max(abs(x))
out <- lapply(casi, function(d) { g <- lapply(d$gruppi, v); a <- g[[1]]; b <- g[[2]]; x <- v(d$x); y <- v(d$y); z <- v(d$z); tb <- do.call(rbind, lapply(d$tab, v))
  yy <- unlist(g); gg <- factor(rep(seq_along(g), sapply(g, length))); w <- round(y - x, 8); nz <- w[w != 0]
  entro <- all(sapply(g, piatto)); med <- unlist(lapply(g, function(q) abs(q - median(q))))
  list(
    welch = s({ r <- t.test(a, b); c(r$statistic, r$parameter, r$p.value, r$conf.int) }), student = s({ r <- t.test(a, b, var.equal = TRUE); c(r$statistic, r$parameter, r$p.value, r$conf.int) }),
    paired = s({ if (piatto(w)) stop(); r <- t.test(w); c(r$statistic, r$parameter, r$p.value, r$conf.int) }),
    mw = s({ if (length(unique(c(a, b))) == 1) stop(); wilcox.test(a, b)$p.value }), wx = s(wilcox.test(nz)$p.value),
    mwi = i(d, { if (length(unique(c(a, b))) == 1) stop(); r <- wilcox.test(round(a * 1000), round(b * 1000), conf.int = TRUE); c(r$conf.int, r$estimate) / 1000 }), wxi = i(d, { q <- round(nz * 1000); r <- wilcox.test(q, conf.int = TRUE); c(-wilcox.test(-q, conf.int = TRUE)$conf.int[2], r$conf.int[2], r$estimate) / 1000 }),
    anova = s({ if (entro) stop(); r <- summary(aov(yy ~ gg))[[1]]; c(r[1, 4], r[1, 5]) }), aw = s({ if (any(sapply(g, piatto))) stop(); r <- oneway.test(yy ~ gg); c(r$statistic, r$parameter, r$p.value) }),
    kw = s({ r <- kruskal.test(yy, gg); c(r$statistic, r$p.value) }), lev = s({ if (sqrt(sum(resid(lm(med ~ gg))^2)) < 1e-9 * max(1, abs(med))) stop(); r <- anova(lm(med ~ gg)); c(r[1, 4], r[1, 5]) }),
    sw = s({ if (piatto(x)) stop(); r <- shapiro.test(x); c(r$statistic, r$p.value) }),
    pe = s({ r <- cor.test(z, y); c(r$estimate, r$p.value) }), sp = s({ r <- cor.test(z, y, method = "spearman"); r$estimate }), spe = s({ if (length(z) > 9 || anyDuplicated(z) || anyDuplicated(y)) stop(); cor.test(z, y, method = "spearman", exact = TRUE)$p.value }),
    chi = s({ r <- chisq.test(tb, correct = FALSE); c(r$statistic, r$p.value) }), fi = s(fisher.test(tb, workspace = 2e7)$p.value),
    lm = s({ if (piatto(y)) stop(); if (sd(x) == 0 || sd(z) == 0) stop(); f <- lm(y ~ x + z); if (anyNA(coef(f)) || sum(resid(f)^2) < 1e-16 * sum((y - mean(y))^2)) stop(); q <- summary(f); c(q$coefficients[2, ], q$coefficients[3, ], q$r.squared, q$fstatistic[1]) })) })
cat(toJSON(out, digits = 12, na = "null", auto_unbox = FALSE)) })`;
const inR = (parte) => new Promise((fatto, no) => {
    const r = spawn('Rscript', ['-e', R]); let fuori = '', errori = '';
    r.stdout.on('data', (x) => { fuori += x; }); r.stderr.on('data', (x) => { errori += x; }); r.on('close', (c) => (c ? no(new Error(errori)) : fatto(JSON.parse(fuori)))); r.stdin.end(JSON.stringify(parte));
});
const PARTI = 4, quanti = Math.ceil(casi.length / PARTI);
const atteso = (await Promise.all(Array.from({ length: PARTI }, (_, k) => inR(casi.slice(k * quanti, (k + 1) * quanti))))).flat(), conta = {}, male = [], ok = (t) => t && !t.error && Number.isFinite(t.p);
const controlla = (i, nome, t, valori) => {
    if (atteso[i][nome][0] === 'salta') return;
    const r = atteso[i][nome].map((x) => (x === null || x === 'NA' ? NaN : x)), manca = !Number.isFinite(r[0]), c = (conta[nome] ||= { uguali: 0, assenti: 0, diversi: 0 });
    if (manca && !ok(t)) { c.assenti += 1; return; }
    const v = ok(t) ? valori(t) : [], giusto = !manca && ok(t) && r.every((x, j) => Math.abs(v[j] - x) <= 2e-4 * Math.max(1, Math.abs(x)) + (nome === 'sw' ? 2e-3 : 0));
    c[giusto ? 'uguali' : 'diversi'] += 1; if (!giusto) male.push([nome, i, r, t?.error || v]);
};
const conT = (t) => [t.stat.value, t.df, t.p, ...t.ci], conStat = (t) => [t.stat.value, t.p], soloP = (t) => [t.p], conHL = (t) => [...(t.ci || [-1e300, 1e300]), t.diff];
casi.forEach(({ gruppi, x, y, z, tab }, i) => {
    const [a, b] = gruppi, g = gruppi.map((values, j) => ({ name: String(j), values }));
    controlla(i, 'welch', tTestIndependent(a, b), conT); controlla(i, 'student', tTestIndependent(a, b, { welch: false }), conT); controlla(i, 'paired', tTestPaired(x, y), conT);
    controlla(i, 'mw', mannWhitney(a, b), soloP); controlla(i, 'wx', wilcoxonSigned(x, y), soloP); controlla(i, 'mwi', mannWhitney(a, b), conHL); controlla(i, 'wxi', wilcoxonSigned(x, y), conHL); controlla(i, 'anova', anovaOneWay(g), conStat); controlla(i, 'aw', anovaWelch(g), (t) => [t.stat.value, ...t.df, t.p]);
    controlla(i, 'kw', kruskalWallis(g), conStat); controlla(i, 'lev', levene(g), conStat); controlla(i, 'sw', shapiroWilk(x), conStat); controlla(i, 'pe', pearson(z, y), conStat);
    controlla(i, 'sp', spearman(z, y), (t) => [t.stat.value]); if (atteso[i].spe[0] !== null) controlla(i, 'spe', spearman(z, y), soloP);
    controlla(i, 'chi', chiSquare({ table: tab }), conStat); controlla(i, 'fi', fisherRC(tab), soloP);
    controlla(i, 'lm', linearRegression(y, { x, z }), (t) => [...[1, 2].flatMap((j) => { const c = t.coefs[j]; return [c.b, c.se, c.t, c.p]; }), t.r2, t.stat.value]);
});
console.table(conta);
male.slice(0, 12).forEach((m) => console.log(...m));
process.exit(male.length ? 1 : 0);
