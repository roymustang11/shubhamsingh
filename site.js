'use strict';
const menu=document.querySelector('#menu'), nav=document.querySelector('#nav');
function toggleNav(state){menu.setAttribute('aria-expanded',String(state));nav.classList.toggle('open',state)}
menu.addEventListener('click',()=>toggleNav(!nav.classList.contains('open')));
document.addEventListener('keydown',e=>{if(e.key==='Escape' && nav.classList.contains('open')){toggleNav(false);menu.focus()}});
document.addEventListener('click',e=>{if(!menu.contains(e.target))toggleNav(false)});

const one=(s,parent=document)=>parent.querySelector(s), many=(s,parent=document)=>[...parent.querySelectorAll(s)];
function choose(group,value){
  many('button',group).forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.val===value)));
}
function watch(group,callback) {
  if(!group)return;
  many('button',group).forEach(b=>b.addEventListener('click',()=>{
     choose(group,b.dataset.val);
     callback(b.dataset.val);
  }));
}
if(one('.copy')){
  one('.copy').onclick=async()=>{
    const text=one('.contact-line a').textContent;
    try{await navigator.clipboard.writeText(text);one('.copied').textContent='Copied'}
    catch{const range=document.createRange();range.selectNodeContents(one('.contact-line a'));window.getSelection().removeAllRanges();window.getSelection().addRange(range);one('.copied').textContent='Email selected'}
    setTimeout(()=>one('.copied').textContent='',2600);
  };
}
if(one('#pubtools')){
 const filters=one('#pubtools .switch'),years=many('.year');
 function update(filter){
   let n=0,prep=0;
   years.forEach(year=>{
     let total=0;
     many('.publication',year).forEach(p=>{
       p.hidden=!(filter==='all'||filter===p.dataset.kind||(filter==='first'&&p.dataset.first==='1'));
       if(!p.hidden)total++;
     });
     year.hidden=!total;
     if(year.classList.contains('preparation'))prep+=total;else n+=total;
   });
   one('#pubcount').textContent=[n||!prep?n+' publication'+(n===1?'':'s'):'',prep?prep+' in preparation':''].filter(Boolean).join(' · ');
 }
 watch(filters,update);
 update('all');
}

function bars(values,max){
  many('.bar').forEach((b,i)=>{
    one('i',b).style.width=values[i]*100/max+'%';
    one('b',b).textContent=values[i].toFixed(2);
  });
}
// Reported point estimates. The controls select observations, never simulated data.
if(one('#embeddings-lab')){
  watch(one('.switch'),value=>{
    const strong=value==='strong';
    one('#variant').src=strong?'assets/radar-l1.png':'assets/radar-l4.png';
    one('#variant').alt=strong?'Same scene with strong speckle added':'Same scene with weaker speckle added';
    bars(strong?[1.53,4.98,7.45,4,4.71]:[.85,.49,1.98,.48,.92],8);
    one('.readout').textContent=strong?'With strong speckle, all five point estimates exceed one land-cover unit. The landscape is unchanged.':'With weaker speckle, only TerraMind’s point estimate exceeds one land-cover unit. The other four fall below the reference.';
  });
}
if(one('#speckle-lab')){
  const scores={synthetic:[.539,.822,.734,.569],capella:[.678,.779,.749,.688]};
  let scene='synthetic', donor=3;
  function compare(){
    const group=scores[scene], result=group[donor-2];
    const ref=scene==='capella'?'a smoothed reference':'the clean synthetic reference';
    const message=['Patching 64 selected neurons with activations from '+ref,'Using the same 64 neurons with activations from a filtered copy of the noisy input','Patching a control set of 64 neurons'];
    const caption=['Clean donor','Filtered donor','Control neurons'][donor-3];
    const names=[scene==='capella'?'Smoothed proxy':'Reference','Visible input','No intervention',caption];
    many('.maegrid figure').forEach((fig,i)=>{
      const im=one('img',fig);
      im.src='assets/mae-'+scene+'-'+(i===3?donor:i)+'.png';im.alt=scene+' – '+names[i];
      one('figcaption',fig).textContent=names[i];
    });
    one('#correlation').textContent=result.toFixed(3);
    one('#intervention').textContent=message[donor-3]+' changes the hidden-pixel correlation from '+group[0].toFixed(3)+' to '+result.toFixed(3)+' for this scene.';
  }
  watch(one('.labhead .switch'),v=>{scene=v;compare()});
  watch(one('.donor .switch'),v=>{donor=Number(v);compare()});
  compare();
}
if(one('#recursive-lab')){
  const layer=one('.dotmatrix');
  // Draw one square for each puzzle, ordered by outcome.
  const dots=Array.from({length:1000},()=>layer.appendChild(document.createElement('i')));
  let attention=true, extended=true;
  function reflect(){
    const [early,late]=attention?[592,283]:[744,175],total=early+(extended?late:0);
    dots.forEach((dot,i)=>dot.className=i<early?'early':i<total?'late':'');
    one('#solved').textContent=total;
    one('#early').textContent=early;
    one('#late').textContent=extended?late:'—';
    one('#miss').textContent=1000-total;
    one('#solve-summary').textContent=extended?'Of the '+(1000-early)+' puzzles unresolved at step 16, the model eventually solved '+late+' ('+(late*100/(1000-early)).toFixed(1)+'%).':'At the usual stopping point, '+(1000-early)+' puzzles remain unresolved. Select 512 steps to see how many more the same model can solve.';
  }
  watch(one('.labhead .switch'),v=>{attention=v==='attention';reflect()});
  watch(one('.solve-info .switch'),v=>{extended=v==='512';reflect()});
  reflect();
}
if(one('#wheat-lab')){
  const steps=one('#steps');
  function refine(){
    const i=Number(steps.value)/2;
    const scores=[[.72,.79,.77],[.74,.81,.76],[.78,.86,.76],[.82,.90,.80],[.84,.92,.83]];
    const mean=[.76,.77,.80,.84,.86][i];
    bars(scores[i],1);
    one('#step-count').textContent=i?steps.value+' updates':'Initial proposal';
    one('#step-summary').textContent=i?'After '+steps.value+' updates, mean R² is '+mean.toFixed(2)+' across the three targets, up from 0.76.':'The initial joint estimate has a mean R² of 0.76 across the three targets.';
  }
  steps.addEventListener('input',refine);refine();
}


const themeButton=one('#theme');
function labelTheme(){
 const current=document.documentElement.dataset.theme==='light';
 const label='Switch to '+(current?'dark':'light')+' theme';
 themeButton.title=label;themeButton.setAttribute('aria-label',label);
}
labelTheme();
themeButton.onclick=()=>{
 const target=document.documentElement.dataset.theme==='light'?'dark':'light';
 document.documentElement.dataset.theme=target;
 try{localStorage.setItem('paperTheme',target)}catch(e){}
 labelTheme();
};

if(one('.network')){
 const graph=one('.network'),lines=one('svg',graph);
 const projects=many('.project-node'),areas=many('.field'),nodes=projects.concat(areas);
 const list=one('.project-list'),entries=many('.study'),reset=one('.reset'),career=one('.opening .switch');
 const tag=(el,t)=>el.dataset.topics.split(' ').includes(t);
 const byId=new Map(entries.map(el=>[el.dataset.id,el]));
 const value=btn=>btn.dataset.project||btn.dataset.topic;
 const byNode=new Map(nodes.map(btn=>[value(btn),btn]));
 const edges=[];
 let active='all';
 // Only connect a project to the areas it actually studies.
 for(const p of projects)for(const f of areas)if(tag(p,f.dataset.topic)){
   const edge=document.createElementNS('http://www.w3.org/2000/svg','path');
   lines.append(edge);edges.push({edge,p,f});
 }
 function draw(){
   const base=graph.getBoundingClientRect(),mobile=matchMedia('(max-width:680px)').matches;
   const get=el=>{
    const r=el.getBoundingClientRect();return [r.left-base.left+r.width/2,r.top-base.top+r.height/2];
   };
   for(const {edge,p,f} of edges){
     const right=!mobile&&p.parentNode.classList.contains('right');
     const [x,y]=get(one('i',p)),[a,b]=get(one(right?'i:last-child':'i:first-child',f));
     const mid=(a+x)/2;
     edge.setAttribute('d','M'+x+','+y+' C'+mid+','+y+' '+mid+','+b+' '+a+','+b);
   }
 }
 const included=(el,key)=>key==='prep'?el.dataset.prep==='1':el.dataset.stage===key;
 function illuminate(key){
   const target=byNode.get(key);
   const isStage=['postdoc','phd','prep'].includes(key);
   const show=new Set([target]);
   for(const {edge,p,f} of edges){
     const hit=target===p||target===f||(isStage&&included(byId.get(value(p)),key));
     if(hit){show.add(p);show.add(f)}
     edge.classList.toggle('on',hit);edge.classList.toggle('faint',key!=='all'&&!hit);
   }
   for(const b of nodes){
    b.classList.toggle('linked',show.has(b));
    b.classList.toggle('muted',key!=='all'&&!show.has(b));
   }
 }
 function update(key,reveal){
   if(!byNode.has(key)&&!['phd','postdoc','prep','all'].includes(key))key='all';
   active=key;
   const picked=byId.get(key), topic=byNode.get(key)?.dataset.topic;
   const stage=['postdoc','phd','prep'].includes(key)?key:'all';
   choose(career,stage);
   let total=0;
   const order=picked?[picked,...entries.filter(el=>el!==picked)]:entries;
   order.forEach(el=>{
    el.hidden=topic?!tag(el,topic):stage!=='all'&&!included(el,stage);
    el.classList.toggle('picked',el===picked);
    if(!el.hidden)total++;
   });
   list.replaceChildren(...order);
   nodes.forEach(b=>b.setAttribute('aria-pressed',String(value(b)===key)));
   illuminate(key);
   reset.hidden=key==='all';
   const heading=topic?byNode.get(key).textContent:stage==='postdoc'?'Postdoctoral research':stage==='phd'?'Doctoral research':stage==='prep'?'In preparation':'All projects';
   one('#selection').textContent=picked?'Selected project · '+byNode.get(key).textContent:heading+' ('+total+')';
   if(reveal){
     const first=one('.study:not([hidden])',list);
     const box=first.getBoundingClientRect();
     if(box.bottom>innerHeight-12||box.top<0){
       const title=one('.results').getBoundingClientRect();
       const top=Math.min(title.top-12,box.bottom-innerHeight+24);
       window.scrollBy({top,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
     }
   }
 }
 function change(key,reveal=true){
   if(key===active&&key!=='all'&&byNode.has(key))key='all';
   history.replaceState(null,'',location.pathname+location.search+(key==='all'?'':'#'+key));
   update(key,reveal);
 }
 for(const btn of nodes){
   btn.addEventListener('click',()=>change(value(btn)));
   btn.addEventListener('pointerenter',e=>{if(active==='all' && e.pointerType==='mouse' && !matchMedia('(max-width:680px)').matches)illuminate(value(btn))});
   btn.addEventListener('pointerleave',()=>illuminate(active));
   btn.addEventListener('focus',()=>{if(btn.matches(':focus-visible'))illuminate(value(btn))});
   btn.addEventListener('blur',()=>illuminate(active));
 }
 watch(career,k=>change(k));
 reset.addEventListener('click',()=>{change('all',false);one('button',career).focus({preventScroll:true});graph.scrollIntoView({block:'nearest'})});
 window.addEventListener('hashchange',()=>update(location.hash.slice(1),true));
 update(location.hash.slice(1),false);
 new ResizeObserver(draw).observe(graph);
 document.fonts.ready.then(draw); draw();
}

