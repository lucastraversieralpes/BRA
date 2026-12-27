{
const D=JSON.parse(document.getElementById('data').textContent),$=i=>document.getElementById(i),root=document.documentElement;
const NOMS=['Non communiqué','Faible','Limité','Marqué','Fort','Très fort'],COUL=['#c9d2d9','#ccff66','#ffff00','#ff9900','#e00000','#4a0010'],ENCRE=['#10263a','#10263a','#10263a','#10263a','#fff','#fff'];
const SAT={1:['Neige fraîche','La neige tombée récemment surcharge le manteau.','Attendez que la neige se tasse, surtout après une grosse chute.'],2:['Neige ventée','Le vent a déposé des plaques, souvent près des crêtes et dans les creux.','Repérez les accumulations et contournez-les.'],3:['Couche fragile persistante','Une couche fragile est enfouie, invisible en surface, parfois pendant des semaines.','Gardez de la marge : les indices sont rares sur le terrain.'],4:['Neige humide','La fonte ou la pluie affaiblit la neige.','Partez tôt et rentrez avant que la neige ne ramollisse.'],5:['Avalanche de fond','Tout le manteau glisse sur un sol lisse, à toute heure.','Ne restez pas sous des fissures ouvertes dans la neige.'],6:['Pas de situation dominante','Aucun problème ne ressort, mais une avalanche reste possible.','Restez attentif aux pentes raides.']};
const ECH=[0,['La neige est bien stabilisée presque partout.','Un départ demande en général une forte surcharge, dans de rares pentes très raides.'],['La neige est moins stable dans quelques pentes raides.','Un déclenchement est possible, surtout par forte surcharge.'],['La neige est peu stable dans de nombreuses pentes raides.','Une personne seule peut parfois suffire. De grandes avalanches peuvent partir seules.'],['La neige est instable dans la plupart des pentes raides.','Une personne seule suffit probablement, dans de nombreuses pentes.'],["L'instabilité est générale.",'De très grandes avalanches partent seules, même en terrain peu raide.']];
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
const echelle=()=>{const c=compte();return `<section class="ech"><h2>L'échelle de risque</h2><ol>${[5,4,3,2,1].map(n=>`<li>${picto(n,58)}<div><b>${NOMS[n]}</b><p>${ECH[n][0]}</p></div><span>${c[n]} massif${c[n]>1?'s':''}</span></li>`).join('')}</ol><p class="note">Nombre de massifs dans les derniers bulletins. ${maj()}.</p></section>`};
const compte=()=>{const c=[0,0,0,0,0,0];D.massifs.forEach(m=>c[niv(m)]++);return c};
const listeR=r=>`<section class="reg"><h2>${r}</h2><ul class="liste">${de(r).map(m=>`<li><a href="#${slug(m.nom)}">${picto(niv(m),32)}<span>${esc(m.nom)}</span><em>${perime(m)?'Périmé':NOMS[niv(m)]}</em></a></li>`).join('')}</ul></section>`;
const maj=()=>`Bulletins récupérés le ${dit(paris(new Date(D.genere)))}`;
const accueil=()=>`<div class="hC">${decor()}<div class="txt"><h1>Bulletin d’estimation des risques d’avalanche</h1><p class="chapo">Avant chaque sortie, prenez le temps de consulter le BERA</p></div></div><div class="page"><div class="duo"><div>${carte()}</div>${echelle()}</div><div class="regs">${REG.map(listeR).join('')}</div></div>`;
const decor=()=>`<svg class="decor" viewBox="0 0 1200 420" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="ci" x2="0" y2="1"><stop stop-color="#5d9bd3"/><stop offset="1" stop-color="#ffd9c2"/></linearGradient></defs><rect width="1200" height="420" fill="url(#ci)"/><circle cx="955" cy="205" r="40" fill="#fff3d6"/><path d="M0 300 140 190 260 270 420 130 560 260 720 170 880 290 1040 180 1200 280V420H0Z" fill="#a9b9dc"/><path d="M0 360 180 250 300 320 520 150 610 215 690 185 860 330 1010 240 1200 350V420H0Z" fill="#f7fbff"/><path d="M520 150 610 215 690 185 860 330 1010 240 1200 350V420H700L640 330 660 280 560 220ZM180 250 300 320 340 420H190L230 330Z" fill="#b8cfea"/><path d="M0 400Q300 340 600 385T1200 370V420H0Z" fill="#fff"/>${[1010,1050,1090,1140,1170].map((x,i)=>`<path d="M${x} ${335+i%3*8}l14 50h-28Z" fill="#1f4a5c"/>`).join('')}</svg>`;
/* Graphiques du bulletin */
const lieu=x=>{const m=x.lieu.match(/^([<>])\s*(\d+)/);return m?`${m[1]==='<'?'Sous':'Au-dessus de'} ${m[2]} m`:({E:'Versants est',S:'Versants sud',O:'Versants ouest',W:'Versants ouest',N:'Versants nord'}[x.lieu]||x.lieu||'Tout le massif')};
const evo=x=>/^[1-5]$/.test(x.evolution)?` puis ${x.evolution}`:x.evolution?` (${esc(x.evolution)})`:'';
function coupe(b){const W=700,H=430,h0=600,h1=Math.max(b.haut||3000,(b.altitude||0)+500,2800),Y=a=>H-34-(a-h0)/(h1-h0)*(H-90),X=350;
  const bas=b.niveaux.find(x=>x.lieu[0]==='<'),haut=b.niveaux.find(x=>x.lieu[0]==='>'),n0=b.niveaux[0].niveau||0,yc=b.altitude?Y(b.altitude):0,sm=Y(h1),bord=(P,y)=>{for(let i=1;i<P.length;i++)if(y<=P[i][1]&&y>=P[i-1][1])return P[i-1][0]+(y-P[i-1][1])/(P[i][1]-P[i-1][1])*(P[i][0]-P[i-1][0]);return P.at(-1)[0]},xg=y=>bord([[X,sm],[X-46,sm+86],[X-70,sm+92],[X-265,H-34]],y),xd=y=>bord([[X,sm],[X+34,sm+48],[X+58,sm+48],[X+265,H-34]],y);
  const fig=`M${X} ${sm} L${X+34} ${sm+48} ${X+58} ${sm+44} ${X+265} ${H-34}H${X-265}L${X-70} ${sm+92} ${X-46} ${sm+86}Z`;
  const max=Math.max(100,...b.neige.flatMap(n=>[n.nord||0,n.sud||0]));
  return `<svg class="coupe" viewBox="-75 0 ${W+120} ${H}" role="img" aria-label="Coupe du massif : risque et épaisseur de neige selon l'altitude"><clipPath id="cp"><path d="${fig}"/></clipPath><g clip-path="url(#cp)">${bas&&haut?`<rect width="${W}" height="${yc}" fill="${COUL[haut.niveau||0]}"/><rect y="${yc}" width="${W}" height="${H}" fill="${COUL[bas.niveau||0]}"/>`:b.niveaux.length>1?`<rect width="${X}" height="${H}" fill="${COUL[b.niveaux[1].niveau||0]}"/><rect x="${X}" width="${X}" height="${H}" fill="${COUL[n0]}"/>`:`<rect width="${W}" height="${H}" fill="${COUL[n0]}"/>`}<path d="M${X} ${sm}L${X+34} ${sm+48} ${X+58} ${sm+44} ${X+265} ${H-34}H${X+30}L${X-10} ${sm+190} ${X+22} ${sm+110}Z" fill="#10263a" opacity=".12"/></g><path d="${fig}" class="tr"/>
  ${bas&&haut?`<path d="M${xg(yc)} ${yc}H${xd(yc)}" class="lim"/><text x="${X}" y="${yc-10}" text-anchor="middle" class="fort" style="fill:${ENCRE[haut.niveau||0]}">${haut.niveau||'?'}</text><text x="${X}" y="${yc+26}" text-anchor="middle" class="fort" style="fill:${ENCRE[bas.niveau||0]}">${bas.niveau||'?'}</text><text x="${xg(yc)+14}" y="${yc+22}" class="alt" style="fill:${ENCRE[bas.niveau||0]}">${b.altitude} m</text>`:''}
  <text x="8" y="20" class="alt">Versant nord</text><text x="${W-8}" y="20" text-anchor="end" class="alt">Versant sud</text>
  ${b.neige.map(n=>{const y=Y(n.alti);return [['nord',-1],['sud',1]].map(([k,s])=>{const v=n[k];if(v==null||v<0)return '';const l=Math.max(2,v/max*62),x=s<0?xg(y)-12-l:xd(y)+12;return `<rect x="${x}" y="${y-7}" width="${l}" height="14" rx="3" class="nei"/><text x="${s<0?x-6:x+l+6}" y="${y+5}" text-anchor="${s<0?'end':'start'}" class="cm">${s<0?`${n.alti} m : `:''}${v} cm</text>`}).join('')}).join('')}
  <text x="${X}" y="${H-8}" text-anchor="middle" class="cm">En bleu, l'épaisseur de neige au sol</text></svg>`}
function rose(p){const K=['N','NE','E','SE','S','SW','W','NW'],L={SW:'SO',W:'O',NW:'NO'},pt=(a,r)=>`${(120+r*Math.sin(a)).toFixed(1)} ${(120-r*Math.cos(a)).toFixed(1)}`;return `<svg class="rose" viewBox="0 0 240 240" role="img" aria-label="Orientations les plus dangereuses : ${K.filter(k=>p[k]).map(k=>L[k]||k).join(', ')}">${K.map((k,i)=>{const a=i*Math.PI/4,h=Math.PI/8,[x,y]=pt(a,104).split(' ');return `<path d="M120 120L${pt(a-h,86)}A86 86 0 0 1 ${pt(a+h,86)}Z" class="${p[k]?'oui':'non'}"/><text x="${x}" y="${+y+6}" text-anchor="middle">${L[k]||k}</text>`}).join('')}</svg>`}
const semaine=b=>`<div class="barres">${[...b.semaine.map(s=>({d:s.date,n:s.niveau})),{d:b.validite,n:b.max,x:1}].map(s=>`<div${s.x?' class="auj"':''}><i style="height:${(s.n||0)*18+4}px;background:${COUL[s.n||0]}"></i><b>${s.n||'?'}</b><span>${jour(s.d,{weekday:'short',day:'numeric'})}</span></div>`).join('')}</div>`;
const fraiche=b=>{const m=Math.max(20,...b.fraiche.jours.map(j=>j.max||0));return `<div class="barres neige">${b.fraiche.jours.map(j=>`<div${b.redige&&j.date>b.redige.slice(0,10)?' class="prev"':''}><i style="height:${(j.max||0)/m*90+2}px"></i><b>${j.max==null?'?':j.max===j.min?j.max:`${j.min}-${j.max}`}</b><span>${jour(j.date,{weekday:'short',day:'numeric'})}</span></div>`).join('')}</div><p class="note">En cm sur 24 h${b.fraiche.alti?`, à ${b.fraiche.alti} m`:''}. Barres estompées : prévision.</p>`};
const ANG={N:180,NE:225,E:270,SE:315,S:0,SO:45,O:90,NO:135};
const fl=(d,f)=>`<span class="fl">${ANG[d]===undefined?'':`<svg width="26" height="26" viewBox="0 0 24 24" style="transform:rotate(${ANG[d]}deg)" aria-hidden="true"><path d="M12 3l7 9h-4v9H9v-9H5Z" fill="currentColor"/></svg>`}<b>${f==null?'?':f}</b> ${esc(d)}</span>`;
const vent=b=>`<table class="vent"><thead><tr><th></th><th>${b.vent.bas} m</th><th>${b.vent.haut} m</th><th>0 °C à</th></tr></thead><tbody>${b.vent.echeances.map(e=>`<tr><th>${jour(e.date,{weekday:'short'})} ${+e.date.slice(11,13)}h</th><td>${fl(e.d1,e.f1)}</td><td>${fl(e.d2,e.f2)}</td><td>${e.iso==null?'?':e.iso+' m'}</td></tr>`).join('')}</tbody></table><p class="note">Vent en km/h. La flèche montre où il souffle.</p>`;
const MF={'Alpes du Nord':'alpes-du-nord','Alpes du Sud':'alpes-du-sud','Pyrénées':'pyrenees','Corse':'corse'};
const mfr=b=>`https://meteofrance.com/meteo-montagne/${MF[b.region]}/risques-avalanche`;
// Le lien vers meteofrance.com ne sert que si le PDF officiel n'a pas pu être récupéré.
const officiel=b=>`<div class="off">${b.pdf?`<a class="bt" href="${esc(b.pdf)}" target="_blank" rel="noopener">Bulletin officiel (PDF)</a>`:`<a class="bt" href="${mfr(b)}" target="_blank" rel="noopener">Bulletin officiel sur meteofrance.com</a>`}</div>`;
const carteS=(t,h,c='')=>h?`<section class="bl ${c}"><h2>${t}</h2>${h}</section>`:'';
const para=(...p)=>p.filter(Boolean).map(x=>`<p>${esc(x)}</p>`).join('');
const stations=b=>b.stations.length?`<ul class="sta">${b.stations.map(s=>`<li><b>${esc(s.nom)}</b><span>${s.bas} à ${s.haut} m${s.partiel?', en partie':''}</span></li>`).join('')}</ul>`:'';
function massif(b){
  if(b.indisponible)return `<div class="page"><h1>${esc(b.nom)}</h1><p class="cle">Le bulletin n'a pas pu être récupéré. Cela ne veut pas dire qu'il n'y a pas de risque : consultez <a href="${mfr(b)}">Météo-France</a>.</p></div>`;
  const F={N:'nord',NE:'nord-est',E:'est',SE:'sud-est',S:'sud',SW:'sud-ouest',W:'ouest',NW:'nord-ouest'},pp=b.pentes?Object.keys(F).filter(k=>b.pentes[k]):[];
  const x={
  tete:`<p class="fil"><a href="#accueil">${esc(b.region)}</a></p><h1>${esc(b.nom)}</h1><div class="gros">${picto(b.max||0,120)}<div><strong>Risque ${b.max||'?'}, ${NOMS[b.max||0].toLowerCase()}</strong>${b.niveaux.length>1||b.niveaux[0].evolution?`<ul>${[...b.niveaux].reverse().map(n=>`<li>${esc(lieu(n))} : <b>${n.niveau||'?'}${evo(n)}</b></li>`).join('')}</ul>`:'<p>Même niveau dans tout le massif</p>'}</div></div><p class="val">Valable jusqu'au ${jour(b.validite,{weekday:'long',day:'numeric',month:'long'})}</p>${officiel(b)}`,
  sit:b.situations.length?`<div class="sits">${b.situations.map(n=>`<div>${sat(n)}<div><b>${SAT[n][0]}</b><p>${SAT[n][1]}</p></div></div>`).join('')}</div>`:'',
  pentes:b.pentes?`${rose(b.pentes)}<p>${pp.length===8?'Toutes les orientations sont concernées.':pp.length?`Surtout ${pp.map(k=>F[k]).join(', ')}. Les autres pentes ne sont pas sûres pour autant.`:'Aucune orientation signalée.'}</p>`:'',
  dec:`${b.accidentel?`<h3>Au passage d'un skieur</h3>${para(b.accidentel)}`:''}${b.naturel?`<h3>Départs spontanés</h3>${para(b.naturel)}`:''}`,
  suite:`${b.j2?`<div class="j2">${picto(b.j2,54)}<b>Risque ${b.j2}, ${NOMS[b.j2].toLowerCase()}</b></div>`:''}${para(b.commentaireJ2)}`,
  stab:`${b.titre?`<p class="titre">${esc(b.titre)}</p>`:''}${para(b.detail||b.stabilite)}`,lim:b.limites.nord||b.limites.sud?`<p class="note">Neige continue dès ${b.limites.nord??'?'} m au nord et ${b.limites.sud??'?'} m au sud.</p>`:''};
  const blocs={sit:carteS("D'où vient le danger",x.sit),pentes:carteS('Pentes les plus dangereuses',x.pentes,'cr'),dec:carteS('Déclenchements possibles',x.dec),suite:carteS(`Tendance pour ${jour(b.dateJ2||new Date(Date.parse(b.validite.slice(0,10))+864e5).toISOString(),{weekday:'long',day:'numeric',month:'long'})}`,x.suite,'large'),sem:b.semaine.length?carteS('Le risque sur une semaine',semaine(b)):'',fr:b.fraiche.jours.length?carteS('Neige fraîche',fraiche(b)):'',vent:b.vent.echeances.length?carteS('Vent et isotherme',vent(b)+para(b.meteo)):carteS('Météo',para(b.meteo)),sta:carteS(`Stations du massif`,stations(b),'large'),stab:carteS('Stabilité, en détail',x.stab,'texte'),qual:carteS('Qualité de la neige',para(b.qualite)+x.lim,'texte')};
  const al=perime(b)?'<p class="cle rouge">Ce bulletin n\'est plus valable. Consultez Météo-France avant de sortir.</p>':'';
  return `<div class="mC"><div class="page"><div>${x.tete}${al}</div>${coupe(b)}</div></div><div class="page blocs">${`<div class="mur"><div>${blocs.sit+blocs.dec}</div><div>${blocs.pentes+blocs.sem}</div><div>${blocs.fr+blocs.vent}</div></div>`+blocs.sta+blocs.stab+blocs.qual+blocs.suite}</div>`}
function comprendre(){$('main').innerHTML=$('guide').innerHTML;
  $('etapes').innerHTML=[['Le niveau','Le chiffre de 1 à 5 est le maximum du massif.'],["L'altitude et l'heure",'Le risque change souvent au-dessus d\'une altitude, ou au fil de la journée.'],["L'orientation",'La rose montre les pentes les plus exposées. Les autres ne sont pas sûres pour autant.'],['La situation','Neige ventée, humide, couche fragile : elle dit quoi chercher sur le terrain.'],['Le texte','La partie « stabilité » est la plus utile. Finissez par la tendance.']].map(([t,p])=>`<li><b>${t}</b><p>${p}</p></li>`).join('');
  $('echelle').innerHTML=[5,4,3,2,1].map(n=>`<div class="niv"><div class="bd" style="background:${COUL[n]};color:${ENCRE[n]}">${picto(n,52)}<b>${NOMS[n]}</b></div><div><p><b>${ECH[n][0]}</b></p><p>${ECH[n][1]}</p></div></div>`).join('');
  $('situations').innerHTML=[1,2,3,4,5,6].map(n=>`<div class="si">${sat(n,56)}<div><h3>${SAT[n][0]}</h3><p>${SAT[n][1]}</p><p><b>${SAT[n][2]}</b></p></div></div>`).join('')}
let zoneCam='alpes';
const cam=s=>`<li><b>${esc(s.nom)}</b><span>${s.bas} à ${s.haut} m</span>${s.webcams.map(([n,u])=>`<a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a>`).join('')}</li>`;
function webcams(){$('main').innerHTML=`<div class="page"><h1>Webcams</h1><p class="chapo">Regardez l'enneigement et la visibilité dans les stations, massif par massif. Chaque webcam s'ouvre dans un nouvel onglet, chez son diffuseur.</p>
<div class="zones" role="group" aria-label="Choix des montagnes">${Object.entries(ZONES).map(([k,[n]])=>`<button data-w="${k}" aria-pressed="${k===zoneCam}"><b>${n}</b></button>`).join('')}</div>
${D.massifs.filter(m=>m.carte===zoneCam&&m.stations.some(s=>s.webcams)).map(m=>`<section class="cams"><h2>${picto(niv(m),40)}${esc(m.nom)}<a href="#${slug(m.nom)}">Lire le bulletin</a></h2><ul>${m.stations.filter(s=>s.webcams).map(cam).join('')}</ul></section>`).join('')}
<p class="note">Une webcam ne montre pas le risque d'avalanche : lisez toujours le bulletin du massif.</p></div>`;
  document.querySelectorAll('[data-w]').forEach(b=>b.onclick=()=>{zoneCam=b.dataset.w;webcams();document.querySelector(`[data-w="${zoneCam}"]`).focus()})}
const ST=D.massifs.flatMap(m=>m.stations.map(s=>({t:`${s.nom} (${m.nom})`,m})));
$('stations').innerHTML=ST.map(s=>`<option value="${esc(s.t)}">`).join('');
const cherche=()=>{const c=$('station'),v=c.value.trim(),q=slug(v),e=$('erreur');e.hidden=true;if(!v)return;
  const m=ST.find(s=>s.t===v)?.m||(q.length>2&&(ST.find(s=>slug(s.t).startsWith(q))?.m||ST.find(s=>slug(s.t).includes(q))?.m||D.massifs.find(m=>slug(m.nom).includes(q))));
  if(m){c.value='';c.blur();location.hash=slug(m.nom)}else e.hidden=false};
$('recherche').onsubmit=e=>{e.preventDefault();cherche()};$('station').onchange=cherche;$('station').oninput=()=>{$('erreur').hidden=true};
function draw(haut){const h=location.hash.slice(1)||'accueil',m=D.massifs.find(x=>slug(x.nom)===h),p=m?'':['comprendre','webcams'].includes(h)?h:'accueil';
  if(m)$('main').innerHTML=massif(m);else if(p==='comprendre')comprendre();else if(p==='webcams')webcams();else {$('main').innerHTML=accueil();zoom(zone,1)}
  document.title=(m?m.nom+' : ':p==='comprendre'?'Comprendre : ':p==='webcams'?'Webcams : ':'')+'Bulletin d’estimation des risques d’avalanche';document.querySelectorAll('nav a').forEach(a=>a.toggleAttribute('aria-current',a.dataset.p===p));
  if(haut)scrollTo(0,0)}
addEventListener('hashchange',()=>draw(1));draw();
// Une page restée ouverte doit signaler un bulletin devenu périmé.
document.addEventListener('visibilitychange',()=>{if(!document.hidden)draw()});setInterval(draw,6e5);
}
