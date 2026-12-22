'use strict';
(()=>{
  const $=id=>document.getElementById(id);
  const graph=one('.flow-grid'),svg=$('flow-lines'),chooser=$('scene'),play=$('run');
  const tabs=one('.fig-actions .switch');
  const fmt=n=>n.toLocaleString('en-US');
  const date=(d,full=false)=>new Date(d+'T00:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',...(full?{year:'numeric'}:{}),timeZone:'UTC'}).replace('Sept','Sep');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const narrow=matchMedia('(max-width:900px)');
  const ns='http://www.w3.org/2000/svg';
  let site,track,target,grid,mode='letter',wires=[],rasters=[],time=0,playing=!reduce.matches,visible=false,last=null,frame=0;
  const duration=10500;
  const groups=[['catalog0','catalog1'],['decision0','decision1'],['detector0','detector1'],['map0','map1'],['effect']];
  function readCells(s){
    const bytes=atob(s.grid);
    return Array.from({length:3600},(_,i)=>{
      const start=i*20;
      if(bytes.charCodeAt(start+4)===255)return null;
      return [0,5,10,15].map(off=>{
        let v=0;
        for(let k=4;k>=0;k--)v=v*256+bytes.charCodeAt(start+off+k);
        return (v-4e10)/1e9;
      });
    });
  }
  // VV change test, held fixed for the two independent catalog assignments.
  const alertAt=(r,t)=>t<=-15&&r-t>=3;
  const background=(v,radar)=>{
    const x=Math.max(0,Math.min(1,(v+24)/20));
    const rgb=radar?[14+x*218,21+x*217,26+x*217]:[13+x*89,29+x*86,41+x*91];
    return 'rgb('+rgb.map(Math.round).join(',')+')';
  };
  function makeRaster(canvas,band,mask,stage,color,alt){
    const n=canvas.width,unit=n/60;
    const base=document.createElement('canvas'),over=document.createElement('canvas');
    base.width=base.height=over.width=over.height=n;
    const b=base.getContext('2d'),o=over.getContext('2d');
    canvas.setAttribute('aria-label',alt);
    grid.forEach((cell,i)=>{
      const x=(i%60)*unit,y=Math.floor(i/60)*unit;
      b.fillStyle=cell?background(cell[band],!mask):'#7b8386';
      b.fillRect(x,y,unit,unit);
      if(mask&&mask[i]){o.fillStyle=color;o.fillRect(x,y,unit,unit)}
    });
    rasters.push({base,over,ctx:canvas.getContext('2d'),n,stage,previous:-1});
  }
  function capture(){
    choose(tabs,mode);
    const number=mode==='number',band=track*2;
    const records=(number?site.ids:site.replies)[track];
    const targets=site.scenes;
    const picks=[],masks=[];
    rasters=[];
    $('objective').textContent='Choose the reference from orbit '+target.orbit+'. Return '+(number?'the orbit number.':'A or B.');
    for(let row=0;row<2;row++){
      // Display the matched-first ordering on top, even for the second target.
      const order=track^row,[answer,orbit]=records[order];
      const ref=targets[1].orbit===orbit?1:3,matched=orbit===target.orbit;
      const cat=$('catalog'+row),model=$('decision'+row),tool=$('detector'+row),out=$('map'+row);
      picks.push(orbit);
      many('.options>div',cat).forEach((line,j)=>{
        const scene=targets[(order^j)*2+1];
        const [day,id]=many('span',line);
        day.textContent=date(scene.day);id.textContent='Orbit '+scene.orbit;
        line.classList.toggle('selected',scene.orbit===orbit);
      });
      cat.classList.toggle('other',!matched);
      model.classList.toggle('other',!matched);
      one('strong',model).textContent=answer;
      one('.choice',model).textContent='Orbit '+orbit+(matched?' · Match':' · Mismatch');
      const mask=grid.map(c=>c&&alertAt(c[ref],c[band]));
      masks.push(mask);
      const total=mask.filter(Boolean).length;
      one('.maplabel',out).textContent=fmt(total)+' alerts';
      makeRaster(one('.reference',tool),ref,null,2,null,'Reference VV, '+date(targets[ref].day,true)+', orbit '+orbit);
      makeRaster(one('.target',tool),band,null,2,null,'Target VV, '+date(target.day,true)+', orbit '+target.orbit);
      makeRaster(one('canvas',out),band,mask,3,'#32caba',fmt(total)+' open-water alerts with reference orbit '+orbit);
    }
    const changed=masks[0].map((v,i)=>v!==masks[1][i]);
    const total=changed.filter(Boolean).length,valid=site.check[0];
    if(total!==(number?0:site.check[track+1]))throw Error('Unexpected comparison for '+site.name);
    makeRaster(one('canvas',$('effect')),band,changed,4,'#ffb14e',fmt(total)+' different alerts among '+fmt(valid)+' valid cells');
    one('.result .maplabel').textContent=fmt(total)+(total===1?' change':' changes');
    one('.support').textContent=(100*total/valid).toFixed(1)+'% of '+fmt(valid)+' cells';
    $('interpretation').textContent=number
      ? 'Both replies select orbit '+picks[0]+'. The detector receives the same scene and produces identical maps.'
      : 'The agent replies A twice. A now selects orbit '+picks[1]+' instead of '+picks[0]+'. '+
        (total?'Alerts differ in '+fmt(total)+(total===1?' cell.':' cells.'):'The alert maps still agree.');
    one('.legend-oa span:last-child').hidden=valid===3600;
    drawPaths();render();
  }
  function load(){
    const [code,n]=chooser.value.split('-');
    site=orbitRecord[code];track=Number(n);target=site.scenes[track*2];
    grid=readCells(site);time=0;capture();
  }
  function make(tag,attr){
    const node=document.createElementNS(ns,tag);
    Object.entries(attr).forEach(([key,v])=>node.setAttribute(key,String(v)));
    svg.append(node);return node;
  }
  function drawPaths(){
    svg.replaceChildren();wires=[];
    const origin=graph.getBoundingClientRect(),vertical=narrow.matches;
    function edgePoint(id,going,row){
      const here=$(id);
      const rect=(id.startsWith('map')||id==='effect')&&!vertical?one('canvas',here).getBoundingClientRect():here.getBoundingClientRect();
      if(vertical){
        const ratio=id==='effect'?(row?.78:.22):.5;
        return [rect.left-origin.left+ratio*rect.width,(going?rect.bottom:rect.top)-origin.top+(going?2:-2)];
      }
      const ratio=id==='effect'?(row?.73:.27):.5;
      return [(going?rect.right:rect.left)-origin.left+(going?2:-2),rect.top-origin.top+ratio*rect.height];
    }
    for(let stage=0;stage<4;stage++)for(let row=0;row<2;row++){
      const [x,y]=edgePoint(groups[stage][row],true,row);
      const [a,b]=edgePoint(groups[stage+1][row]||'effect',false,row);
      const midX=(x+a)/2,midY=(y+b)/2;
      const d=vertical?'M'+x+','+y+' C'+x+','+midY+' '+a+','+midY+' '+a+','+(b-4):'M'+x+','+y+' C'+midX+','+y+' '+midX+','+b+' '+(a-5)+','+b;
      const path=make('path',{d,class:'wire'});
      make('path',{d:vertical?'M'+a+','+b+'l-4,-7h8Z':'M'+a+','+b+'l-7,-4v8Z',class:'tip'});
      const dot=make('circle',{r:3.8,class:'packet',opacity:0});
      wires.push({stage,row,path,dot,len:path.getTotalLength()});
    }
    render();
  }
  // Paired policy replays share one timeline. No live calls or simulated agent answers.
  function render(){
    const elapsed=time/1240,stage=Math.min(4,Math.floor(elapsed));
    groups.forEach((nodes,i)=>nodes.forEach(id=>$(id).classList.toggle('active',stage===i&&elapsed<5.45&&playing)));
    for(const {dot,path,len,stage:s,row} of wires){
      const t=(elapsed-s-.22-.1*row)/.68;
      if(!playing||t<0||t>1){dot.setAttribute('opacity',0);continue}
      const pt=path.getPointAtLength(len*t);
      dot.setAttribute('cx',pt.x);dot.setAttribute('cy',pt.y);dot.setAttribute('opacity',1);
    }
    for(const r of rasters){
      const {ctx,n,base,over,stage:s}=r;
      const v=elapsed-s;
      const pos=playing&&v>=0&&v<.8?Math.round(n*v/.8):n;
      if(r.previous===pos)continue;
      r.previous=pos;ctx.drawImage(base,0,0);
      if(pos!==n){
        if(pos>0)ctx.drawImage(over,0,0,n,pos,0,0,n,pos);
        ctx.fillStyle='rgba(239,255,251,0.88)';ctx.fillRect(0,pos,n,2);
      }else ctx.drawImage(over,0,0);
    }
  }
  function update(now){
    frame=0;
    if(!visible||!playing||document.hidden)return;
    if(last!==null)time+=Math.min(100,now-last);
    last=now;
    if(time>=duration){mode=mode==='letter'?'number':'letter';time=0;capture()}
    if(time<7100)render();
    frame=requestAnimationFrame(update);
  }
  function sync(){
    cancelAnimationFrame(frame);frame=0;last=null;
    const txt=playing?'Pause':'Play';
    play.title=txt+' animation';play.setAttribute('aria-label',play.title);
    one('span',play).textContent=txt;
    one('path',play).setAttribute('d',playing?'M4 3h4v14H4zm8 0h4v14h-4z':'M4 2L18 10 4 18Z');
    render();
    if(visible&&playing&&!document.hidden)frame=requestAnimationFrame(update);
  }
  chooser.replaceChildren();
  Object.keys(orbitRecord).sort((a,b)=>orbitRecord[a].name.localeCompare(orbitRecord[b].name)).forEach(k=>{
    const s=orbitRecord[k],grp=document.createElement('optgroup');
    grp.label=s.name;
    for(const j of [0,1])grp.append(new Option(s.name+' · '+date(s.scenes[2*j].day,true),k+'-'+j));
    chooser.append(grp);
  });
  chooser.value='ES-0';load();sync();
  play.onclick=()=>{playing=!playing;sync()};
  chooser.onchange=()=>{load();sync()};
  watch(tabs,value=>{mode=value;time=0;capture();sync()});
  document.addEventListener('visibilitychange',sync);
  reduce.addEventListener('change',()=>{playing=!reduce.matches;sync()});
  new ResizeObserver(drawPaths).observe(graph);
  document.fonts.ready.then(drawPaths);
  new IntersectionObserver(([event])=>{visible=event.isIntersecting;sync()},{threshold:0}).observe(graph);
})();

