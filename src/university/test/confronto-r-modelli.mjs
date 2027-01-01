// I modelli di University contro R, su studi casuali: ANCOVA, modello misto (MMRM con Kenward-Roger), crossover 2×2, rischi, Holm e numerosità.
// Uso:  node src/university/test/confronto-r-modelli.mjs      (serve Rscript con jsonlite e nlme; esce con codice 1 se qualcosa non torna)
// Riferimenti: lm e anova per ANCOVA e crossover; nlme::gls per le stime del modello misto; Kenward-Roger (1997) scritto in R per esteso, con le matrici intere;
// glm per odds ratio e rischio relativo, prop.test per Wilson, p.adjust per Holm; t, F non centrali e power.prop.test per la potenza.
import { spawn } from 'node:child_process';
import { ancova, crossover22, holm, risultato } from '../logic/dati.js';
import { numerosita } from '../logic/campione.js';
import { creaStudio, nuovoSoggetto } from '../logic/studio.js';
import { dueRischi, wilson } from '../../research/logic/stats/tests.js';

let seme = 5; const caso = () => { seme = (seme * 16807) % 2147483647; return seme / 2147483647; };
const gauss = (m = 0, ds = 1) => m + ds * Math.sqrt(-2 * Math.log(caso())) * Math.cos(2 * Math.PI * caso()), intero = (a, b) => a + Math.floor(caso() * (b - a + 1)), scelto = (l) => l[intero(0, l.length - 1)];

// ---------------- studi casuali ----------------
const rct = (i) => {
    const bracci = i % 2 ? 3 : 2, visite = scelto([3, 4]), n = bracci * intero(8, 22), strati = i % 3 === 0, mancanti = i % 4 === 0 ? 0 : 0.12;
    const s = creaStudio({ titolo: 'P', disegno: 'prepost_gruppi', moduli: ['proprie'], primario: 'x', test: 'mmrm' });
    s.variabili = [{ key: 'x', label: 'X', type: 'num' }]; s.popolazione = 'tutti'; s.random = strati ? { metodo: 'blocchi', strati: [{ key: 'sesso' }], rapporto: {}, seme: '1', blocchi: [2] } : {};
    s.tempi = Array.from({ length: visite }, (_, k) => ({ id: `t${k}`, nome: `V${k}`, settimana: String(k * 4) })); s.gruppi = Array.from({ length: bracci }, (_, k) => ({ id: `g${k}`, nome: `B${k}`, cosa: '' }));
    const righe = Array.from({ length: n }, (_, j) => {
        const g = j % bracci, u = gauss(0, 6), sesso = caso() < 0.5 ? 'F' : 'M', y = s.tempi.map((_, k) => (k && caso() < mancanti ? null : Number((75 + u + (sesso === 'M' ? 3 : 0) - k * (1 + g) * 0.8 + gauss(0, 1.5 + k * 0.5)).toFixed(1))));
        s.soggetti.push({ ...nuovoSoggetto(s), sesso, eta: '40', gruppo: `g${g}`, consenso: '2026-01-01', valori: Object.fromEntries(y.map((v, k) => [`t${k}`, v === null ? {} : { x: String(v) }])) });
        return { g, sesso, y };
    });
    return { s, r: { bracci, visite, strati, righe } };
};
const studi = Array.from({ length: 120 }, (_, i) => rct(i));
const incroci = Array.from({ length: 150 }, () => { const n = intero(6, 30), seq = Array.from({ length: n }, (_, i) => (i % 2 ? 'BA' : 'AB')); return { seq, pre: seq.map(() => Number(gauss(50, 8).toFixed(1))), post: seq.map(() => Number(gauss(52, 8).toFixed(1))) }; });
const tabelle = Array.from({ length: 150 }, () => { const n1 = intero(12, 80), n2 = intero(12, 80); return { a: intero(2, n1 - 2), n1, c: intero(2, n2 - 2), n2 }; });
const potenze = Array.from({ length: 300 }, (_, i) => {
    const comune = { alfa: scelto([0.01, 0.05, 0.1]), potenza: scelto([0.8, 0.85, 0.9, 0.95]), perdita: 0 }, d = Number((0.2 + caso() * 0.9).toFixed(2));
    if (i % 5 === 0) return { ...comune, modello: 'appaiato', delta: d, ds: 1 };
    if (i % 5 === 1) { const p1 = Number((0.1 + caso() * 0.35).toFixed(2)); return { ...comune, modello: 'prop', p1, p2: Number((p1 + 0.12 + caso() * 0.3).toFixed(2)), bracci: 2 }; }
    if (i % 5 === 2) return { ...comune, modello: 'gruppi', delta: d, ds: 1, bracci: intero(3, 5) };
    return { ...comune, modello: 'gruppi', delta: d, ds: 1, bracci: 2, ...(i % 5 === 3 ? { rapporto: scelto([[2, 1], [3, 1], [3, 2]]) } : {}) };
}).map((x) => ({ ...x, n: numerosita(x).base }));

const R = `
suppressWarnings({ library(jsonlite); library(nlme); d <- fromJSON(file("stdin"), simplifyVector = FALSE); v <- function(l) as.numeric(sapply(l, function(x) if (is.null(x)) NA else x))
tr <- function(M) sum(diag(M))
kr <- function(X, V, ids, vis, L) { T <- nrow(V); p <- ncol(X); G <- list(); for (a in 1:T) for (b in 1:a) { M <- matrix(0, T, T); M[a, b] <- M[b, a] <- 1; G[[length(G) + 1]] <- M }; K <- length(G)
  S <- lapply(split(seq_along(ids), ids), function(k) list(X = X[k, , drop = FALSE], t = vis[k])); Phi <- matrix(0, p, p); P <- rep(list(matrix(0, p, p)), K); Q <- matrix(rep(list(matrix(0, p, p)), K * K), K, K); TT <- matrix(0, K, K)
  for (s in S) { Vi <- solve(V[s$t, s$t, drop = FALSE]); Phi <- Phi + t(s$X) %*% Vi %*% s$X; A <- lapply(G, function(g) Vi %*% g[s$t, s$t, drop = FALSE])
    for (i in 1:K) { P[[i]] <- P[[i]] - t(s$X) %*% A[[i]] %*% Vi %*% s$X; for (j in 1:K) { Q[[i, j]] <- Q[[i, j]] + t(s$X) %*% A[[i]] %*% A[[j]] %*% Vi %*% s$X; TT[i, j] <- TT[i, j] + tr(A[[i]] %*% A[[j]]) } } }
  Phi <- solve(Phi); I <- matrix(0, K, K); for (i in 1:K) for (j in 1:K) I[i, j] <- (TT[i, j] - 2 * tr(Phi %*% Q[[i, j]]) + tr(Phi %*% P[[i]] %*% Phi %*% P[[j]])) / 2; W <- solve(I)
  La <- matrix(0, p, p); for (i in 1:K) for (j in 1:K) La <- La + W[i, j] * (Q[[i, j]] - P[[i]] %*% Phi %*% P[[j]]); PA <- Phi + 2 * Phi %*% La %*% Phi
  function(L, b) { l <- nrow(L); Th <- t(L) %*% solve(L %*% Phi %*% t(L)) %*% L; A1 <- A2 <- 0; for (i in 1:K) for (j in 1:K) { Mi <- Th %*% Phi %*% P[[i]] %*% Phi; Mj <- Th %*% Phi %*% P[[j]] %*% Phi; A1 <- A1 + W[i, j] * tr(Mi) * tr(Mj); A2 <- A2 + W[i, j] * tr(Mi %*% Mj) }
    B <- (A1 + 6 * A2) / (2 * l); g <- ((l + 1) * A1 - (l + 4) * A2) / ((l + 2) * A2); q <- 3 * l + 2 * (1 - g); c1 <- g / q; c2 <- (l - g) / q; c3 <- (l + 2 - g) / q; E <- 1 / (1 - A2 / l); Va <- 2 / l * (1 + c1 * B) / ((1 - c2 * B)^2 * (1 - c3 * B)); rho <- Va / (2 * E^2); m <- 4 + (l + 2) / (l * rho - 1); lam <- m / (E * (m - 2))
    F <- lam / l * c(t(L %*% b) %*% solve(L %*% PA %*% t(L)) %*% (L %*% b)); list(F = F, df = m, p = pf(F, l, m, lower.tail = FALSE), es = sqrt(diag(L %*% PA %*% t(L)))) } }
studio <- function(s) { Y <- do.call(rbind, lapply(s$righe, function(r) v(r$y))); g <- factor(sapply(s$righe, function(r) r$g)); se <- factor(sapply(s$righe, function(r) r$sesso)); T <- s$visite; fin <- Y[, T]; base <- Y[, 1]; k <- s$bracci; gr <- relevel(g, ref = k)
  strato <- s$strati && length(unique(se[!is.na(fin)])) > 1
  f <- if (strato) lm(fin ~ gr + base + se) else lm(fin ~ gr + base); q <- summary(f)$coefficients; f0 <- if (strato) lm(fin ~ base + se, subset = !is.na(fin)) else lm(fin ~ base, subset = !is.na(fin)); an <- anova(f0, f)
  ci <- confint(f)[2, ]; anc <- if (k == 2) c(q[2, c(1, 3, 4)], ci) else c(an$F[2], an$"Pr(>F)"[2], q[2, c(1, 4)], ci)
  L <- data.frame(y = c(Y[, -1]), id = rep(seq_along(g), T - 1), v = rep(1:(T - 1), each = length(g)), g = rep(g, T - 1), b = rep(base, T - 1), se = rep(se, T - 1)); ha <- ave(!is.na(L$y), L$id, FUN = any) > 0; L <- L[ha, ]; u <- !duplicated(L$id); L$b <- L$b - mean(L$b[u]); L$m <- (L$se == "M") - mean((L$se == "M")[u]); L <- L[!is.na(L$y), ]; L <- L[order(L$id, L$v), ]; L$fv <- factor(L$v)
  mo <- tryCatch({ con <- glsControl(maxIter = 300, msMaxIter = 600, tolerance = 1e-10, msTol = 1e-12); X <- if (s$strati && any(L$m != 0)) model.matrix(~ 0 + fv:g + b:fv + m, L) else model.matrix(~ 0 + fv:g + b:fv, L); nomi <- colnames(X)
    dati <- data.frame(y = L$y, id = L$id, v = L$v, fv = L$fv); dati$X <- X; m <- gls(y ~ 0 + X, dati, correlation = corSymm(form = ~ v | id), weights = varIdent(form = ~ 1 | fv), method = "REML", control = con)
    C <- as.matrix(corMatrix(Initialize(corSymm(value = coef(m$modelStruct$corStruct, unconstrained = FALSE), form = ~ v), data.frame(v = 1:(T - 1))))); w <- coef(m$modelStruct$varStruct, unconstrained = FALSE, allCoef = TRUE)[as.character(1:(T - 1))]; V <- m$sigma^2 * C * outer(w, w)
    n1 <- function(gi) { r <- rep(0, ncol(X)); r[which(nomi == paste0("fv", T - 1, ":g", gi))] <- 1; r }; prova <- kr(X, V, L$id, L$v); b <- unname(coef(m)); c1 <- rbind(n1(0) - n1(k - 1)); a <- prova(c1, b); tu <- prova(do.call(rbind, lapply(0:(k - 2), function(j) n1(j) - n1(k - 1))), b)
    c(sum(c1 * b), a$es, a$df, a$p, tu$F, tu$df, tu$p) }, error = function(e) NA)
  list(ancova = unname(anc), misto = unname(mo)) }
potenza <- function(x) { a <- x$alfa; n <- x$n; if (x$modello == "prop") power.prop.test(n, x$p1, x$p2, a)$power else if (x$modello == "appaiato") { q <- qt(1 - a / 2, n - 1); l <- x$delta * sqrt(n); pt(q, n - 1, l, lower.tail = FALSE) + pt(-q, n - 1, l) } else if (x$bracci > 2) { k <- x$bracci; mu <- c(0, rep(x$delta / 2, k - 2), x$delta); pf(qf(1 - a, k - 1, k * (n - 1)), k - 1, k * (n - 1), n * sum((mu - mean(mu))^2), lower.tail = FALSE) } else { w <- if (is.null(x$rapporto)) c(1, 1) else v(x$rapporto); n1 <- n * w[1]; n2 <- n * w[2]; g <- n1 + n2 - 2; q <- qt(1 - a / 2, g); l <- x$delta / sqrt(1 / n1 + 1 / n2); pt(q, g, l, lower.tail = FALSE) + pt(-q, g, l) } }
out <- list(studi = lapply(d$studi, studio),
  incroci = lapply(d$incroci, function(x) { s <- unlist(x$seq); A <- v(x$pre); B <- v(x$post); n <- length(s); e <- data.frame(y = c(A, B), id = factor(rep(1:n, 2)), tr = rep(c("A", "B"), each = n), pe = factor(c(ifelse(s == "AB", 1, 2), ifelse(s == "AB", 2, 1)))); f <- lm(y ~ id + pe + tr, e); q <- summary(f)$coefficients; c(q["trB", c(1, 3, 4)], confint(f)["trB", ], q["pe2", c(1, 4)]) }),
  tabelle = lapply(d$tabelle, function(x) { y <- cbind(c(x$a, x$c), c(x$n1 - x$a, x$n2 - x$c)); g <- c(1, 0); o <- glm(y ~ g, family = binomial, control = list(epsilon = 1e-12)); r <- glm(y ~ g, family = binomial("log"), start = c(log(x$c / x$n2), log((x$a / x$n1) / (x$c / x$n2))), control = list(epsilon = 1e-12)); c(exp(coef(o)[2]), exp(confint.default(o)[2, ]), exp(coef(r)[2]), exp(confint.default(r)[2, ]), prop.test(x$a, x$n1, correct = FALSE)$conf.int) }),
  holm = lapply(d$holm, function(p) p.adjust(v(p), "holm")), potenze = sapply(d$potenze, potenza))
cat(toJSON(out, digits = 12, na = "null")) })`;
const inR = (dati) => new Promise((fatto, no) => { const r = spawn('Rscript', ['-e', R]); let fuori = '', errori = ''; r.stdout.on('data', (x) => { fuori += x; }); r.stderr.on('data', (x) => { errori += x; }); r.on('close', (c) => (c ? no(new Error(errori)) : fatto(JSON.parse(fuori)))); r.stdin.end(JSON.stringify(dati)); });
const pHolm = Array.from({ length: 150 }, () => Array.from({ length: intero(2, 8) }, () => caso() ** 3)), PARTI = 4, pezzo = Math.ceil(studi.length / PARTI);
const parti = await Promise.all(Array.from({ length: PARTI }, (_, k) => inR({ studi: studi.slice(k * pezzo, (k + 1) * pezzo).map((x) => x.r), ...(k ? { incroci: [], tabelle: [], holm: [], potenze: [] } : { incroci, tabelle, holm: pHolm, potenze }) })));
const rif = { ...parti[0], studi: parti.flatMap((p) => p.studi) };

// ---------------- confronto ----------------
const conta = {}, male = [];
const torna = (nome, i, mio, suo, tol = 1e-5) => { const c = (conta[nome] ||= { uguali: 0, 'non stimabili': 0, diversi: 0 }); if (!suo || suo.some((x) => x === null)) { c['non stimabili'] += 1; return; } const ok = suo.length === mio.length && suo.every((x, j) => Math.abs(mio[j] - x) <= tol * Math.max(1, Math.abs(x))); c[ok ? 'uguali' : 'diversi'] += 1; if (!ok) male.push([nome, i, mio, suo]); };
studi.forEach(({ s, r }, i) => {
    const a = ancova(s, 'x'), q = rif.studi[i], primaUltima = (l) => l.find((c) => c.x === 'B0' && c.y === `B${r.bracci - 1}`).r;
    if (r.bracci === 2) torna('ANCOVA, 2 bracci', i, [a.diff, a.stat.value, a.p, ...a.ci], q.ancova); else { const c = primaUltima(a.coppie); torna('ANCOVA, 3 bracci', i, [a.stat.value, a.p, c.diff, c.p, ...c.ci], q.ancova); }
    const m = risultato(s, 'x').misto, nome = `Modello misto, ${r.bracci} bracci`; if (!m || /simmetria/.test(m.checks[0])) { (conta[nome] ||= { uguali: 0, 'non stimabili': 0, diversi: 0 })['non stimabili'] += 1; return; }
    const c = r.bracci === 2 ? m.main : primaUltima(m.coppie), es = (c.ci[1] - c.diff), F = r.bracci === 2 ? [c.stat.value ** 2, c.df, c.p] : [m.main.stat.value, m.main.df[1], m.main.p], t = r.bracci === 2 ? c.stat.value : c.t;
    torna(nome, i, [c.diff, es > 0 ? c.diff / t : NaN, c.df, c.p, ...F], q.misto, 1e-3);
});
incroci.forEach((x, i) => { const r = crossover22({ ...x, codes: [] }, 'parametric'); torna('Crossover 2×2', i, [r.res.main.diff, r.res.main.stat.value, r.res.main.p, ...r.res.main.ci, r.periodo.diff, r.periodo.p], rif.incroci[i]); });
tabelle.forEach((x, i) => { const r = dueRischi(x.a, x.n1, x.c, x.n2); torna('Odds ratio, rischio relativo, Wilson', i, [r.or.value, ...r.or.ci, r.rr.value, ...r.rr.ci, ...wilson(x.a, x.n1)], rif.tabelle[i]); });
pHolm.forEach((l, i) => torna('Correzione di Holm', i, holm(l.map((p) => ({ r: { p } }))).map((x) => x.p), rif.holm[i], 1e-9));
// la numerosità consigliata raggiunge la potenza chiesta, secondo la distribuzione esatta
const scarti = potenze.map((x, i) => rif.potenze[i] - x.potenza); potenze.forEach((x, i) => { const c = (conta['Numerosità: potenza raggiunta'] ||= { uguali: 0, 'non stimabili': 0, diversi: 0 }), ok = scarti[i] > -0.01; c[ok ? 'uguali' : 'diversi'] += 1; if (!ok) male.push(['numerosità', i, x, rif.potenze[i]]); });
console.table(conta); console.log(`Numerosità: potenza esatta meno potenza chiesta, da ${Math.min(...scarti).toFixed(4)} a ${Math.max(...scarti).toFixed(4)}.`);
male.slice(0, 14).forEach((m) => console.log(...m)); process.exit(male.length ? 1 : 0);
