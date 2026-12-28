// menù del computer: la voce grande su cui ti fermi mostra le sue piccole. La breve attesa lascia andare in diagonale verso destra
[].forEach.call(document.querySelectorAll('.cala .pag>ul>li'),function(li){var t;
function su(){[].forEach.call(li.parentNode.children,function(x){x.classList.toggle('attiva',x===li)});li.parentNode.children[0].classList.toggle('base',!li.querySelector('ul'))}
li.addEventListener('pointerenter',function(){t=setTimeout(su,110)});li.addEventListener('pointerleave',function(){clearTimeout(t)});li.addEventListener('focusin',su)});
addEventListener('keydown',function(e){if(e.key==='Escape'&&document.activeElement.closest('.voce'))document.activeElement.blur()});
// un collegamento a una domanda la apre
(function(){function apri(){var d=location.hash&&document.getElementById(location.hash.slice(1));if(d&&d.tagName==='DETAILS')d.open=true}
addEventListener('hashchange',apri);apri()})();
// il menù del telefono si chiude toccando una voce o con Esc
(function(){var m=document.querySelector('.menu');if(!m)return;
m.addEventListener('click',function(e){if(e.target.closest('a'))m.open=false});
m.addEventListener('toggle',function(){document.body.style.overflow=m.open?'hidden':'';if(!m.open)[].forEach.call(m.querySelectorAll('details[open]'),function(d){d.open=false})});
addEventListener('keydown',function(e){if(e.key==='Escape')m.open=false})})();
// "Apri la mia app" da computer: schermo bianco col logo al centro, poi si apre l'app (che riparte dallo stesso schermo)
if(matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)').matches){
  addEventListener('click',function(e){
    var a=e.target.closest&&e.target.closest('a[href$="paziente/patient.html"]');
    if(!a||e.metaKey||e.ctrlKey||e.shiftKey||e.button)return;
    e.preventDefault();
    var t=document.body.appendChild(document.createElement('div'));t.className='tenda';
    t.style.cssText='position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;background:#fff';
    t.innerHTML="<svg width='112' height='112' viewBox='304.2 290.6 647.1 647.1' fill='#0B0C0E' aria-hidden='true'><path d='M945.28,614.13 A317.54,317.54 0 1,0 940.29,670.16 A92.62,92.62 0 1,0 757.31,641.74 A211.69,211.69 0 0,1 378.07,741.14 A145.54,145.54 0 0,1 403.97,539.87 L534.29,436.27 A277.85,277.85 0 0,1 783.13,386.57 A105.85,105.85 0 0,1 859.53,478.14 A52.92,52.92 0 0,0 887.94,520.05 A105.85,105.85 0 0,1 945.28,614.13 Z'/></svg>";
    t.firstChild.animate([{opacity:0,transform:'scale(.82) rotate(-30deg)'},{opacity:1,transform:'none'}],{duration:520,easing:'cubic-bezier(.2,.8,.2,1)',fill:'both'});
    t.animate([{opacity:0},{opacity:1}],{duration:220,fill:'both'});
    setTimeout(function(){location.href=a.href},750);
  });
  // tornando indietro lo schermo non deve restare
  addEventListener('pageshow',function(){[].forEach.call(document.querySelectorAll('.tenda'),function(n){n.remove()})});
}
// la fila delle foto si trascina anche col mouse: al rilascio va alla foto più vicina, nel verso del gesto
[].forEach.call(document.querySelectorAll('.fila'),function(f){
  var x0=null,s0=0,mosso=false,t;
  f.addEventListener('dragstart',function(e){e.preventDefault()});
  f.addEventListener('pointerdown',function(e){mosso=false;if(e.pointerType!=='mouse'||e.button)return;clearTimeout(t);x0=e.clientX;s0=f.scrollLeft});
  addEventListener('pointermove',function(e){if(x0===null)return;var d=e.clientX-x0;
    if(!mosso&&Math.abs(d)<6)return;
    mosso=true;f.style.scrollSnapType='none';f.style.cursor='grabbing';f.scrollLeft=s0-d});
  function lascia(e){if(x0===null)return;var d=e.clientX-x0;x0=null;f.style.cursor='';if(!mosso)return;
    var c=f.children,passo=c.length>1?c[1].offsetLeft-c[0].offsetLeft:1,p=f.scrollLeft/passo,n=Math.abs(d)<40?Math.round(p):d<0?Math.ceil(p):Math.floor(p);
    f.scrollTo({left:n*passo,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
    t=setTimeout(function(){f.style.scrollSnapType=''},700)}
  addEventListener('pointerup',lascia);addEventListener('pointercancel',lascia);
  f.addEventListener('click',function(e){if(mosso){e.preventDefault();mosso=false}},true);
});
// i telefoni con `data-app` non sono foto: ci gira l'app vera (paziente/demo.html, dati finti), aperta su quella schermata e ferma lì: si guarda e non si tocca.
// Si prepara poco prima di arrivarci, così è già in moto, e si toglie quando è lontana; la figura sotto si vede solo se non fa in tempo, o se non parte
(function(){var tel=document.querySelectorAll('[data-app]');if(!tel.length||!window.IntersectionObserver)return;var vive=new Map();
function misura(el){el.style.setProperty('--scala',el.clientWidth/402)}
function spegni(el){var v=vive.get(el);if(!v)return;clearTimeout(v.t);v.f.remove();el.classList.remove('viva');vive.delete(el)}
var scorre=0,tel1=innerWidth<=760;if(tel1)addEventListener('scroll',function(){scorre=Date.now()},{passive:true});
// sul telefono l'app si avvia quando il dito si ferma: farlo mentre la pagina scorre la fa andare a scatti
function accendi(el){if(vive.has(el)||document.hidden)return;if(tel1&&Date.now()-scorre<160){setTimeout(function(){if(vicini.has(el))accendi(el)},120);return}var f=document.createElement('iframe');
f.src='paziente/demo.html?tocca='+encodeURIComponent(el.dataset.app);f.title=el.dataset.nome;f.tabIndex=-1;f.inert=true;misura(el);el.appendChild(f);vive.set(el,{f:f})}
addEventListener('message',function(e){if(e.data!=='urbios-pronta')return;vive.forEach(function(v,el){if(e.source!==v.f.contentWindow)return;el.classList.add('viva');
// un conto alla rovescia andrebbe avanti da solo: dopo `data-giro` secondi si riparte
if(el.dataset.giro)v.t=setTimeout(function(){spegni(el);accendi(el)},el.dataset.giro*1000)})});
addEventListener('resize',function(){vive.forEach(function(v,el){misura(el)})});
var vicini=new Set(),o=new IntersectionObserver(function(l){l.forEach(function(x){if(x.isIntersecting){vicini.add(x.target);accendi(x.target)}else{vicini.delete(x.target);spegni(x.target)}})},{rootMargin:'55%'+' 0px'});
tel.forEach(function(el){o.observe(el)});
document.addEventListener('visibilitychange',function(){vicini.forEach(document.hidden?spegni:accendi)})})();
// le isole in 3D si scaricano solo quando ci si arriva
(function(){var el=document.querySelector('[data-isole]');if(!el||!window.IntersectionObserver)return;
var o=new IntersectionObserver(function(l){if(!l[0].isIntersecting)return;o.disconnect();var s=document.createElement('script');s.src='isole.js';document.body.appendChild(s)},{rootMargin:'400px'});o.observe(el)})();
// la barra prende il colore della sezione che ha sotto
(function(){var t=document.querySelector('.testa'),l=[].slice.call(document.querySelectorAll('.buio')),in_=0;if(!t||!l.length)return;
function guarda(){in_=0;var h=t.offsetHeight;t.classList.toggle('notte',l.some(function(x){var r=x.getBoundingClientRect();return r.top<=h+1&&r.bottom>h/2}))}
function poi(){in_=in_||requestAnimationFrame(guarda)}addEventListener('scroll',poi,{passive:true});addEventListener('resize',poi);guarda()})();
// le schermate del programma sono il suo codice vero, già fermo (schermate/): qui si rimpiccioliscono insieme alla cornice
(function(){var l=document.querySelectorAll('[data-ferma]');if(!l.length||!window.ResizeObserver)return;
var o=new ResizeObserver(function(v){v.forEach(function(x){x.target.style.setProperty('--scala',x.contentRect.width/x.target.dataset.ferma)})});l.forEach(function(x){o.observe(x)})})();
