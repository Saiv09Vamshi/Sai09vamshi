(() => {
  const canvas=document.querySelector('#surface');
  const context=canvas.getContext('2d');
  if(!context) return;
  const toggle=document.querySelector('#wave-toggle');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let w,h,ratio,rows,cols;
  let running=!reduce.matches,visible=true,frame,t=0,last=0;
  let hoverX=.65,hoverY=.45,impact=0,target=0;
  const {sin,cos,exp,PI}=Math;
  const bell=x=>exp(-x*x);
  const clamp=x=>Math.max(0,Math.min(1,x));
  const smooth=x=>clamp(x)**2*(3-2*clamp(x));
  const TAU=2*PI;
  let seed=81327;
  function random(){
    seed=(seed*16807)%2147483647;
    return (seed-1)/2147483646;
  }
  const dust=Array.from({length:1120},()=>({
    x:random(),z:random(),a:random(),r:random(),s:random(),p:TAU*random()
  }));
  const heights=new Float64Array(460);
  const xs=new Float64Array(460);
  function draw(){
    const ctx=context;
    const factor=Math.min(1.18,Math.max(.78,w/845));
    const mobile=window.innerWidth<=760;
    const lift=.018*sin(.64*t);
    const breath=sin(.43*t);
    const wing=cos(.51*t);
    const reach=mobile ? .025 : .117;
    const edge=mobile ? .22 : .36;
    function surface(x,z,big,left,right){
      const lens=smooth((x-.035)/.39);
      const wave=
         .404*(z-.466)
         +.052*sin(x*9.55+z*4.28+.58 + .33*breath)
         -big*bell((x-.672+.32*(z-.28)-.027*wing)/.172)
         -left*bell((x-.32-.38*(z-.50)-.025*breath)/.138)
         -right*bell((x-1.02+.27*(z-.71)+.033*breath)/.204)
         +.134*bell((x-.687+.29*(z-.74))/.194)*bell((z-.71)/.41)
         +.032*sin(12*x-6*z+t*.48)*(.8+z*.24)
         +.022*cos(17*x+z*5+.37*t);
      const rise=impact>.005 ? .047*impact*bell((x-hoverX)*7)*bell((z-hoverY)*2.6) : 0;
      return .556+(.18+.82*lens)*wave+.018*sin(9*x+t*.25)-rise;
    }
    const coord=(x,z)=>surface(x,z,(.382+lift)*bell((z-.246)/.277),(.189-lift)*bell((z-.531)/.307),(.26-lift)*bell((z-.784)/.367));
    ctx.clearRect(0,0,w,h);
    const gradient=ctx.createLinearGradient(w*reach,0,w*edge,0);
    gradient.addColorStop(0,'rgba(255,255,255,0)');
    gradient.addColorStop(.44,'rgba(255,255,255,.32)');
    gradient.addColorStop(1,'white');
    const lineColor=ctx.createLinearGradient(0,h*.2,w,h*.74);
    lineColor.addColorStop(0,'#68baff');
    lineColor.addColorStop(.48,'#165ff5');
    lineColor.addColorStop(.78,'#133eff');
    lineColor.addColorStop(1,'#4985ff');
    ctx.lineCap='round';
    ctx.strokeStyle=lineColor;
    ctx.lineWidth=.56*factor;
    // A family of gently displaced curves forms the surface. The samples
    // travel along each curve without changing their spacing in depth.
    for(let j=0;j<=rows;j++){
      const z=j/rows;
      const big=(.382+lift)*bell((z-.246)/.277);
      const left=(.189-lift)*bell((z-.531)/.307);
      const right=(.26-lift)*bell((z-.784)/.367);
      const drift=(t*(.65+.135*sin(z*6.28))+z*7.4+sin(z*4-.26*t)*2.1)%1;
      const alpha=smooth((1-z)/.18)*(.29+.71*smooth(z/.18));
      const radius=(.95+.63*z+.22*sin(z*14.8-.38*t))*factor;
      ctx.beginPath();
      for(let i=0;i<=cols+6;i++) {
        const u=(i+drift-1)/cols;
        const x=u+.036*sin(7.42*u+z*5.71+.43*t);
        const y=surface(x,z,big,left,right);
        xs[i]=x*w; heights[i]=y*h;
        if(i===0)ctx.moveTo(xs[i],heights[i]);
        else ctx.lineTo(xs[i],heights[i]);
      }
      ctx.globalAlpha=(j%6===0 ? .29 : .126)*alpha;
      ctx.stroke();
      ctx.fillStyle=j%12===0 ? '#0c34ef' : z<.11 ? '#539bff' : z>.79 ? '#447ffa' : z<.38 ? '#1956fb' : '#1746fa';
      ctx.globalAlpha=alpha*(.85+.13*sin(z*23));
      ctx.beginPath();
      for(let i=0;i<=cols+6;i++) {
        const r=radius*(.92+.2*cos(i*.23+z*8));
        ctx.moveTo(xs[i]+r,heights[i]);
        ctx.arc(xs[i],heights[i],r,0,TAU);
      }
      ctx.fill();
    }
    // A thin scattering of points breaks up the far and near edges.
    for(let d of dust){
      const x=d.x+.014*sin(d.p+t*.36);
      const y=coord(x,d.z)+(d.a-.48)*(.29+.37*d.s)+.016*sin(d.p+t*.7);
      if(y<.035||y>.952)continue;
      ctx.globalAlpha=(.16+.42*d.a)*smooth((.95-y)*8)*smooth((y-.035)*8);
      ctx.fillStyle=d.s>.8?'#1754ff':'#5487ff';
      ctx.beginPath();ctx.arc(x*w,y*h,(.44+1.35*d.r)*factor,0,TAU);ctx.fill();
    }
    ctx.globalAlpha=1;
    ctx.globalCompositeOperation='destination-in';
    ctx.fillStyle=gradient;
    ctx.fillRect(0,0,w,h);
    ctx.globalCompositeOperation='source-over';
  }
  function size(){
    const box=canvas.getBoundingClientRect();
    w=box.width;h=box.height;
    if(!w || !h) return;
    ratio=Math.min(2,Math.max(1.4,devicePixelRatio));
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    context.setTransform(ratio,0,0,ratio,0,0);
    rows=Math.max(60,Math.min(103,Math.round(h/5.75)));
    cols=Math.min(445,Math.max(105,Math.round(w/5.45)));
    draw();
  }
  function loop(now){
    if(!running || !visible || document.hidden)return;
    if(now-last>=1000/26) {
      t+=last?Math.min(.085,(now-last)/1000):0;
      last=now;
      impact+=(target-impact)*.115;
      draw();
    }
    frame=requestAnimationFrame(loop);
  }
  function refresh(){
    cancelAnimationFrame(frame);
    last=0;
    const verb=running?'Pause':'Play';
    toggle.setAttribute('aria-label',verb+' wave animation');
    toggle.title=verb+' wave animation';
    toggle.querySelector('use').setAttribute('href',running?'#pause':'#play');
    if(running && visible && !document.hidden) frame=requestAnimationFrame(loop);
  }
  toggle.hidden=false;
  toggle.addEventListener('click',()=>{running=!running;refresh()});
  reduce.addEventListener('change',e=>{running=!e.matches;refresh()});
  document.addEventListener('visibilitychange',refresh);
  const hero=document.querySelector('.intro');
  hero.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse'||!running)return;
    const rect=canvas.getBoundingClientRect();
    hoverX=(e.clientX-rect.left)/w;
    hoverY=(e.clientY-rect.top)/h;
    target=smooth((hoverX-.21)/.22);
  },{passive:true});
  hero.addEventListener('pointerleave',()=>target=0);
  new ResizeObserver(size).observe(canvas);
  new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;refresh()}).observe(canvas);
  size();refresh();
})();
