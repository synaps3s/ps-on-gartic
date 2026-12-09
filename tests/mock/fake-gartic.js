// Minimal Gartic drawing screen: re-registers its mousedown handler after every change (like
// Gartic's React effect), ignores untrusted events, keeps lines in window.__g.data (screen coords;
// d[0] tool, d[1] size, then points; .color, .op) and sends Gartic's websocket messages.
// window.__sync = true renders synchronously (tests slow it down by replacing queueMicrotask);
// window.__newTurn() starts the next drawing on the same screen.
(function(){
  const SIZES=[4,12,20,28,36,44,52,60,68];
  const st={size:12,tool:'pen',color:'#cc0044',op:10,data:[],redo:[]};
  window.__g=st;
  // fake socket, Gartic's message format (paper units)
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
    // touches too, as Gartic: a touch's point is its first finger's
    const xy=(e)=>e.touches?[e.touches[0].clientX,e.touches[0].clientY]:[e.clientX,e.clientY];
    function E(t){ if(d.length||("isTrusted" in t&&!t.isTrusted))return; if(t.type==='touchstart'&&t.cancelable)t.preventDefault(); if(tool==='dropper')return; d=[tool,size,xy(t)]; d.color=color; d.op=op; st.cur=d;
      document.addEventListener('mousemove',F,false); document.addEventListener('touchmove',F,{passive:false}); document.addEventListener('mouseup',C,false);
      document.addEventListener('touchend',C,false); document.addEventListener('touchcancel',C,false); }
    function F(e){ if(!d.length||("isTrusted" in e&&!e.isTrusted))return; d.push(xy(e)); }
    function C(){ if(!d.length)return; document.removeEventListener('mousemove',F,false); document.removeEventListener('touchmove',F,{passive:false}); document.removeEventListener('mouseup',C,false);
      document.removeEventListener('touchend',C,false); document.removeEventListener('touchcancel',C,false);
      const t=d; d=[]; st.cur=null; t.id=++idc; emit(3,enc(t)); setState(()=>{st.data.push(t); st.redo=[];}); }
    // its ring under the pen, as Gartic's: a canvas over the paper, moved by every pointer move on the
    // page and wiped when the pointer goes out of something; as big as the size in use
    function I(e){ st.hover=[e.clientX,e.clientY,size]; }
    function O(){ st.hover=null; }
    // where the mouse is on the paper: its zoom goes round that point
    function Z(e){ st.anchor=[e.clientX,e.clientY]; }
    b.addEventListener('mousedown',E,false);
    b.addEventListener('touchstart',E,{passive:false});
    b.addEventListener('mousemove',Z,true);
    document.addEventListener('pointermove',I,false);
    document.addEventListener('pointerout',O,false);
    cleanup=()=>{ b.removeEventListener('mousedown',E,false); b.removeEventListener('touchstart',E,{passive:false}); b.removeEventListener('mousemove',Z,true);
      document.removeEventListener('pointermove',I,false); document.removeEventListener('pointerout',O,false); };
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
    // fake React fiber, as on Gartic's size buttons; onChangeThickness takes any size
    document.querySelectorAll('.thickness').forEach(el=>{ el.__reactFiber$mock={memoizedProps:{className:'thickness'},return:{memoizedProps:{onChangeThickness:n=>setState(()=>{st.size=n;})},return:null}}; });
    document.querySelectorAll('.tools .tool.pick').forEach(el=>el.addEventListener('click',()=>setState(()=>{st.tool=el.dataset.t;})));
    document.querySelector('.tool.undo').addEventListener('click',()=>setState(()=>{const x=st.data.pop(); if(x){st.redo.push(x); emit(2,x.id);}}));
    let lastRedo=0; document.querySelector('.tool.redo').addEventListener('click',()=>{ const n=Date.now(); if(n-lastRedo<150) return; lastRedo=n; setState(()=>{const x=st.redo.pop(); if(x){st.data.push(x); emit(1,enc(x));}}); });
    // a finished piece in paper units, for demos
    window.__addPiece=(tool,size,color,op,pts)=>{ const c=document.querySelector('.drawingContainer canvas').getBoundingClientRect(), u=c.height/848;
      const t=[tool,size,...pts.map(([x,y])=>[c.left+x*u,c.top+y*u])]; t.color=color; t.op=op; t.id=++idc; emit(3,enc(t)); setState(()=>{st.data.push(t); st.redo=[];}); };
    // fresh: Gartic's drawing screen mounted again, so its size, tool and opacity back to its own
    window.__newTurn=(fresh)=>{ st.data=[]; st.redo=[]; if(fresh){ st.size=12; st.tool='pen'; st.op=10; } document.querySelector('.step p').textContent='2/4'; render(); effect(); };
    document.addEventListener('keydown',e=>{ if(!e||!e.keyCode)return; if(e.keyCode>=49&&e.keyCode<=57) setState(()=>{st.size=SIZES[e.keyCode-49];}); if(e.keyCode===90) document.querySelector('.tool.undo').click(); if(e.keyCode===88) document.querySelector('.tool.redo').click(); });
    document.querySelectorAll('.colors .color').forEach(el=>el.addEventListener('click',()=>setState(()=>{st.color=el.dataset.c;})));
    document.querySelector('.colors input[type=color]').addEventListener('input',e=>setState(()=>{st.color=e.target.value;}));
    document.querySelector('.bxopacity input').addEventListener('input',e=>setState(()=>{st.op=parseInt(e.target.value);}));
    document.addEventListener('keydown',e=>{ const T={66:'pen',69:'ers',85:'rec'}; if(T[e.keyCode]) setState(()=>{st.tool=T[e.keyCode];}); }); document.addEventListener('keydown',e=>{ if(e.keyCode===188) setState(()=>{st.op=Math.max(1,st.op-1);}); if(e.keyCode===190) setState(()=>{st.op=Math.min(10,st.op+1);}); });
    render(); effect();
  });
})();
