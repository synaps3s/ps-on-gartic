// A tiny stand-in for Gartic Phone's drawing screen, close enough for the
// extension to work on it: it registers its "pen down" handler on the
// canvas and re-registers it after every change (like Gartic's React effect),
// ignores fake mouse events, keeps the lines in window.__g.data (screen
// coordinates; d[0] tool, d[1] size, then the points; .color and .op) and
// sends the same websocket messages as the real game.
//
// window.__sync = true re-renders straight away instead of in a microtask.
// Tests can slow it down by replacing queueMicrotask.
// window.__newTurn() starts the next drawing on the same screen.
(function(){
  const SIZES=[4,12,20,28,36,44,52,60,68];
  const st={size:12,tool:'pen',color:'#cc0044',op:10,data:[],redo:[]};
  window.__g=st;
  // pretend to talk to Gartic's server the way the real game does (paper units)
  const ws=Object.create(WebSocket.prototype); Object.defineProperty(ws,'readyState',{value:1});
  let idc=0;
  function emit(dd,v){ if(v!=null) ws.send('42[2,7,'+JSON.stringify({t:0,d:dd,v})+']'); }
  function enc(d){ const c=document.querySelector('.drawingContainer canvas').getBoundingClientRect(), u=c.height/848;
    const P=d.slice(2).map(([x,y])=>[Math.round((x-c.left)/u),Math.round((y-c.top)/u)]);
    if(d[0]==='pen'||d[0]==='ers'){ const v=[d[0]==='pen'?1:2,d.id,d[0]==='pen'?[d.color,d[1],d.op]:d[1]*2,P[0][0],P[0][1]]; for(let i=1;i<P.length;i++) v.push(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]); return v; }
    if(d[0]==='rec'||d[0]==='ell'){ const e=P[P.length-1]; return [d[0]==='rec'?6:7,d.id,[d.color,d[1],d.op],P[0][0],P[0][1],e[0],e[1]]; }
    return null; }
  let cleanup=null;
  function effect(){
    if(cleanup) cleanup();
    const b=document.querySelector('.drawingContainer');
    let d=[]; const size=st.size, tool=st.tool, color=st.color, op=st.op;
    function E(t){ if(d.length||("isTrusted" in t&&!t.isTrusted))return; if(tool==='dropper')return; /* picks a colour, draws nothing */ d=[tool,size,[t.clientX,t.clientY]]; d.color=color; d.op=op; st.cur=d;
      document.addEventListener('mousemove',F,false); document.addEventListener('mouseup',C,false); }
    function F(e){ if(!d.length||("isTrusted" in e&&!e.isTrusted))return; d.push([e.clientX,e.clientY]); }
    function C(){ if(!d.length)return; document.removeEventListener('mousemove',F,false); document.removeEventListener('mouseup',C,false);
      const t=d; d=[]; st.cur=null; t.id=++idc; emit(3,enc(t)); setState(()=>{st.data.push(t); st.redo=[];}); }
    b.addEventListener('mousedown',E,false);
    cleanup=()=>b.removeEventListener('mousedown',E,false);
  }
  function setState(fn){ fn(); if (window.__sync) { render(); effect(); } else queueMicrotask(()=>{ render(); effect(); }); }
  function render(){
    document.querySelectorAll('.thickness').forEach((el,i)=>el.classList.toggle('sel',SIZES[i]===st.size));
    document.querySelectorAll('.tools .tool.pick').forEach(el=>el.classList.toggle('sel',el.dataset.t===st.tool));
    const ci=document.querySelector('.colors input[type=color]'); if(ci) ci.value=st.color;
    const oi=document.querySelector('.bxopacity input'); if(oi) oi.value=st.op;
    document.querySelectorAll('.colors .color').forEach(el=>el.classList.toggle('sel',el.dataset.c.toLowerCase()===st.color.toLowerCase()));
  }
  document.addEventListener('DOMContentLoaded',()=>{
    document.querySelectorAll('.thickness').forEach((el,i)=>el.addEventListener('click',()=>setState(()=>{st.size=SIZES[i];})));
    // like the real one, React keeps the size buttons' props on the element; the size setter takes any number
    document.querySelectorAll('.thickness').forEach(el=>{ el.__reactFiber$mock={memoizedProps:{className:'thickness'},return:{memoizedProps:{onChangeThickness:n=>setState(()=>{st.size=n;})},return:null}}; });
    document.querySelectorAll('.tools .tool.pick').forEach(el=>el.addEventListener('click',()=>setState(()=>{st.tool=el.dataset.t;})));
    document.querySelector('.tool.undo').addEventListener('click',()=>setState(()=>{const x=st.data.pop(); if(x){st.redo.push(x); emit(2,x.id);}}));
    let lastRedo=0; document.querySelector('.tool.redo').addEventListener('click',()=>{ const n=Date.now(); if(n-lastRedo<150) return; lastRedo=n; setState(()=>{const x=st.redo.pop(); if(x){st.data.push(x); emit(1,enc(x));}}); });
    // put a finished piece on the paper as if it had just been drawn (paper units), for demos
    window.__addPiece=(tool,size,color,op,pts)=>{ const c=document.querySelector('.drawingContainer canvas').getBoundingClientRect(), u=c.height/848;
      const t=[tool,size,...pts.map(([x,y])=>[c.left+x*u,c.top+y*u])]; t.color=color; t.op=op; t.id=++idc; emit(3,enc(t)); setState(()=>{st.data.push(t); st.redo=[];}); };
    window.__newTurn=()=>{ st.data=[]; st.redo=[]; document.querySelector('.step p').textContent='2/4'; render(); effect(); };
    document.addEventListener('keydown',e=>{ if(!e||!e.keyCode)return; if(e.keyCode>=49&&e.keyCode<=57) setState(()=>{st.size=SIZES[e.keyCode-49];}); if(e.keyCode===90) document.querySelector('.tool.undo').click(); if(e.keyCode===88) document.querySelector('.tool.redo').click(); });
    document.querySelectorAll('.colors .color').forEach(el=>el.addEventListener('click',()=>setState(()=>{st.color=el.dataset.c;})));
    document.querySelector('.colors input[type=color]').addEventListener('input',e=>setState(()=>{st.color=e.target.value;}));
    document.querySelector('.bxopacity input').addEventListener('input',e=>setState(()=>{st.op=parseInt(e.target.value);}));
    document.addEventListener('keydown',e=>{ const T={66:'pen',69:'ers',85:'rec'}; if(T[e.keyCode]) setState(()=>{st.tool=T[e.keyCode];}); }); document.addEventListener('keydown',e=>{ if(e.keyCode===188) setState(()=>{st.op=Math.max(1,st.op-1);}); if(e.keyCode===190) setState(()=>{st.op=Math.min(10,st.op+1);}); });
    render(); effect();
  });
})();
