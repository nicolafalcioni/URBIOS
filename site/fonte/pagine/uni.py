# Le pagine di URBIOS x University. Uso: python3 site/fonte/pagine/uni.py (poi pro.py, che aggiunge le anteprime dei collegamenti, e legami.py). Stile in site/uni.css
# Regola: una schermata per pagina, con testo breve a sinistra, un'immagine a destra (schema disegnato qui, o il programma vero a finestra intera: node site/fonte/uni-schermo.mjs)
# e in basso la fascia con le sette funzioni. Niente simulatori, niente slogan, nessun collegamento a pagine fuori da University. Terminologia da protocollo.
import math
from pagine import *
PORTA='professionista/#university'
FRASE='Progettazione, conduzione e analisi statistica di studi sperimentali e osservazionali.'
apri=f'<a class="tasto" href="{PORTA}">Apri il programma</a>'
dopo=lambda h,n:f'<a class="dopo" href="{h}">{n}</a>'
STILE='\n<link rel="stylesheet" href="uni.css">'
# il marchio e' quello del programma: logo di URBIOS, poi «URBIOS x University»
MARCHIO=f'<span class="marchio">{SVG}<span><b>URBIOS</b> <i>×</i> University</span></span>'

# --- gli schemi ---  classi: a = intervento, b = controllo, t = testo, m = testo tenue, lm = campitura lime
def schema(w,h,corpo,nome): return f'<figure class="schema" role="img" aria-label="{nome}"><svg viewBox="0 0 {w} {h}">{corpo}</svg></figure>'
n1=lambda v:f'{v:.1f}'.rstrip('0').rstrip('.')
def curva(x1,y1,x2,y2,vert=False):
    if vert: m=(y1+y2)/2; return f'M{n1(x1)} {n1(y1)}C{n1(x1)} {n1(m)} {n1(x2)} {n1(m)} {n1(x2)} {n1(y2)}'
    m=(x1+x2)/2; return f'M{n1(x1)} {n1(y1)}C{n1(m)} {n1(y1)} {n1(m)} {n1(y2)} {n1(x2)} {n1(y2)}'
def linea(d,c,r=0): return f'<path class="{c}" pathLength="1" style="--r:{r:.2f}s" d="{d}"/>'
def punto(x,y,c,r=5): return f'<circle class="{c}" cx="{n1(x)}" cy="{n1(y)}" r="{r}"/>'
def scritta(x,y,t,c='t',a='middle'): return f'<text class="{c}" x="{x}" y="{y}" text-anchor="{a}">{t}</text>'

# il flusso dei partecipanti: una linea a testa, dall'arruolamento alla randomizzazione, poi le visite; chi esce si ferma prima
def flusso():
    ordine='abbabaabbaababbaabbabaab'; n=len(ordine); s=''; p=''; ia=ib=0; fine={3:520,8:400,14:520,21:640}
    for i,c in enumerate(ordine):
        y0=150+i*200/(n-1)
        if c=='a': y=64+ia*14; ia+=1
        else: y=282+ib*14; ib+=1
        xf=fine.get(i,760)
        s+=linea(f'M20 {n1(y0)}H150'+curva(150,y0,330,y)[len(f'M{n1(150)} {n1(y0)}'):]+f'H{xf}',c,i*.02)
        p+=punto(xf,y,'p'+c if xf==760 else 'fuori',4.6 if xf==760 else 3.4)
    v=''.join(f'<path class="tacca" d="M{x} 64V460"/>' for x in (330,473,616,760))
    return schema(790,500,v+s+p+scritta(20,490,'Arruolamento','m','start')+scritta(330,490,'Basale','m')+scritta(473,490,'Visita 1','m')+scritta(616,490,'Visita 2','m')+scritta(760,490,'Visita 3','m')
      +scritta(768,44,'Intervento','t','end')+scritta(768,262,'Controllo','t','end'),'Flusso dei partecipanti: arruolamento, randomizzazione in due bracci, visite e uscite dallo studio')

# i sei disegni di studio
def disegni():
    P=lambda x,y,c:punto(x,y,c,8); L=lambda d,c='a':linea(d,c)
    d=[('RCT a bracci paralleli',L('M0 50H80')+L(curva(80,50,190,12)+'H300')+L(curva(80,50,190,88)+'H300','b')+P(0,50,'pn')+P(300,12,'pa')+P(300,88,'pb')),
       ('Crossover',L('M0 12H90'+curva(90,12,210,88)[6:]+'H300')+L('M0 88H90'+curva(90,88,210,12)[6:]+'H300','b')+P(0,12,'pa')+P(0,88,'pb')+P(300,88,'pa')+P(300,12,'pb')),
       ('Pre-post','<path class="tacca" d="M150 0V100"/>'+L('M0 50H300')+P(0,50,'pb')+P(300,50,'pa')),
       ('Longitudinale',L('M0 50H300')+''.join(P(x,50,'pa') for x in (0,75,150,225,300))),
       ('Trasversale','<path class="tacca" d="M150 -10V110"/>'+''.join(P(x,y,'pa' if x==150 else 'pb') for x in range(0,301,50) for y in (12,50,88))),
       ('Caso-controllo','<path class="tacca" d="M150 -10V110"/>'+''.join(P(x,y,'pa' if x<150 else 'pb') for x in (0,40,80,120,180,220,260,300) for y in (12,50,88)))]
    return schema(760,500,''.join(f'<g transform="translate({12+(i%2)*430} {12+(i//2)*172})">{s}{scritta(-8,134,n,"t","start")}</g>' for i,(n,s) in enumerate(d)),'Sei disegni di studio: '+', '.join(n for n,_ in d))

# le due distribuzioni della statistica test, potenza 80% con alfa 5% a due code: la distanza tra le curve e' 1,96 + 0,84 errori standard
def potenza():
    u=92; X=lambda z:225+z*u; base=400; G=lambda z,m:base-300*math.exp(-(z-m)**2/2); D=1.96+.8416
    def c(m,a,b): return [(X(a+(b-a)*k/90),G(a+(b-a)*k/90,m)) for k in range(91)]
    tr=lambda q:'L'.join(f'{n1(x)} {n1(y)}' for x,y in q)
    area=lambda q,cl:f'<path class="{cl}" d="M{n1(q[0][0])} {base}L{tr(q)}L{n1(q[-1][0])} {base}Z"/>'
    k=X(1.96)
    return schema(790,500,area(c(D,1.96,D+3.1),'lm')+area(c(D,-.4,1.96),'gr')+area(c(0,1.96,3.1),'ne')+linea('M'+tr(c(0,-2.4,3.3)),'b')+linea('M'+tr(c(D,-.5,D+3.2)),'a',.2)
      +f'<path class="asse" d="M4 {base}H786"/><path class="soglia" d="M{n1(k)} 60V{base}"/>'
      +f'<path class="asse" d="M{n1(X(0))} 78H{n1(X(D))}M{n1(X(0))} 72V84M{n1(X(D))} 72V84"/>'
      +scritta(n1(X(D/2)),66,'Δ')+scritta(n1(X(0)),440,'H₀')+scritta(n1(X(D)),440,'H₁')+scritta(n1(X(D)+34),300,'1 - β')+scritta(n1(X(1.42)),385,'β')+f'<path class="asse" d="M{n1(X(2.12))} 392V418"/>'+scritta(n1(X(2.12)),440,'α/2')+scritta(n1(k+10),50,'Valore critico','m','start'),
      'Distribuzioni della statistica test sotto ipotesi nulla e alternativa, con errore di primo tipo, errore di secondo tipo e potenza')

# blocchi permutati da quattro: ogni blocco ha due assegnazioni per braccio, quindi i bracci restano pari
def blocchi():
    seq=['abba','baab','abab','bbaa','baba','aabb']; s=p=g=''; ia=ib=i=0
    for b,q in enumerate(seq):
        x0=22+b*130; g+=f'<rect class="blocco" x="{x0-16}" y="34" width="{3*28+32}" height="44" rx="22"/>'+scritta(x0+42,20,f'Blocco {b+1}','m')
        for k,c in enumerate(q):
            x=x0+k*28
            if c=='a': xx=34+ia*24; yy=430; ia+=1
            else: xx=478+ib*24; yy=430; ib+=1
            s+=linea(curva(x,56,xx,yy,True),c,i*.03); p+=punto(x,56,'p'+c,7.5)+punto(xx,yy,'p'+c,7.5); i+=1
    return schema(790,500,s+g+p+scritta(26,474,'Intervento, n = 12','t','start')+scritta(470,474,'Controllo, n = 12','t','start'),'Randomizzazione a blocchi permutati di quattro partecipanti in due bracci di pari numerosità')

# la sezione della home (la usa pro.py)
def invito(): return f'<section class="sez pag due gira"><div class="testo"><h2>{MARCHIO}</h2><p>{FRASE}</p><div class=fai>{dopo("university.html","Panoramica")}</div></div>{flusso()}</section>\n'

# --- le pagine --- (pagina, nome, testo, immagine)
pc=lambda f,alt:mac(f'uni-{f}.webp',alt+', studio di esempio con dati simulati')
FASI=[
('uni-protocollo.html','Protocollo','Quesito di ricerca secondo lo schema PICO, disegno dello studio, criteri di eleggibilità, outcome, calendario delle rilevazioni e piano di analisi statistica.',disegni),
('uni-numerosita.html','Numerosità campionaria','Calcolo da differenza attesa, deviazione standard, potenza statistica e drop-out, per medie, proporzioni, misure ripetute e randomizzazione a cluster.',potenza),
('uni-assegnazione.html','Randomizzazione','Semplice, a blocchi permutati, stratificata, a cluster o per minimizzazione. In aperto, in singolo o in doppio cieco, con allocation concealment.',blocchi),
('uni-raccolta.html','Raccolta dei dati','Oltre 400 parametri clinici, antropometrici, nutrizionali e di performance, più quelli definiti dall’utente. Questionari con Google Moduli o su carta, importazione da Excel e CSV.',lambda:pc('raccolta','Elenco dei partecipanti nel programma')),
('uni-analisi.html','Analisi statistica','Test prespecificato nel protocollo, dal t di Welch all’ANCOVA e al modello misto per misure ripetute, con analisi di sensibilità e figure per la pubblicazione.',lambda:pc('analisi','Analisi dell’outcome primario nel programma')),
('uni-risultati.html','Risultati','Materiali e metodi, risultati, figure, tabelle e bibliografia in Word e PDF. Dataset in Excel e CSV con dizionario delle variabili.',lambda:pc('risultati','Documento dei risultati nel programma')),
('uni-integrita.html','Integrità dei dati','Audit trail di assegnazioni, drop-out, modifiche e correzioni, con data, ora e motivo. Un codice per partecipante e archivio cifrato sul computer dell’utente.',lambda:pc('audit','Audit trail nel programma'))]
def fascia(qui=''): return '<nav class="fascia solo-pc" aria-label="Funzioni di URBIOS × University">'+''.join(f'<a href="{h}"{" aria-current=page" if h==qui else ""}>{n}</a>' for h,n,_,_ in FASI)+'</nav>'
def tela(sx,dx,qui=''): return f'<div class="tela"><div class="scena pag"><section>{sx}</section><div class="vista solo-pc">{dx}</div></div>{fascia(qui)}</div>'
# sul telefono University e' una pagina sola: le altre rimandano a quella
SOLO='\n<script>if(matchMedia("(max-width:760px)").matches)location.replace("university.html")</script>'
if __name__=='__main__':
 pagina('university.html','URBIOS × University','Software per studi di ricerca in nutrizione ed esercizio fisico: protocollo, randomizzazione, raccolta dei dati, analisi statistica e risultati.',
  tela(f'<h1>{MARCHIO}</h1><p>{FRASE}</p><p class="solo-tel">Disponibile su computer.</p><div class="fai solo-pc">{apri}</div>',flusso()),
  False,fondo('URBIOS × University',apri.replace('"tasto"','"tasto solo-pc"')),'',STILE)
 for i,(h,n,t,v) in enumerate(FASI):
  s=FASI[i+1] if i+1<len(FASI) else ('university.html','URBIOS × University')
  pagina(h,'URBIOS × University, '+n[0].lower()+n[1:],t,tela(f'<a class="su" href="university.html">{MARCHIO}</a><h1>{n}</h1><p>{t}</p>',v(),h),False,
   fondo(s[1],f'<a class="tasto" href="{s[0]}">{"Continua" if i+1<len(FASI) else "Panoramica"}</a>'+dopo(PORTA,'Apri il programma')),'',SOLO+STILE)
