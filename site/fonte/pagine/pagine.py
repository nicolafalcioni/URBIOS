import struct,re,sys
import os; S=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../')
LOGO='<path d="M945.28,614.13 A317.54,317.54 0 1,0 940.29,670.16 A92.62,92.62 0 1,0 757.31,641.74 A211.69,211.69 0 0,1 378.07,741.14 A145.54,145.54 0 0,1 403.97,539.87 L534.29,436.27 A277.85,277.85 0 0,1 783.13,386.57 A105.85,105.85 0 0,1 859.53,478.14 A52.92,52.92 0 0,0 887.94,520.05 A105.85,105.85 0 0,1 945.28,614.13 Z"/>'
SVG=f'<svg viewBox="304.2 290.6 647.1 647.1" aria-hidden="true">{LOGO}</svg>'
FRE='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-6-6 6 6-6 6"/></svg>'
VOCI=[('per-i-pazienti.html','Pazienti'),('professionisti.html','Professionisti'),('university.html','University'),('sicurezza.html','Sicurezza'),('chi-siamo.html','Chi siamo')]
def misura(f):
    b=open(S+'img/'+f,'rb').read(40) if f.endswith('webp') else None
    if b:
        if b[12:16]==b'VP8X': return 1+int.from_bytes(b[24:27],'little'),1+int.from_bytes(b[27:30],'little')
        return struct.unpack('<HH',b[26:30])[0]&0x3fff,struct.unpack('<HH',b[26:30])[1]&0x3fff
    from subprocess import check_output
    o=check_output(['sips','-g','pixelWidth','-g','pixelHeight',S+'img/'+f],text=True); n=re.findall(r'pixel\w+: (\d+)',o); return int(n[0]),int(n[1])
def img(f,alt,pigra=True,cl=''):
    w,h=misura(f); return f'<img{f" class={chr(34)}{cl}{chr(34)}" if cl else ""} src="img/{f}" width="{w}" height="{h}" alt="{alt}"'+(' loading="lazy"' if pigra else '')+'>'
STATO='<svg viewBox="0 0 80 13" aria-hidden="true"><path d="M0 9.2a1 1 0 0 1 1-1h1.4a1 1 0 0 1 1 1v2.6a1 1 0 0 1-1 1H1a1 1 0 0 1-1-1zM5.2 6.6a1 1 0 0 1 1-1h1.4a1 1 0 0 1 1 1v5.2a1 1 0 0 1-1 1H6.200a1 1 0 0 1-1-1zM10.400 3.800a1 1 0 0 1 1-1h1.400a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1h-1.400a1 1 0 0 1-1-1zM15.600 1.200a1 1 0 0 1 1-1H18a1 1 0 0 1 1 1v10.600a1 1 0 0 1-1 1h-1.400a1 1 0 0 1-1-1z"/><path d="M34.500 2.900c2.500 0 4.800 1 6.500 2.600.1.100.3.100.4 0l1.300-1.300a.4.4 0 0 0 0-.5A11.900 11.900 0 0 0 34.500.4c-3.100 0-6 1.200-8.200 3.300a.4.4 0 0 0 0 .5l1.300 1.300c.1.100.3.100.4 0a9.400 9.400 0 0 1 6.500-2.600zm0 4.200c1.400 0 2.600.5 3.600 1.400.1.100.3.100.4 0l1.300-1.300a.4.4 0 0 0 0-.5 7.700 7.700 0 0 0-10.600 0 .4.4 0 0 0 0 .5l1.300 1.300c.1.100.3.100.4 0 1-.9 2.200-1.400 3.600-1.400zm2.500 2.800c.1.100.1.300 0 .4l-2.200 2.300a.4.4 0 0 1-.6 0L32 10.300c-.1-.1-.1-.3 0-.4a3.900 3.900 0 0 1 5 0z"/><rect x="51.500" y=".5" width="24" height="12" rx="3.800" fill="none" stroke="currentColor" opacity=".4"/><path d="M77 4.600v3.800c.8-.3 1.300-1 1.300-1.900S77.800 4.900 77 4.600z" opacity=".5"/><rect x="53" y="2" width="21" height="9" rx="2.500"/></svg>'
def tel(f,alt,p=True,notte=False): return f'<div class="tel"><div class="scocca"><i></i><i></i><i></i><i></i><div class="vetro{" notte" if notte else ""}">{img(f,alt,p)}<b aria-hidden="true">9:41</b>{STATO}</div></div></div>'
def mac(f,alt,p=True): return f'<div class="mac"><div class="coperchio"><div class="lastra">{img(f,alt,p)}</div></div><div class="piede"></div></div>'
def ipad(f,alt,p=True): return f'<div class="ipad"><div class="guscio"><i></i><i></i><i></i><div class="lastra">{img(f,alt,p)}</div><s></s></div></div>'
def fine(f,alt,p=True): return f'<div class="fine vista">{img(f,alt,p)}</div>'
def palco(f,nome='URBIOS, una sfera di perline'): return f'<div class="palco" data-figura="{f}" role="img" aria-label="{nome}">{SVG}</div>'
# voci che aprono un pannello sotto: ogni voce grande ha le sue piccole; se non ne ha, restano quelle della prima
SOTTO={'per-i-pazienti.html':[
('per-i-pazienti.html','Panoramica',[('paz-prova.html','Prova l’app'),('sicurezza.html','Come sono protetti i dati'),('chi-siamo.html','Chi c’è dietro')]),
('paz-alimentazione.html','Alimentazione',[('paz-spesa.html','La spesa'),('paz-cambi.html','Quando cambi programma'),('paz-qualita.html','Leggere un’etichetta')]),
('paz-allenamento.html','Allenamento',[('paz-esercizi.html','Gli esercizi in 3D'),('paz-vivo.html','La seduta dal vivo'),('paz-progressi.html','I progressi')]),
('paz-tutorial.html','Tutorial',[('paz-home.html','Mettila sulla Home'),('paz-messaggi.html','Scriversi col professionista'),('paz-telefono.html','Cambiare telefono')]),
('paz-aiuto.html','Aiuto',[])],
'professionisti.html':[
('professionisti.html','Panoramica',[('professionista/','Apri il programma'),('aspetti.html','Sei aspetti'),('sicurezza.html','Come sono protetti i dati')]),
('pro-visita.html','La visita',[('pro-biva.html','La bioimpedenza'),('pro-analisi.html','L’analisi clinica'),('pro-progressi.html','I progressi')]),
('pro-dieta.html','La dieta',[('pro-indici.html','L’analisi della dieta'),('pro-ricette.html','Le ricette'),('pro-ai.html','URBIOS AI')]),
('pro-scheda.html','La scheda',[('pro-esercizi.html','Gli esercizi in 3D')]),
('pro-studio.html','Lo studio',[('pro-telefono.html','Solo dal telefono'),('pro-stampa.html','Stampa e documenti')]),
('tutorial.html','Tutorial',[('installa.html','Installalo')])],
'university.html':[
('university.html','Panoramica',[('professionista/#university','Apri il programma'),('uni-integrita.html','Integrità dei dati')]),
('uni-protocollo.html','Protocollo',[('uni-numerosita.html','Numerosità campionaria'),('uni-assegnazione.html','Randomizzazione')]),
('uni-raccolta.html','Raccolta dei dati',[]),
('uni-analisi.html','Analisi statistica',[]),
('uni-risultati.html','Risultati',[])]}
def testa(qui,app):
    q=lambda h:' aria-current=page' if h==qui else ''
    posto=lambda h:next((n for n,(u,_,l) in enumerate(SOTTO.get(h,[])) if qui==u or qui in [a for a,_ in l]),-1)
    dentro=lambda h:posto(h)>=0
    qua=lambda h:q(h) or (' aria-current=true' if dentro(h) else '')
    def cala(h):
        att=max(0,posto(h))
        return '<div class="cala"><div><div class="pag"><ul>'+''.join(f'<li{" class=attiva" if n==att else " class=base" if n==0 and not SOTTO[h][att][2] else ""}><a href="{u}"{q(u)}>{t}</a>'+('<ul>'+''.join(f'<li><a href="{u+a if a[0]=="#" else a}">{b}</a></li>' for a,b in l)+'</ul>' if l else '')+'</li>' for n,(u,t,l) in enumerate(SOTTO[h]))+'</ul></div></div></div>'
    d=''.join(f'<div class="voce"><a href="{h}"{qua(h)}>{n}</a>{cala(h) if h in SOTTO else ""}</div>' for h,n in VOCI)
    def liv(h):
        g=[(u,t) for u,t,_ in SOTTO[h]]; p=[x for _,_,l in SOTTO[h] for x in l]; li=lambda l,k:''.join(f'<li style="--n:{n+k}"><a href="{u}"{q(u)}>{t}</a></li>' for n,(u,t) in enumerate(l))
        return f'<div class="liv"><ul>{li(g,0)}</ul><h4>Altre pagine</h4><ul>{li(p,len(g))}</ul></div>'
    v=''.join(f'<li><details name="menu"><summary>{n}</summary>{liv(h)}</details></li>' if h in SOTTO and h!='university.html' else f'<li><a href="{h}"{q(h)}>{n}</a></li>' for h,n in VOCI)
    return f'<header class="testa"><nav aria-label="Sito"><a class="marca" href="index.html">{SVG}URBIOS</a><div class="voci">{d}</div><details class="menu"><summary aria-label="Menù"><i></i><i></i></summary><ul>{v}</ul></details></nav></header>'
def fondo(t='Da dove entri?',b=None):
    b=b or '<a class="tasto" href="per-i-pazienti.html">Sono un paziente</a><a class="tasto" href="professionisti.html">Sono un professionista</a>'
    return f'''<footer class="fondo"><div class="pag"><div class="mete"><div><h2>{t}</h2><div class="fai">{b}</div></div>
<ul><li><a href="per-i-pazienti.html">Pazienti</a></li><li><a href="professionisti.html">Professionisti</a></li><li><a href="university.html">University</a></li><li><a href="aspetti.html">Sei aspetti</a></li></ul>
<ul><li><a href="sicurezza.html">Sicurezza</a></li><li><a href="tutorial.html">Aiuto</a></li><li><a href="installa.html">Installa</a></li><li><a href="chi-siamo.html">Chi siamo</a></li><li><a href="grazie.html">Grazie</a></li></ul></div>
<p class="diritti">© 2026 Nicola Falcioni. Tutti i diritti riservati.</p></div><span class="gigante" aria-hidden="true">URBIOS</span></footer>'''
def capo(titolo,desc,extra=''):
    return f'''<!doctype html>
<html lang="it">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{titolo}</title>
<meta name="description" content="{desc}">
<meta name="theme-color" content="#FFFFFF">
<link rel="icon" type="image/png" sizes="192x192" href="img/linguetta.png">
<link rel="apple-touch-icon" href="img/icona.png">
<link rel="stylesheet" href="style.css">{extra}
</head>
'''
def pagina(file,titolo,desc,corpo,app=False,f=None,script='',extra=''):
    lei='<script src="lei.js" defer></script>\n' if 'data-figura' in corpo or ' app' in corpo else ''
    open(S+file,'w').write(capo(titolo,desc,extra)+f'<body>\n{testa(file,app)}\n<main>\n{corpo.strip()}\n</main>\n{f or fondo()}\n{lei}{script}<script src="site.js"></script>\n</body>\n</html>\n')
def domande(l): return '<div class="domande">'+''.join(f'<details><summary>{q}</summary><p>{r}</p></details>' for q,r in l)+'</div>'
