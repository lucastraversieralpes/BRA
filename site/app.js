{
const D=JSON.parse(document.getElementById('data').textContent),$=i=>document.getElementById(i),root=document.documentElement;
const NOMS=['Non communiqué','Faible','Limité','Marqué','Fort','Très fort'],COUL=['#c9d2d9','#ccff66','#ffff00','#ff9900','#e00000','#4a0010'],ENCRE=['#10263a','#10263a','#10263a','#10263a','#fff','#fff'];
// Tous les libellés reprennent ceux du bulletin officiel (PDF) ; les textes viennent de l'API. Ne rien reformuler.
const SAT={1:'Neige fraîche',2:'Neige ventée',3:'Couche fragile persistante',4:'Neige humide',5:'Avalanches de glissement',6:'Pas de situation prédominante'};
const GUIDE='https://meteofrance.fr/sites/default/files/files/editorial/guide-avalanche-2025-meteo-france.pdf';
const long=d=>jour(d,{weekday:'long',day:'numeric',month:'long'});
const indice=n=>`Indice de risque ${NOMS[n||0].toLowerCase()}`;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const slug=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z]+/g,'-');
const paris=d=>d.toLocaleString('sv-SE',{timeZone:'Europe/Paris'}).replace(' ','T').slice(0,16);
const jour=(d,o)=>new Date(d.slice(0,10)+'T12:00Z').toLocaleDateString('fr-FR',{timeZone:'UTC',...o});
const dit=s=>jour(s,{weekday:'long',day:'numeric',month:'long'})+' à '+s.slice(11,13)+'h'+(s.slice(14,16)==='00'?'':s.slice(14,16));
const perime=b=>!b.indisponible&&b.validite.slice(0,16)<paris(new Date());
const niv=b=>b.indisponible||perime(b)?0:b.max||0;
const REG=['Alpes du Nord','Alpes du Sud','Pyrénées','Corse'],de=r=>D.massifs.filter(m=>m.region===r);
const picto=(n,t=36)=>`<svg class="pic" width="${t}" height="${t}" viewBox="0 0 40 40" aria-hidden="true">${losange(n)}</svg>`;
const losange=n=>`<rect x="7" y="7" width="26" height="26" rx="4" transform="rotate(45 20 20)" fill="${COUL[n]}" stroke="#10263a" stroke-width="2.4"/><text x="20" y="26" text-anchor="middle" style="font:800 17px var(--f);fill:${ENCRE[n]}">${n||'?'}</text>`;
const S={1:'<path d="M24 6v36M8.500 15l31 18M39.500 15l-31 18M19 9l5 5 5-5M19 39l5-5 5 5"/>',2:'<path d="M5 14h22a5 5 0 1 0-5-5M5 21h32a5 5 0 1 1-5 5M5 28h12M4 42l14-9 12 2 14 7Z"/>',3:'<path d="M5 12l38 9M5 34l38 9M5 12v22M43 21v22"/><path d="M5 22l38 9" stroke-dasharray="3 4" stroke-width="5"/>',4:'<path d="M15 6c5 7 7 10 7 14a7 7 0 0 1-14 0c0-4 2-7 7-14ZM34 16c4 6 6 8 6 12a6 6 0 0 1-12 0c0-4 2-6 6-12ZM5 42h38"/>',5:'<path d="M5 10l38 30M10 6l10 8-3 6 8 6M27 20l12 10M20 40l9 2-2-9"/>',6:'<path d="M4 40 17 18l6 8 7-12 14 26ZM14 8h.1M24 6h.1M34 8h.1"/>'};
const sat=(n,t=48)=>`<svg class="sat" width="${t}" height="${t}" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${S[n]}</svg>`;
/* Carte de France, avec zoom par chaîne. --u = unités SVG par pixel, pour garder textes et pictos à taille constante. */
const ZONES={alpes:['Alpes'],pyrenees:['Pyrénées'],corse:['Corse']};
let zone='alpes',anim=0;
const boite=z=>{const c=$('carte'),r=c?c.clientHeight/c.clientWidth:1,q=[[1e9,1e9],[-1e9,-1e9]];
  for(const m of D.massifs)if(m.carte===z)for(const [,x,y] of m.d.matchAll(/([\d.]+) ([\d.]+)/g)){q[0][0]=Math.min(q[0][0],x);q[0][1]=Math.min(q[0][1],y);q[1][0]=Math.max(q[1][0],x);q[1][1]=Math.max(q[1][1],y)}
  let w=(q[1][0]-q[0][0])*1.14,h=(q[1][1]-q[0][1])*1.14;const cx=(q[0][0]+q[1][0])/2,cy=(q[0][1]+q[1][1])/2;if(h/w<r)h=w*r;else w=h/r;return [cx-w/2,cy-h/2,w,h]};
const fourchette=z=>{const n=D.massifs.filter(m=>m.carte===z).map(niv).filter(Boolean),a=Math.min(...n),b=Math.max(...n);return n.length?(a===b?`risque ${a}`:`risque ${a} à ${b}`):'non communiqué'};
const carte=()=>`<div class="zones" role="group" aria-label="Zoom de la carte">${Object.entries(ZONES).map(([k,[n]])=>`<button data-z="${k}"><b>${n}</b> <span>${fourchette(k)}</span></button>`).join('')}</div>
<div class="cadre"><svg id="carte" viewBox="0 0 1000 ${D.france.h}" role="group" aria-label="Carte des massifs"><path class="fr" d="${D.france.d}"/>
${D.massifs.map(m=>`<a href="#${slug(m.nom)}" data-c="${m.carte}" data-id="${m.id}" aria-label="${esc(m.nom)}, risque ${niv(m)||'non communiqué'}"><path d="${m.d}" fill="${COUL[niv(m)]}"/></a>`).join('')}
${D.france.villes.map(([n,x,y,z])=>`<g class="ville v-${z}" transform="translate(${x} ${y})"><g class="k"><circle r="3"/><text x="${z==='alpes'&&n!=='Briançon'&&n!=='Nice'?'-7" text-anchor="end':7}" y="5">${n}</text></g></g>`).join('')}
${D.massifs.map(m=>`<g class="et e-${m.carte}" transform="translate(${m.c[0]} ${m.c[1]})"><g class="k"><g transform="scale(.75) translate(-20 -20)">${losange(niv(m))}</g></g></g>`).join('')}
</svg><div id="bulle" hidden></div></div>
<p class="survol">Choisissez un massif pour lire son bulletin.</p>`;
const mesure=b=>{const c=$('carte');c.setAttribute('viewBox',b.join(' '));c.style.setProperty('--u',b[2]/c.clientWidth)};
function zoom(z,direct){const c=$('carte');if(!c)return;zone=z;c.dataset.zone=z;document.querySelectorAll('.zones button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.z===z));
  cancelAnimationFrame(anim);const A=c.getAttribute('viewBox').split(' ').map(Number),B=boite(z),t0=performance.now();
  if(direct||matchMedia('(prefers-reduced-motion:reduce)').matches)return mesure(B);
  const pas=t=>{const k=Math.min(1,Math.max(0,(t-t0)/450)),e=k*k*(3-2*k);mesure(A.map((a,i)=>a+(B[i]-a)*e));if(k<1)anim=requestAnimationFrame(pas)};anim=requestAnimationFrame(pas)}
document.addEventListener('click',e=>{const b=e.target.closest('.zones button');if(b)return zoom(b.dataset.z);const a=e.target.closest('#carte a');if(a&&zone!==a.dataset.c){e.preventDefault();zoom(a.dataset.c)}});
const bulle=(a,x,y)=>{const b=$('bulle');if(!b)return;b.hidden=!a;if(!a)return;const m=D.massifs.find(k=>k.id===+a.dataset.id),n=niv(m),c=b.parentNode.getBoundingClientRect();
  b.innerHTML=`<b>${esc(m.nom)}</b>${n?`Risque ${n}, ${NOMS[n].toLowerCase()}`:'Non communiqué'}`;const l=b.offsetWidth/2+6;
  b.style.left=Math.max(l,Math.min(c.width-l,x-c.left))+'px';b.style.top=Math.max(b.offsetHeight+14,y-c.top)+'px'};
document.addEventListener('pointermove',e=>{if(e.pointerType==='mouse')bulle(e.target.closest?.('#carte a'),e.clientX,e.clientY)});
document.addEventListener('focusin',e=>{const a=e.target.closest?.('#carte a');if(a){const q=a.getBoundingClientRect();bulle(a,q.left+q.width/2,q.top+q.height/2)}else bulle(null)});
addEventListener('resize',()=>$('carte')&&zoom(zone,1));
const echelle=()=>{const c=compte();return `<section class="ech"><h2>Indices de risque</h2><ol>${[5,4,3,2,1].map(n=>`<li>${picto(n,58)}<div><b>${NOMS[n]}</b></div><span>${c[n]} massif${c[n]>1?'s':''}</span></li>`).join('')}</ol><p class="note">${maj()}.</p></section>`};
const compte=()=>{const c=[0,0,0,0,0,0];D.massifs.forEach(m=>c[niv(m)]++);return c};
const listeR=r=>`<section class="reg"><h2>${r}</h2><ul class="liste">${de(r).map(m=>`<li><a href="#${slug(m.nom)}">${picto(niv(m),32)}<span>${esc(m.nom)}</span><em>${perime(m)?'Périmé':NOMS[niv(m)]}</em></a></li>`).join('')}</ul></section>`;
const maj=()=>`Bulletins récupérés le ${dit(paris(new Date(D.genere)))}`;
// La date n'est affichée en tête que si tous les bulletins portent sur le même jour.
const commune=()=>{const d=new Set(D.massifs.filter(m=>niv(m)).map(m=>m.validite.slice(0,10)));return d.size===1?`<p class="est">Estimation des risques pour le <b>${long([...d][0])}</b></p>`:''};
const accueil=()=>`<div class="hC">${decor()}<div class="txt"><h1>Bulletin d’estimation des risques d’avalanche</h1><p class="chapo">Avant chaque sortie, prenez le temps de consulter le BERA</p></div></div><div class="page">${commune()}<div class="duo"><div>${carte()}</div>${echelle()}</div><div class="regs">${REG.map(listeR).join('')}</div></div>`;
const decor=()=>`<svg class="decor" viewBox="0 0 1200 420" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="ci" x2="0" y2="1"><stop stop-color="#5d9bd3"/><stop offset="1" stop-color="#ffd9c2"/></linearGradient></defs><rect width="1200" height="420" fill="url(#ci)"/><circle cx="955" cy="205" r="40" fill="#fff3d6"/><path d="M0 300 140 190 260 270 420 130 560 260 720 170 880 290 1040 180 1200 280V420H0Z" fill="#a9b9dc"/><path d="M0 360 180 250 300 320 520 150 610 215 690 185 860 330 1010 240 1200 350V420H0Z" fill="#f7fbff"/><path d="M520 150 610 215 690 185 860 330 1010 240 1200 350V420H700L640 330 660 280 560 220ZM180 250 300 320 340 420H190L230 330Z" fill="#b8cfea"/><path d="M0 400Q300 340 600 385T1200 370V420H0Z" fill="#fff"/>${[1010,1050,1090,1140,1170].map((x,i)=>`<path d="M${x} ${335+i%3*8}l14 50h-28Z" fill="#1f4a5c"/>`).join('')}</svg>`;
/* Graphiques du bulletin */
const lieu=x=>{const m=x.lieu.match(/^([<>])\s*(\d+)/);return m?`${m[1]==='<'?'Sous':'Au-dessus de'} ${m[2]} m`:({E:'Versants est',S:'Versants sud',O:'Versants ouest',W:'Versants ouest',N:'Versants nord'}[x.lieu]||x.lieu||'Tout le massif')};
const evo=x=>/^[1-5]$/.test(x.evolution)?` puis ${x.evolution}`:x.evolution?` (${esc(x.evolution)})`:'';
function coupe(b){const W=700,H=430,h0=600,h1=Math.max(b.haut||3000,(b.altitude||0)+500,2800),Y=a=>H-34-(a-h0)/(h1-h0)*(H-90),X=350;
  const bas=b.niveaux.find(x=>x.lieu[0]==='<'),haut=b.niveaux.find(x=>x.lieu[0]==='>'),n0=b.niveaux[0].niveau||0,yc=b.altitude?Y(b.altitude):0,sm=Y(h1),bord=(P,y)=>{for(let i=1;i<P.length;i++)if(y<=P[i][1]&&y>=P[i-1][1])return P[i-1][0]+(y-P[i-1][1])/(P[i][1]-P[i-1][1])*(P[i][0]-P[i-1][0]);return P.at(-1)[0]},xg=y=>bord([[X,sm],[X-46,sm+86],[X-70,sm+92],[X-265,H-34]],y),xd=y=>bord([[X,sm],[X+34,sm+48],[X+58,sm+48],[X+265,H-34]],y);
  const fig=`M${X} ${sm} L${X+34} ${sm+48} ${X+58} ${sm+44} ${X+265} ${H-34}H${X-265}L${X-70} ${sm+92} ${X-46} ${sm+86}Z`;
  const max=Math.max(100,...b.neige.flatMap(n=>[n.nord||0,n.sud||0]));
  return `<svg class="coupe" viewBox="-75 0 ${W+120} ${H}" role="img" aria-label="Coupe du massif : risque et épaisseur de neige selon l'altitude"><clipPath id="cp"><path d="${fig}"/></clipPath><g clip-path="url(#cp)">${bas&&haut?`<rect width="${W}" height="${yc}" fill="${COUL[haut.niveau||0]}"/><rect y="${yc}" width="${W}" height="${H}" fill="${COUL[bas.niveau||0]}"/>`:b.niveaux.length>1?`<rect width="${X}" height="${H}" fill="${COUL[b.niveaux[1].niveau||0]}"/><rect x="${X}" width="${X}" height="${H}" fill="${COUL[n0]}"/>`:`<rect width="${W}" height="${H}" fill="${COUL[n0]}"/>`}<path d="M${X} ${sm}L${X+34} ${sm+48} ${X+58} ${sm+44} ${X+265} ${H-34}H${X+30}L${X-10} ${sm+190} ${X+22} ${sm+110}Z" fill="#10263a" opacity=".12"/></g><path d="${fig}" class="tr"/>
  ${bas&&haut?`<path d="M${xg(yc)} ${yc}H${xd(yc)}" class="lim"/><text x="${X+4}" y="${yc-10}" text-anchor="middle" class="fort" style="fill:${ENCRE[haut.niveau||0]}">${haut.niveau||'?'}</text><text x="${X+34}" y="${yc+26}" text-anchor="middle" class="fort" style="fill:${ENCRE[bas.niveau||0]}">${bas.niveau||'?'}</text><text x="${xg(yc)+14}" y="${yc+22}" class="alt" style="fill:${ENCRE[bas.niveau||0]}">${b.altitude} m</text>`:''}
  <text x="8" y="20" class="alt">Versant nord</text><text x="${W-8}" y="20" text-anchor="end" class="alt">Versant sud</text>
  ${b.neige.map(n=>{const y=Y(n.alti);return [['nord',-1],['sud',1]].map(([k,s])=>{const v=n[k];if(v==null||v<0)return '';const l=Math.max(2,v/max*62),x=s<0?xg(y)-12-l:xd(y)+12;return `<rect x="${x}" y="${y-7}" width="${l}" height="14" rx="3" class="nei"/><text x="${s<0?x-6:x+l+6}" y="${y+5}" text-anchor="${s<0?'end':'start'}" class="cm">${s<0?`${n.alti} m : `:''}${v} cm</text>`}).join('')}).join('')}
  <text x="${X}" y="${H-8}" text-anchor="middle" class="cm">Épaisseur de neige hors-piste</text></svg>`}
function rose(p){const K=['N','NE','E','SE','S','SW','W','NW'],L={SW:'SO',W:'O',NW:'NO'},pt=(a,r)=>`${(120+r*Math.sin(a)).toFixed(1)} ${(120-r*Math.cos(a)).toFixed(1)}`;return `<svg class="rose" viewBox="0 0 240 240" role="img" aria-label="Orientations les plus dangereuses : ${K.filter(k=>p[k]).map(k=>L[k]||k).join(', ')}">${K.map((k,i)=>{const a=i*Math.PI/4,h=Math.PI/8,[x,y]=pt(a,104).split(' ');return `<path d="M120 120L${pt(a-h,86)}A86 86 0 0 1 ${pt(a+h,86)}Z" class="${p[k]?'oui':'non'}"/><text x="${x}" y="${+y+6}" text-anchor="middle">${L[k]||k}</text>`}).join('')}</svg>`}
const jourCourt=d=>`${jour(d,{weekday:'short'})}<br>${+d.slice(8,10)}`;
const semaine=b=>`<div class="barres">${b.semaine.map(s=>({d:s.date,n:s.niveau})).map(s=>`<div><i style="height:${(s.n||0)*18+4}px;background:${COUL[s.n||0]}"></i><b>${s.n||'?'}</b><span>${jourCourt(s.d)}</span></div>`).join('')}</div>`;
const fraiche=b=>{const m=Math.max(20,...b.fraiche.jours.map(j=>j.max||0));return `<div class="barres neige">${b.fraiche.jours.map(j=>`<div><i style="height:${(j.max||0)/m*90+2}px"></i><b>${j.max==null?'?':j.max===j.min?j.max:`${j.min}-${j.max}`}</b><span>${jourCourt(j.date)}</span></div>`).join('')}</div><p class="note">Quantités cumulées en 24 heures. Neige fraîche min et max, en cm.</p>`};
const ANG={N:180,NE:225,E:270,SE:315,S:0,SO:45,O:90,NO:135};
const fl=(d,f)=>`<span class="fl">${ANG[d]===undefined?'':`<svg width="26" height="26" viewBox="0 0 24 24" style="transform:rotate(${ANG[d]}deg)" aria-hidden="true"><path d="M12 3l7 9h-4v9H9v-9H5Z" fill="currentColor"/></svg>`}<b>${f==null?'?':f}</b> ${d==='Vrb'?'variable':esc(d)}</span>`;
/* Temps prévu : codes TEMPSSENSIBLE du descriptif XML de Météo-France. Le 81 manque dans le descriptif ; ses images officielles montrent une averse de neige. Un code inconnu n'affiche ni dessin ni libellé.
   [libellé, ciel (0 dégagé, 1 éclaircies, 2 couvert, 3 voilé, 4 brouillard, 5 mer de nuages), précipitations] */
const TEMPS={0:['Ciel clair',0],1:['Peu nuageux',1],2:['Nuageux',1],3:['Très nuageux',2],4:['Couvert',2],6:['Voilé',3],7:['Mer de nuages',5],32:['Brouillard',4],38:['Brouillard givrant',4],51:['Pluie faible',2,'p'],53:['Pluie forte',2,'ppp'],58:['Pluie et neige mêlées',2,'pn'],59:['Pluie verglaçante',2,'pp'],61:['Neige faible',2,'n'],63:['Neige forte',2,'nnn'],70:['Averses',1,'pp'],71:['Rares averses',1,'p'],77:['Averses de pluie et neige',1,'pn'],80:['Averses de neige',1,'nn'],81:['Averses de neige',1,'n'],85:['Averses de grêle',1,'g'],90:['Orages',2,'o'],99:['Orages violents',2,'oo']};
const ciel=([,t,q=''],nuit)=>{const astre=(x,y,r)=>nuit?`<path d="M${x+r*.35} ${y-r}a${r} ${r} 0 1 0 ${r*.75} ${r*1.45}a${r*.85} ${r*.85} 0 0 1 ${-r*.75} ${-r*1.45}Z" fill="#c9d6ee" stroke="#1c2f55" stroke-width="2" stroke-linejoin="round"/>`:`<circle cx="${x}" cy="${y}" r="${r}" fill="#ffb547" stroke="#1c2f55" stroke-width="2"/>`;
  const nuage=(f,y=0)=>`<path transform="translate(0 ${y})" d="M20 40a9 9 0 0 1 1-18 13 13 0 0 1 25-2 10 10 0 0 1 1 20Z" fill="${f}" stroke="#1c2f55" stroke-width="2" stroke-linejoin="round"/>`,trait=y=>`<path d="M12 ${y}h40" stroke="#6f86ab" stroke-width="3" stroke-linecap="round"/>`;
  const goutte={p:'<path d="M0-5c3 4 4 5 4 7a4 4 0 0 1-8 0c0-2 1-3 4-7Z" fill="#2f74bd"/>',n:'<path d="M0-5V5M-4.300-2.500l8.600 5M4.300-2.500l-8.600 5" stroke="#2f74bd" stroke-width="2" stroke-linecap="round"/>',g:'<circle r="4" fill="#fff" stroke="#2f74bd" stroke-width="2"/>',o:'<path d="M2-7l-6 8h4l-2 7 7-9h-4Z" fill="#ffb547" stroke="#1c2f55" stroke-width="1.500"/>'};
  return `<svg class="ciel" width="76" height="66" viewBox="0 0 64 56" fill="none" aria-hidden="true">${[()=>astre(32,28,14),()=>astre(44,17,11)+nuage('#fff'),()=>nuage('#cdd9ea'),()=>astre(32,26,13)+trait(24)+trait(32),()=>trait(18)+trait(27)+trait(36),()=>astre(32,18,10)+nuage('#fff',14)][t]()}${[...q].map((k,i)=>`<g transform="translate(${32+(i-(q.length-1)/2)*13} 49)">${goutte[k]}</g>`).join('')}</svg>`};
const PER={6:'Nuit',12:'Matin',18:'Après-midi',0:'Soir'};
// Chaque échéance clôt une période de six heures : celle de 6h décrit la nuit, celle de minuit le soir.
const alt=v=>v==null?'–':v+' m';
const meteo=b=>`${para(b.meteo)}${b.vent.echeances.length?`<div class="mto">${b.vent.echeances.map(e=>{const h=+e.date.slice(11,13),t=TEMPS[e.temps];return `<div><h3>${PER[h]||h+'h'}</h3>${t?ciel(t,h===6||h===0)+`<p class="tps">${t[0]}</p>`:''}<dl><div><dt>Pluie-neige</dt><dd>${alt(e.pluieNeige)}</dd></div>${e.merNuages!=null?`<div><dt>Mer de nuages</dt><dd>${alt(e.merNuages)}</dd></div>`:''}<div><dt>Iso 0 °C</dt><dd>${alt(e.iso)}</dd></div><div><dt>Vent ${b.vent.bas} m</dt><dd>${fl(e.d1,e.f1)}</dd></div><div><dt>Vent ${b.vent.haut} m</dt><dd>${fl(e.d2,e.f2)}</dd></div></dl></div>`}).join('')}</div><p class="note">Vent en km/h</p>`:''}`;
const cm=v=>v==null||v<0?'?':v+' cm';
function enneigement(b){
  const H=b.historique,tous=H.flatMap(j=>j.niveaux.flatMap(n=>[n.nord||0,n.sud||0])),max=Math.max(50,...tous);
  const serie=(a,k)=>H.map(j=>({date:j.date,v:j.niveaux.find(n=>n.alti===a)?.[k]??null})).filter(p=>p.v!=null);
  const courbe=a=>{const W=240,h=64,X=i=>8+i*(W-16)/Math.max(1,H.length-1),Y=v=>h-7-v/max*(h-14),i=d=>H.findIndex(j=>j.date===d);
    return `<svg class="courbe" viewBox="0 0 ${W} ${h}" role="img" aria-label="Neige au sol à ${a} m sur la semaine : ${[['nord','au nord'],['sud','au sud']].map(([k,t])=>{const s=serie(a,k);return s.length?`de ${s[0].v} à ${s.at(-1).v} cm ${t}`:''}).filter(Boolean).join(', ')}"><path d="M4 ${h-7}H${W-4}" class="base"/>${['nord','sud'].map(k=>{const s=serie(a,k);return s.length?`<path d="M${s.map(p=>`${X(i(p.date)).toFixed(1)} ${Y(p.v).toFixed(1)}`).join('L')}" class="l-${k}"/><circle cx="${X(i(s.at(-1).date))}" cy="${Y(s.at(-1).v)}" r="4" class="p-${k}"/>`:''}).join('')}${H.map((j,n)=>{const q=j.niveaux.find(x=>x.alti===a);return q?`<rect x="${X(n)-(W-16)/12}" width="${(W-16)/6}" height="${h}" fill="transparent"><title>${jour(j.date,{weekday:'long',day:'numeric'})} : ${cm(q.nord)} au nord, ${cm(q.sud)} au sud</title></rect>`:''}).join('')}</svg>`};
  return `<table class="enn"><thead><tr><th>Altitude</th><th><i class="c-nord"></i>Nord</th><th><i class="c-sud"></i>Sud</th>${H.length>1?`<th class="sem">Du ${jour(H[0].date,{weekday:'short',day:'numeric'})} au ${jour(H.at(-1).date,{weekday:'short',day:'numeric'})}</th>`:''}</tr></thead><tbody>${[...b.neige].reverse().map(n=>`<tr><th>${n.alti} m</th><td><b>${cm(n.nord)}</b></td><td><b>${cm(n.sud)}</b></td>${H.length>1?`<td class="sem">${courbe(n.alti)}</td>`:''}</tr>`).join('')}</tbody></table>`}
const limite=L=>L.nord!=null||L.sud!=null?`<dl class="lims"><div><dt><i class="c-nord"></i>Versant nord</dt><dd>${alt(L.nord)}</dd></div><div><dt><i class="c-sud"></i>Versant sud</dt><dd>${alt(L.sud)}</dd></div></dl>`:'';
const MF={'Alpes du Nord':'alpes-du-nord','Alpes du Sud':'alpes-du-sud','Pyrénées':'pyrenees','Corse':'corse'};
const mfr=b=>`https://meteofrance.com/meteo-montagne/${MF[b.region]}/risques-avalanche`;
// Le lien vers meteofrance.com ne sert que si le PDF officiel n'a pas pu être récupéré.
const officiel=b=>`<div class="off">${b.pdf?`<a class="bt" href="${esc(b.pdf)}" download="BERA-${slug(b.nom)}-${b.validite.slice(0,10)}.pdf">Télécharger le BERA Météo-France (PDF)</a>`:`<a class="bt" href="${mfr(b)}" target="_blank" rel="noopener">BERA sur meteofrance.com</a>`}</div>
<p class="prev-txt">Bulletin valable en dehors des pistes balisées et ouvertes. Cette page n'en présente qu'une partie : avant toute sortie, lisez le BERA complet de Météo-France.</p>`;
const carteS=(t,h,c='')=>h?`<section class="bl ${c}"><h2>${t}</h2>${h}</section>`:'';
const para=(...p)=>p.filter(Boolean).map(x=>`<p>${esc(x)}</p>`).join('');
function massif(b){
  if(b.indisponible)return `<div class="page"><h1>${esc(b.nom)}</h1><p class="cle">Le bulletin n'a pas pu être récupéré. Cela ne veut pas dire qu'il n'y a pas de risque : consultez <a href="${mfr(b)}">Météo-France</a>.</p></div>`;
  const dec=(t,x)=>carteS(t,para(x)),sit=b.situations.map(n=>`<div>${sat(n)}<b>${SAT[n]}</b></div>`).join('');
  const tete=`<p class="fil"><a href="#accueil">${esc(b.region)}</a></p><h1>${esc(b.nom)}</h1>
<p class="est">Estimation des risques pour le <b>${long(b.validite)}</b></p>${b.redige?`<p class="red">Rédigé le ${dit(b.redige)}</p>`:''}
<div class="gros">${picto(b.max||0,120)}<div><strong>${indice(b.max)}</strong>${b.commentaire?`<p>${esc(b.commentaire)}</p>`:`<ul>${[...b.niveaux].reverse().map(n=>`<li>${esc(lieu(n))} : <b>${n.niveau||'?'}${evo(n)}</b></li>`).join('')}</ul>`}</div></div>${officiel(b)}`;
  const blocs={titre:b.titre||b.avis?`<section class="bl large une">${para(b.titre,b.avis)}</section>`:'',
    sit:carteS('Situation avalancheuse typique',sit&&`<div class="sits">${sit}</div>`),
    pentes:carteS('Les pentes les plus dangereuses',b.pentes?rose(b.pentes)+para(b.pentesTexte):'','cr'),
    dec:dec('Départs spontanés',b.naturel)+dec('Déclenchements provoqués',b.accidentel),
    suite:carteS(`Tendance du ${long(b.dateJ2||new Date(Date.parse(b.validite.slice(0,10))+864e5).toISOString())}`,`${b.j2?`<div class="j2">${picto(b.j2,54)}<b>${indice(b.j2)}</b></div>`:''}${para(b.commentaireJ2)}`,'large'),
    sem:carteS("Risque d'avalanche des 7 derniers jours",b.semaine.length?semaine(b):''),
    nm:carteS(`Aperçu météo pour le ${long(b.validite)}`,meteo(b),'large')+carteS('Épaisseur de neige hors-piste',b.neige.length?enneigement(b):'','large2')+`<div class="pile">${carteS(b.fraiche.alti?`Précipitations à ${b.fraiche.alti} m`:'Précipitations',b.fraiche.jours.length?fraiche(b):'')+carteS("Limite de l'enneigement",limite(b.limites))}</div>`};
  return `<div class="mC"><div class="page"><div>${tete}${alerte(b)}</div>${coupe(b)}</div></div><div class="page blocs">${blocs.titre+`<div class="mur"><div>${blocs.sit+blocs.dec}</div><div>${blocs.pentes+blocs.sem}</div></div>`+(blocs.nm&&`<h2 class="mod">Enneigement et météo</h2>${blocs.nm}`)+blocs.suite}</div>`}
const alerte=b=>perime(b)?'<p class="cle rouge">Ce bulletin n\'est plus valable.</p>':'';
/* Onglet Météo : prévisions Open-Meteo par station, sans rien du BERA. Demandées par le navigateur du visiteur (sans clé, usage non commercial).
   Open-Meteo n'ajuste que la température à l'altitude : pluie, neige et vent valent pour la maille du modèle, d'où une seule valeur par station. */
const WMO={0:['Ciel clair',0],1:['Peu nuageux',1],2:['Partiellement nuageux',1],3:['Couvert',2],45:['Brouillard',4],48:['Brouillard givrant',4],51:['Bruine faible',2,'p'],53:['Bruine',2,'p'],55:['Bruine dense',2,'pp'],56:['Bruine verglaçante faible',2,'p'],57:['Bruine verglaçante',2,'pp'],61:['Pluie faible',2,'p'],63:['Pluie',2,'pp'],65:['Pluie forte',2,'ppp'],66:['Pluie verglaçante faible',2,'p'],67:['Pluie verglaçante',2,'pp'],71:['Neige faible',2,'n'],73:['Neige',2,'nn'],75:['Neige forte',2,'nnn'],77:['Neige en grains',2,'n'],80:['Averses de pluie faibles',1,'p'],81:['Averses de pluie',1,'pp'],82:['Averses de pluie violentes',1,'ppp'],85:['Averses de neige faibles',1,'n'],86:['Averses de neige fortes',1,'nnn'],95:['Orage',2,'o'],96:['Orage, grêle faible',2,'og'],97:['Orage fort',2,'oo'],99:['Orage, forte grêle',2,'og']};
const PREV={},lienS=(m,s)=>`#meteo-${slug(m.nom)}/${slug(s.nom)}`;
const nb=(v,d=0)=>Number.isFinite(v)?v.toLocaleString('fr-FR',{maximumFractionDigits:d}).replace('-','−').replace(/^−0$/,'0'):'–';
const temps=(c,nuit)=>WMO[c]?`<span role="img" aria-label="${WMO[c][0]}" title="${WMO[c][0]}">${ciel(WMO[c],nuit)}</span>`:'–';
const souffle=d=>Number.isFinite(d)?`<svg width="18" height="18" viewBox="0 0 24 24" style="transform:rotate(${Math.round(d)+180}deg)" aria-hidden="true"><path d="M12 3l7 9h-4v9H9v-9H5Z" fill="currentColor"/></svg>`:'';
function previsions(s,[bas,haut]){
  const H=haut.hourly,B=bas.hourly,J=haut.daily,K=bas.daily,now=paris(new Date()).slice(0,13),a=Math.max(0,H.time.findIndex(t=>t.slice(0,13)>=now)),I=[...Array(24).keys()].map(i=>a+i).filter(i=>i<H.time.length);
  const li=(t,f,c='')=>`<tr class="${c}"><th scope="row">${t}</th>${I.map(i=>`<td>${f(i)}</td>`).join('')}</tr>`;
  const heures=`<div class="defile" tabindex="0" role="region" aria-label="24 prochaines heures"><table class="heures"><thead><tr><th></th>${I.map((i,n)=>`<th scope="col">${n===0||H.time[i].slice(11,13)==='00'?`<small>${jour(H.time[i],{weekday:'short'})}</small>`:''}${+H.time[i].slice(11,13)}h</th>`).join('')}</tr></thead><tbody>${li('',i=>temps(H.weather_code[i],H.is_day[i]===0))}${li(`${s.haut} m <small>°C</small>`,i=>nb(Math.round(H.temperature_2m[i])),'fort')}${li(`${s.bas} m <small>°C</small>`,i=>nb(Math.round(B.temperature_2m[i])),'fort')}${li('Précipitations <small>mm</small>',i=>nb(H.precipitation[i],1))}${li('Neige <small>cm</small>',i=>nb(H.snowfall[i],1))}${li('Vent <small>km/h</small>',i=>`${souffle(H.wind_direction_10m[i])}${nb(H.wind_speed_10m[i])}`)}${li('Rafales <small>km/h</small>',i=>nb(H.wind_gusts_10m[i]))}${li('Iso 0 °C <small>m</small>',i=>nb(H.freezing_level_height[i]))}</tbody></table></div>`;
  const mm=(d,i)=>`<b>${nb(Math.round(d.temperature_2m_max[i]))}</b> <span>${nb(Math.round(d.temperature_2m_min[i]))}</span>`,auj=now.slice(0,10);
  const jours=`<table class="jours"><thead><tr><th></th><th></th><th>${s.haut} m<small>max min, °C</small></th><th>${s.bas} m<small>max min, °C</small></th><th>Précip.<small>mm</small></th><th>Neige<small>cm</small></th><th>Rafales<small>km/h</small></th></tr></thead><tbody>${J.time.map((d,i)=>d<auj?'':`<tr><th scope="row">${jour(d,{weekday:'short'})} ${+d.slice(8,10)}</th><td class="tj">${temps(J.weather_code[i])}<span class="lb">${WMO[J.weather_code[i]]?.[0]||''}</span></td><td>${mm(J,i)}</td><td>${mm(K,i)}</td><td>${nb(J.precipitation_sum[i],1)}</td><td>${nb(J.snowfall_sum[i],1)}</td><td>${nb(J.wind_gusts_10m_max[i])}</td></tr>`).join('')}</tbody></table>`;
  return carteS('24 prochaines heures',heures,'large')+carteS('Les prochains jours',jours,'large')+'<p class="note src">Source : <a href="https://open-meteo.com/">Open-Meteo</a>, <a href="https://creativecommons.org/licenses/by/4.0/deed.fr">CC BY 4.0</a>.</p>'}
const cleS=(m,s)=>m.id+'-'+slug(s.nom);
const blocPrev=(m,s)=>{const p=PREV[cleS(m,s)];return p?.d?previsions(s,p.d):p?.ko?'<p class="cle">Prévisions indisponibles pour le moment.</p>':'<p class="note">Chargement…</p>'};
const HEURE='temperature_2m,precipitation,snowfall,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m,freezing_level_height,is_day',JOUR='weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,snowfall_sum,wind_gusts_10m_max';
// Une réponse sert une heure ; après un échec, nouvel essai au bout de cinq minutes.
async function charge(m,s){const k=cleS(m,s),v=PREV[k];if(v&&(v.enCours||Date.now()-v.lu<(v.ko?3e5:36e5)))return;PREV[k]={...v,enCours:true};
  try{const r=await fetch('https://api.open-meteo.com/v1/forecast?'+new URLSearchParams({latitude:`${s.lat},${s.lat}`,longitude:`${s.lon},${s.lon}`,elevation:`${s.bas},${s.haut}`,cell_selection:'nearest',hourly:HEURE,daily:JOUR,timezone:'Europe/Paris',forecast_days:7}),{signal:AbortSignal.timeout(15000)});
    if(!r.ok)throw 0;const d=await r.json();if(!Array.isArray(d)||d.length!==2||d.some(x=>HEURE.split(',').some(c=>!x.hourly?.[c])||JOUR.split(',').some(c=>!x.daily?.[c])))throw 0;PREV[k]={d,lu:Date.now()}}catch{PREV[k]={ko:true,lu:Date.now()}}
  const c=document.querySelector(`[data-prev="${k}"]`);if(c)c.innerHTML=blocPrev(m,s)}
const listeMeteo=()=>`<div class="mC mM"><div class="page"><div><h1>Météo des stations</h1><form class="rech" role="search"><input id="station-meteo" type="search" list="stations" placeholder="Rechercher une station" aria-label="Rechercher une station" autocomplete="off"><button class="bt">Rechercher</button><p id="erreur-meteo" role="alert" hidden>Aucune station trouvée</p></form></div></div></div><div class="page">${REG.map(r=>`<section class="regS"><h2>${r}</h2><div>${de(r).filter(m=>m.stations.length).map(m=>`<section><h3>${esc(m.nom)}</h3><ul>${m.stations.map(s=>`<li><a href="${lienS(m,s)}">${esc(s.nom)}</a></li>`).join('')}</ul></section>`).join('')}</div></section>`).join('')}</div>`;
const pageMeteo=(m,s)=>`<div class="mC mM"><div class="page"><div><p class="fil"><a href="#meteo">Météo des stations</a></p><h1>${esc(s.nom)}</h1><p class="red">${s.bas} à ${s.haut} m</p><p class="lien"><a class="bt" href="#${slug(m.nom)}">Risque d'avalanche : ${esc(m.nom)}</a></p></div></div></div><div class="page prevs" data-prev="${cleS(m,s)}">${blocPrev(m,s)}</div>`;
function comprendre(){$('main').innerHTML=$('guide').innerHTML.replace('GUIDE',GUIDE);
  $('echelle').innerHTML=[5,4,3,2,1].map(n=>`<li>${picto(n,64)}<b>${NOMS[n]}</b></li>`).join('');
  $('situations').innerHTML=[1,2,3,4,5,6].map(n=>`<li>${sat(n,56)}<b>${SAT[n]}</b></li>`).join('')}
const ST=D.massifs.flatMap(m=>m.stations.map(s=>({t:`${s.nom} (${m.nom})`,m,s})));
$('stations').innerHTML=ST.map(s=>`<option value="${esc(s.t)}">`).join('');
const cherche=(c=$('station'),e=$('erreur'))=>{const v=c.value.trim(),q=slug(v);e.hidden=true;if(!v)return;
  const x=ST.find(s=>s.t===v)||(q.length>2&&(ST.find(s=>slug(s.t).startsWith(q))||ST.find(s=>slug(s.s.nom).includes(q)))),m=x?.m||(q.length>2&&D.massifs.find(m=>slug(m.nom).includes(q)));
  if(m){c.value='';c.blur();location.hash=location.hash.startsWith('#meteo')?(x?lienS(x.m,x.s):slug(m.nom)):slug(m.nom)}else e.hidden=false};
$('recherche').onsubmit=e=>{e.preventDefault();cherche()};$('station').onchange=()=>cherche();$('station').oninput=()=>{$('erreur').hidden=true};
function draw(haut){const h=location.hash.slice(1)||'accueil',mt=/^meteo(-|$)/.test(h),[nm,ns]=(mt?h.slice(6):h).split('/'),m=D.massifs.find(x=>slug(x.nom)===nm),s=mt?m?.stations.find(x=>slug(x.nom)===ns):undefined,p=mt?'meteo':m?'':h==='comprendre'?h:'accueil';
  if(s){const g=document.querySelector('.defile')?.scrollLeft||0;$('main').innerHTML=pageMeteo(m,s);if(!haut&&g)document.querySelector('.defile')?.scrollTo(g,0);charge(m,s)}else if(mt){const v=$('station-meteo')?.value||'';$('main').innerHTML=listeMeteo();const c=$('station-meteo'),va=()=>cherche(c,$('erreur-meteo'));c.value=v;c.onchange=va;c.form.onsubmit=e=>{e.preventDefault();va()}}else if(m)$('main').innerHTML=massif(m);else if(p==='comprendre')comprendre();else {$('main').innerHTML=accueil();zoom(zone,1)}
  document.title=mt?(s?s.nom+' : ':'')+'Météo des stations':(m?m.nom+' : ':p==='comprendre'?'Comprendre : ':'')+'Bulletin d’estimation des risques d’avalanche';document.querySelectorAll('nav a').forEach(a=>a.toggleAttribute('aria-current',a.dataset.p===p));
  $('recherche').hidden=mt&&!s;
  if(haut)scrollTo(0,0)}
addEventListener('hashchange',()=>draw(1));draw();
// Une page restée ouverte doit signaler un bulletin devenu périmé.
document.addEventListener('visibilitychange',()=>{if(!document.hidden)draw()});setInterval(draw,6e5);
}
