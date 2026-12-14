/* motion-cards engine: snappy UI-card showcase cut on a beat.
   Many short shots, hard cuts, flat colour backdrops, cards that land with a spring,
   numbers that count, charts that draw. Every style is a pure function of t inside seek(t):
   no CSS transitions, no timers, so the renderer can take motion-blur subframes.
   Spring maths adapted from motion-broll (MIT, Bart). */
(function(){
const K = window.K = {};
const clamp = K.clamp = (x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const lerp = K.lerp = (a,b,u)=>a+(b-a)*u;
const eo = K.eo = x=>{x=clamp(x);return 1-Math.pow(1-x,3)};
const eo5 = K.eo5 = x=>{x=clamp(x);return 1-Math.pow(1-x,5)};
const eio = K.eio = x=>{x=clamp(x);return x*x*x*(x*(6*x-15)+10)};
// closed-form spring step response 0 -> 1
const S = K.S = (tau,w,z)=>{
  if(tau<=0) return 0; if(!isFinite(w)) return 1;
  if(z<1){const wd=w*Math.sqrt(1-z*z);return 1-Math.exp(-z*w*tau)*(Math.cos(wd*tau)+z*w/wd*Math.sin(wd*tau));}
  return 1-Math.exp(-w*tau)*(1+w*tau);
};
// spring presets [omega, zeta]
K.SNAP=[26,0.72]; K.LAND=[20,0.66]; K.POP=[24,0.5]; K.SOFT=[12,0.9]; K.CAM=[9,1]; K.INSTANT=[Infinity,1];
K.track = (v0,keys,def=K.LAND)=>{
  let prev=v0; const ks=[];
  for(const k of keys){const d=k[1]-prev; prev=k[1]; const sp=k[2]||def; if(d!==0) ks.push([k[0],d,sp[0],sp[1]]);}
  return t=>{let v=v0; for(const k of ks) v+=k[1]*S(t-k[0],k[2],k[3]); return v;};
};
K.step = (v0,keys)=>t=>{let v=v0; for(const k of keys) if(t>=k[0]) v=k[1]; return v;};
K.beats = (bpm,n,t0=0)=>Array.from({length:n},(_,i)=>+(t0+i*60/bpm).toFixed(4));
K.setText = (el,s)=>{ if(el._t!==s){ el.textContent=s; el._t=s; } };

/* ---- chart helpers (return SVG path data) ---- */
// smooth line through points [[x,y],...] (Catmull-Rom -> cubic Bezier)
K.line = (P,tension=1)=>{
  if(P.length<2) return '';
  let d=`M${P[0][0]},${P[0][1]}`;
  for(let i=0;i<P.length-1;i++){
    const p0=P[i-1]||P[i], p1=P[i], p2=P[i+1], p3=P[i+2]||p2, k=tension/6;
    d+=` C${(p1[0]+(p2[0]-p0[0])*k).toFixed(1)},${(p1[1]+(p2[1]-p0[1])*k).toFixed(1)} ${(p2[0]-(p3[0]-p1[0])*k).toFixed(1)},${(p2[1]-(p3[1]-p1[1])*k).toFixed(1)} ${p2[0]},${p2[1]}`;
  }
  return d;
};
K.area = (P,base)=>K.line(P)+` L${P[P.length-1][0]},${base} L${P[0][0]},${base} Z`;
// map values to points across a w×h box (y up)
K.pts = (vals,w,h,lo=Math.min(...vals),hi=Math.max(...vals),pad=0.08)=>vals.map((v,i)=>[+(i*w/(vals.length-1)).toFixed(1), +(h-(pad+(1-2*pad)*(v-lo)/((hi-lo)||1))*h).toFixed(1)]);
// deterministic pseudo-random wave, handy for "lively" illustrative charts
K.wave = (n,seed=1,amp=1)=>Array.from({length:n},(_,i)=>amp*(0.5+0.28*Math.sin(i*0.9+seed)+0.16*Math.sin(i*2.3+seed*3)+0.06*Math.sin(i*5.1+seed*7)));

/* ---- element effects, driven by data attributes ----
  data-in="0.12"       enter time (shot-local seconds)
  data-fx="rise"       rise | drop | left | right | pop | zoom | flip | fade | wipe | none
  data-out="0.7"       optional exit time (quick blur-fade)
  data-count="0>54.3"  count from>to, data-at / data-dur (default in / 0.7), data-dec, data-pre, data-suf, data-comma (decimal comma), data-sep (thousands)
  data-draw            on an SVG path: stroke draws on from data-at over data-dur
  data-grow="y|x"      bar grows from 0 on a spring at data-at (default data-in)
  data-drift="x,y"     px travelled over the whole shot (slow parallax)
  data-type="text"     typewriter from data-at over data-dur */
const FX = {
  rise:  a=>`translate3d(0,${(1-a)*46}px,0) scale(${0.96+0.04*a})`,
  drop:  a=>`translate3d(0,${(a-1)*46}px,0) scale(${0.96+0.04*a})`,
  left:  a=>`translate3d(${(1-a)*-70}px,0,0)`,
  right: a=>`translate3d(${(1-a)*70}px,0,0)`,
  pop:   a=>`scale(${0.55+0.45*a})`,
  zoom:  a=>`scale(${1.25-0.25*a})`,
  flip:  a=>`perspective(1400px) rotateX(${(1-a)*62}deg)`,
  fade:  a=>'', none:a=>'', wipe:a=>'',
};
const num = (v,dec,comma,sep)=>{
  let s=Math.abs(v).toFixed(dec); let [i,f]=s.split('.');
  if(sep) i=i.replace(/\B(?=(\d{3})+(?!\d))/g,sep);
  return (v<0?'-':'')+i+(f!==undefined?(comma?',':'.')+f:'');
};
function prepEl(el){
  const d=el.dataset, o={el};
  const f=x=>x===undefined?null:parseFloat(x);
  o.tin=f(d.in); o.tout=f(d.out); o.fx=d.fx||'rise';
  o.sp = o.fx==='pop'?K.POP:o.fx==='zoom'?K.SNAP:K.LAND;
  if(d.drift) o.drift=d.drift.split(',').map(Number);
  if(d.count){ const [a,b]=d.count.split('>').map(Number); o.count={a,b,at:f(d.at)??o.tin??0,dur:f(d.dur)??0.7,dec:+(d.dec||0),pre:d.pre||'',suf:d.suf||'',comma:'comma' in d,sep:d.sep||''}; }
  if('draw' in d){ const L=el.getTotalLength?el.getTotalLength():1000; o.draw={L,at:f(d.at)??o.tin??0,dur:f(d.dur)??0.8}; el.style.strokeDasharray=L; }
  if(d.grow){ o.grow={ax:d.grow,at:f(d.at)??o.tin??0}; el.style.transformOrigin=d.grow==='x'?'0 50%':'50% 100%'; }
  if(d.type){ o.type={s:el.textContent,at:f(d.at)??o.tin??0,dur:f(d.dur)??0.8}; }
  return o;
}
function runEl(o,lt,shotDur){
  const el=o.el; let tf='', op=1, bl=0;
  if(o.tin!=null && !('count' in o && o.fx==='none')){
    const a = o.fx==='fade'||o.fx==='wipe' ? eo((lt-o.tin)/0.22) : S(lt-o.tin,o.sp[0],o.sp[1]);
    const ap = clamp((lt-o.tin)/0.12);
    op = o.fx==='fade'||o.fx==='wipe'?a:ap; bl=(1-clamp(a))*10;
    tf = FX[o.fx](a);
    if(o.fx==='wipe') el.style.clipPath=`inset(0 ${(100*(1-a)).toFixed(2)}% 0 0)`;
  }
  if(o.tout!=null){ const b=eo((lt-o.tout)/0.14); op*=1-b; bl+=b*10; }
  if(o.drift){ const u=clamp(lt/shotDur); tf+=` translate3d(${o.drift[0]*u}px,${o.drift[1]*u}px,0)`; }
  if(o.grow){ const g=Math.max(0,S(lt-o.grow.at,K.LAND[0],0.78)); tf+= o.grow.ax==='x'?` scaleX(${g.toFixed(4)})`:` scaleY(${g.toFixed(4)})`; }
  if(op<0.002){ el.style.visibility='hidden'; return; }
  el.style.visibility=''; el.style.opacity=op.toFixed(4);
  el.style.filter=bl>0.05?`blur(${bl.toFixed(2)}px)`:'';
  if(tf||el._tf) { el.style.transform=tf; el._tf=!!tf; }
  if(o.count){ const c=o.count, u=eo5((lt-c.at)/c.dur); K.setText(el, c.pre+num(lerp(c.a,c.b,u),c.dec,c.comma,c.sep)+c.suf); }
  if(o.draw){ const u=eio((lt-o.draw.at)/o.draw.dur); el.style.strokeDashoffset=(o.draw.L*(1-u)).toFixed(2); }
  if(o.type){ const n=Math.round(o.type.s.length*clamp((lt-o.type.at)/o.type.dur)); K.setText(el,o.type.s.slice(0,n)); }
}

// cursor path in screen px, eased with a slight arc
K.path = CK=>t=>{
  if(t<=CK[0][0]) return {x:CK[0][1],y:CK[0][2]};
  const L=CK[CK.length-1]; if(t>=L[0]) return {x:L[1],y:L[2]};
  let i=0; while(t>=CK[i+1][0]) i++;
  const [t0,x0,y0]=CK[i],[t1,x1,y1]=CK[i+1];
  const u=eio((t-t0)/(t1-t0)), dx=x1-x0, dy=y1-y0, arc=Math.sin(Math.PI*u)*0.06;
  return {x:x0+dx*u-dy*arc, y:y0+dy*u+dx*arc};
};

/* film runner
 cfg = { W,H,T, theme:'pop'|'mono'|'glow', bg:null for transparent,
   shots:[{el:'s1', t:0, bg:'lav'|'#hex', cam:{from:1.06,to:1,tx:0,ty:0,tilt:[rx,ry],spin:deg}, update(lt,t,el)}],
   cursor:{keys:[[t,x,y]], clicks:[t], size, show:[[t0,t1]]}, update(t) }
 A shot runs from its t to the next shot's t (hard cut).                        */
K.film = cfg=>{
  const $=id=>document.getElementById(id);
  const {W,H}=cfg, stage=$('stage'), cur=$('cursor');
  stage.style.width=W+'px'; stage.style.height=H+'px'; $('wrap').style.width=W+'px'; $('wrap').style.height=H+'px';
  document.documentElement.dataset.theme=cfg.theme||'pop';
  if(cfg.bg===null) document.documentElement.classList.add('alpha');
  const shots=cfg.shots.map((s,i)=>{
    const node=$(s.el); const t1=i+1<cfg.shots.length?cfg.shots[i+1].t:cfg.T;
    const els=[...node.querySelectorAll('[data-in],[data-count],[data-draw],[data-grow],[data-drift],[data-type]')].map(prepEl);
    const c=Object.assign({from:1.05,to:1,tilt:[0,0],spin:0,tx:0,ty:0,punch:0.035},s.cam||{});
    const bg=s.bg==null?null:(s.bg[0]==='#'?s.bg:`var(--${s.bg})`);
    return {...s,node,t1,dur:t1-s.t,els,c,bg};
  });
  const cpath=cfg.cursor?K.path(cfg.cursor.keys):null;
  const cpress=cfg.cursor?K.track(0,(cfg.cursor.clicks||[]).flatMap(c=>[[c-0.07,1,[45,1]],[c+0.04,0,[22,0.72]]])):null;
  if(cfg.cursor) cur.style.width=(cfg.cursor.size||42)+'px'; else cur.style.display='none';
  const seek=t=>{
    let bg=null;
    for(const s of shots){
      const on = t>=s.t && (t<s.t1 || (s===shots[shots.length-1]));
      if(!on){ if(s.node.style.display!=='none') s.node.style.display='none'; continue; }
      s.node.style.display=''; bg=s.bg;
      const lt=t-s.t, u=clamp(lt/s.dur), c=s.c;
      // camera: slow push across the shot + a small punch-in on the cut + tilt settling to flat
      const push=lerp(c.from,c.to,eio(u)*0.4+u*0.6);
      const punch=1+c.punch*(1-S(lt,K.SNAP[0],1));
      const tl=1-S(lt,K.SOFT[0],0.85);
      const rx=c.tilt[0]*tl, ry=c.tilt[1]*tl, rz=c.spin*tl;
      s.node.style.transform=`translate3d(${c.tx*u}px,${c.ty*u}px,0) perspective(2200px) rotateX(${rx.toFixed(3)}deg) rotateY(${ry.toFixed(3)}deg) rotateZ(${rz.toFixed(3)}deg) scale(${(push*punch).toFixed(5)})`;
      for(const o of s.els) runEl(o,lt,s.dur);
      if(s.update) s.update(lt,t,s.node);
    }
    stage.style.background = cfg.bg===null?'transparent':(bg||'var(--bg)');
    if(cfg.update) cfg.update(t);
    if(cpath){
      const vis=!cfg.cursor.show||cfg.cursor.show.some(([a,b])=>t>=a&&t<b);
      cur.style.display=vis?'':'none';
      const p=cpath(t); cur.style.transform=`translate(${(p.x-3).toFixed(2)}px,${(p.y-3).toFixed(2)}px) scale(${(1-0.14*cpress(t)).toFixed(4)})`;
    }
  };
  window.seek=seek; window.DURATION=cfg.T;
  const RENDER=location.search.includes('render');
  document.body.classList.add(RENDER?'render':'preview');
  seek(0);
  if(!RENDER){
    const fit=()=>{const k=Math.min(innerWidth/W,(innerHeight-30)/H);$('wrap').style.transform=`translate(-50%,-50%) scale(${k})`;};
    fit(); addEventListener('resize',fit);
    const t0=performance.now();
    const loop=()=>{seek(((performance.now()-t0)/1000)%(cfg.T+0.6));requestAnimationFrame(loop);};
    requestAnimationFrame(loop);
  }
  return seek;
};
})();
