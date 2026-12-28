# La pagina «Grazie» (grazie.html): chi ha fatto i pezzi liberi che usiamo. Una libreria nuova si aggiunge qui, con autore, repo e licenza.
# La genera pro.py. Le licenze MIT intere vengono da docs/licenze/.
from paz import *
import html
L=os.path.join(S,'../docs/licenze/')
def rp(n,u,chi,lic): return (chi+', ' if chi else '')+f'<a class="dopo" href="https://github.com/{u}" rel="noopener">{n}</a>. {lic}'
def st(t,doi): return f'<a class="dopo" href="https://doi.org/{doi}" rel="noopener">{t}</a>'
def licenza(f): return '</p><p>'.join(html.escape(x.replace('\n',' '),False) for x in open(L+f).read().strip().split('\n\n'))
def fai():
    pagina('grazie.html','URBIOS, grazie','Le persone e i progetti liberi con cui è fatto URBIOS: autori, repo e licenze.',
 apre('Grazie.','URBIOS è fatto anche con il lavoro di chi ha deciso di regalarlo a tutti.',palco('lei'))
 +righe('Gli esercizi in 3D.',[
  ('Corpi e movimenti',rp('talktofit-3d-exercises','cihataykas/talktofit-3d-exercises','Mustafa Cihat Aykaş','Licenza MIT.')),
  ('Le macchine',rp('gym3d','devteamdrew/gym3d','devteamdrew','Licenza MIT.')),
  ('Il corpo con i muscoli',rp('react-native-body-highlighter','HichamELBSI/react-native-body-highlighter','Hicham Elabbassi','Licenza MIT.')),
  ('Quali muscoli lavorano',rp('free-exercise-db','yuhonas/free-exercise-db','yuhonas e chi ha contribuito','Pubblico dominio.')),
  ('Il motore 3D',rp('three.js','mrdoob/three.js','mrdoob e chi ha contribuito','Licenza MIT.'))])
 +righe('Il cibo.',[
  ('Le icone degli alimenti',rp('ingredient-icons','EBf-Studio/ingredient-icons','EBf Studio','Licenza CC0.')),
  ('I prodotti confezionati','Chi compila ogni giorno <a class="dopo" href="https://it.openfoodfacts.org" rel="noopener">Open Food Facts</a>. Licenza ODbL.'),
  ('I valori degli alimenti','Le tabelle di composizione del CREA.'),
  ('«Sistema i grammi»',rp('YALPS','IanManske/YALPS','Ian Manske','Licenza MIT.'))])
 +righe('Il resto del programma.',[
  ('Le schermate',rp('React','facebook/react','Meta e chi ha contribuito','Licenza MIT.')),
  ('Il corpo 3D delle misure',rp('MakeHuman','makehumancommunity/makehuman','La comunità di MakeHuman','Licenza CC0.')),
  ('I grafici',rp('Plotly','plotly/plotly.js','','Licenza MIT.')+' '+rp('Chart.js','chartjs/Chart.js','','Licenza MIT.')),
  ('Le icone',rp('Phosphor','phosphor-icons/web','','Licenza MIT.')),
  ('I tasti di vetro',rp('glisse','0kzh/glisse','Kelvin Zhang','Licenza MIT.')),
  ('I referti in PDF',rp('unpdf','unjs/unpdf','Johann Schopplich','Licenza MIT.')+' '+rp('PDF.js','mozilla/pdf.js','Mozilla','Licenza Apache 2.0.')),
  ('Il codice fiscale',rp('codice-fiscale-ts','alessandroamella/codice-fiscale-ts','Alessandro Amella','Licenza MIT.')),
  ('I QR e i codici a barre',rp('qrcode-generator','kazuhikoarase/qrcode-generator','Kazuhiko Arase','Licenza MIT.')+' '+rp('jsQR','cozmo/jsQR','Cosmo Wolfe','Licenza Apache 2.0.')+' '+rp('ZXing','zxing-js/library','','Licenza MIT.')),
  ('La cifratura',rp('noble','paulmillr/noble-post-quantum','Paul Miller','Licenza MIT.')),
  ('Telefono e Mac insieme',rp('Yjs','yjs/yjs','Kevin Jahns','Licenza MIT.'))])
 +righe('Gli studi.',[
  ('La bioimpedenza',st('Sun 2003','10.1093/ajcn/77.2.331')+' per l’acqua, '+st('Janssen 2000','10.1152/jappl.2000.89.2.465')+' e '+st('Sergi 2015','10.1016/j.clnu.2014.07.010')+' per il muscolo, Piccoli 1995 per le ellissi.'),
  ('Le proporzioni del corpo','Gordon 2014, l’indagine ANSUR II su uomini e donne dell’esercito americano, dalle <a class="dopo" href="https://ergocenter.ncsu.edu/wp-content/uploads/sites/358/2026/02/01-Anthropometry-Summary-Tables.pdf" rel="noopener">tabelle dell’Ergonomics Center</a>.'),
  ('Gli indici della dieta','Atkinson 2008 per la glicemia, Shivappa 2014 per l’infiammazione, Alberti-Fidanza per la dieta mediterranea, Ulbricht e Southgate 1991 per i grassi, Connor 1986 per il colesterolo, Remer e Manz 1995 per gli acidi.'),
  ('Vitamine e minerali','I valori di riferimento europei dell’EFSA.')],'Le formule non le ho inventate io.')
 +'<section class="sez pag"><h2>Le licenze, per intero.</h2>'+domande([('Corpi e movimenti in 3D',licenza('esercizi3d-MIT.txt')),('Macchine in 3D',licenza('gym3d-MIT.txt')),('Corpo con i muscoli',licenza('body-highlighter-MIT.txt'))])+'</section>\n',
 False,fondo('E poi ci sono le persone.','<a class="tasto" href="chi-siamo.html">Chi siamo</a>'))
