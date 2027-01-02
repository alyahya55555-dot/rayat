(function(){'use strict';
var D=document,W=window,$=function(s,r){return (r||D).querySelector(s)},$$=function(s,r){return Array.prototype.slice.call((r||D).querySelectorAll(s))};
var AR='٠١٢٣٤٥٦٧٨٩',ar=function(s){return String(s).replace(/[0-9]/g,function(d){return AR[+d]})},cl=function(v,a,b){return v<a?a:v>b?b:v},sm=function(a,b,v){v=cl((v-a)/(b-a),0,1);return v*v*(3-2*v)};
var still=!!(W.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches),H=D.documentElement,ROOT=H.getAttribute('data-root')||'';
H.classList.add('js');
function vh(){return W.innerHeight||H.clientHeight}
function top(e){return e.getBoundingClientRect().top+(W.pageYOffset||H.scrollTop)}

/* عمل واحد في كل إطار، ولا يعمل إلا ما يظهر */
var jobs=[],tick=0;function run(){tick=0;jobs.forEach(function(j){j()})}function ask(){if(!tick)tick=requestAnimationFrame(run)}
W.addEventListener('scroll',ask,{passive:true});W.addEventListener('resize',ask);

/* ── البوابة: يتسع القوس مع التمرير حتى يُعبر منه ── */
(function(){var g=$('.gate');if(!g)return;var bg=$('.g-bg',g),fg=$('.g-fg',g),tx=$('.g-tx',g),sk=$('.g-sky',g),lt=$('.letter',g),last=-1;
  function paint(){var r=g.getBoundingClientRect(),h=$('.stage',g).clientHeight,p=cl(-r.top/(h*.86),0,1);if(r.bottom<-50&&last===1)return;if(Math.abs(p-last)<.0004)return;last=p;
    var s=1/(1-p*.735),b=1/(1-p*.27),y=-.235*h*sm(0,1,p);fg.style.transform='scale('+s.toFixed(4)+')';fg.style.opacity=(1-sm(.80,1,p)).toFixed(3);fg.style.visibility=p>=1?'hidden':'';
    bg.style.transform='translateY('+y.toFixed(1)+'px) scale('+b.toFixed(4)+')';sk.style.opacity=sm(.35,1,p).toFixed(3);
    tx.style.opacity=(1-sm(.02,.30,p)).toFixed(3);tx.style.transform='scale('+(1+p*.9).toFixed(4)+')';tx.style.visibility=p>.34?'hidden':''}
  jobs.push(paint);paint();
  function enter(){var t=top(lt)+parseFloat(getComputedStyle(lt).paddingTop)-vh()*.37,a=W.pageYOffset,t0=0,own=false;if(still){W.scrollTo(0,t);return}
    ['touchstart','wheel','pointerdown','keydown'].forEach(function(n){W.addEventListener(n,function(){own=true},{once:true,passive:true})});
    requestAnimationFrame(function f(n){if(!t0)t0=n;if(own)return;var p=Math.min(1,(n-t0)/3200),e=p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2;W.scrollTo(0,a+(t-a)*e);if(p<1)requestAnimationFrame(f)})}
  var eb=$('.enter',g);if(eb)eb.addEventListener('click',function(e){e.preventDefault();enter()})})();

/* الانتقال داخل الملف */
function goTo(id,fast){var t=D.getElementById(id);if(!t)return;var y=id==='taqdim'?top(t)+parseFloat(getComputedStyle(t).paddingTop)-vh()*.37:top(t),far=fast||still||Math.abs(y-W.pageYOffset)>vh()*1.5;
  if(far){W.scrollTo(0,y);if(!still){t.classList.remove('in');void t.offsetWidth;t.classList.add('in')}}else W.scrollTo({top:y,behavior:'smooth'})}
D.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href^="#"]');if(!a||e.defaultPrevented)return;var id=a.getAttribute('href').slice(1);if(!id||!D.getElementById(id))return;e.preventDefault();
  var k=a.getAttribute('data-go');goTo(id);if(k&&W.__map)setTimeout(function(){W.__map.pick(k)},420);try{history.replaceState(null,'','#'+id)}catch(x){}});
(function(){var id=location.hash.slice(1);if(!id||!D.getElementById(id))return;var own=false;['touchstart','wheel','keydown','pointerdown'].forEach(function(n){W.addEventListener(n,function(){own=true},{once:true,passive:true})});function fix(){if(!own)goTo(id,true)}fix();if(D.fonts&&D.fonts.ready)D.fonts.ready.then(fix);W.addEventListener('load',fix)})();

/* الشريط: اسم الصفحة ورقمها */
var dock=$('.dock'),pages=$$('[data-n]'),nb=dock&&$('.now b',dock),ns=dock&&$('.now span',dock),hide={gate:1,consent:1,bitaqa:1},nowId='';
function where(){if(!dock)return;var m=vh()*.46,best=pages[0];pages.forEach(function(s){if(s.getBoundingClientRect().top<=m)best=s});
  if(best.id==='taqdim'&&best.getBoundingClientRect().top+parseFloat(getComputedStyle(best).paddingTop)>vh()*.9)best=pages[0];
  if(best.id!==nowId){nowId=best.id;nb.textContent=best.getAttribute('data-n');ns.textContent=ar(pages.indexOf(best)+1)+' من '+ar(pages.length);dock.classList.toggle('off',!!hide[best.id])}}
jobs.push(where);

/* حركة الصور الخفيفة، وظهور النص */
(function(){var P=$$('[data-par]').map(function(e){return {e:e,i:$('img',e),on:false}});if(!P.length||!('IntersectionObserver' in W))return;
  if(!still){var io=new IntersectionObserver(function(es){es.forEach(function(x){P.forEach(function(p){if(p.e===x.target)p.on=x.isIntersecting})});ask()},{rootMargin:'120px 0px'});P.forEach(function(p){io.observe(p.e)});
    jobs.push(function(){var h=vh();P.forEach(function(p){if(!p.on)return;var r=p.e.getBoundingClientRect(),c=cl((r.top+r.height/2-h/2)/h,-1,1);p.i.style.transform='translate3d(0,'+(c*-5.2).toFixed(2)+'%,0)'})})}
  var rv=$$('.cap,.nums,.gr,.crt,.hail .verse,.hadith').filter(function(e){return !e.closest('.zs,.swp')});rv.forEach(function(e){e.classList.add('rv')});
  var i2=new IntersectionObserver(function(es){es.forEach(function(x){if(x.isIntersecting){x.target.classList.add('go');i2.unobserve(x.target)}})},{threshold:.12});rv.forEach(function(e){i2.observe(e)})})();

/* العارض: الصورة كاملة، واللمس يكبّرها */
var ov=$('#ov'),lastF=null,GAL=$('#gal')?JSON.parse($('#gal').textContent):[],ovi=$('#ovi');
function openOv(mode,title){lastF=lastF||D.activeElement;ov.className='ov on '+mode;$('#ovt').textContent=title;H.style.overflow='hidden';$('.x',ov).focus({preventScroll:true})}
function closeOv(){ov.className='ov';H.style.overflow='';if(lastF&&lastF.focus)lastF.focus({preventScroll:true});lastF=null}
function fit(wide){var b=$('.bd',ov),w0=b.clientWidth,h0=b.clientHeight,r=ovi.naturalWidth/ovi.naturalHeight,w=Math.min(w0-16,(h0-8)*r);if(wide)w=wide===true?Math.max(w0*1.9,(h0-8)*r):w0*wide;ovi.style.width=Math.round(w)+'px';ovi.style.height='auto';ovi.style.marginTop=Math.max(0,Math.round((h0-w/r)/2))+'px'}
function show(src,title,mode,wide){ovi._z=false;ovi.onload=function(){fit(wide||false);var b=$('.bd',ov);if(wide)ovi.style.marginTop='0';b.scrollTop=0;b.scrollLeft=wide?-.034*b.clientWidth:0};ovi.alt=title;openOv(mode,title);ovi.src=src;if(ovi.complete&&ovi.naturalWidth)ovi.onload()}
if(ov){$('.x',ov).addEventListener('click',closeOv);D.addEventListener('keydown',function(e){if(e.key==='Escape'&&ov.classList.contains('on'))closeOv()});
  ovi.addEventListener('click',function(){var b=$('.bd',ov),z=!ovi._z;ovi._z=z;fit(z);if(z){b.scrollLeft=-(ovi.width-b.clientWidth)/2;b.scrollTop=Math.max(0,(ovi.height-b.clientHeight)/2)}});
  $$('[data-g]').forEach(function(a){a.addEventListener('click',function(e){e.preventDefault();lastF=a;var g=GAL[+a.getAttribute('data-g')];show(ROOT+'img/'+g[0],g[1],'m-g',g[0]==='permit.jpg'?1.12:0)})})}

/* ── الخريطة ── */
(function(){var s=$('#map');if(!s)return;var m=$('.m3',s),card=$('.card',s),INFO=JSON.parse($('#mapinfo').textContent),chips=$$('.chips button',s),M=null,want=null,busy=false,GAME=s.getAttribute('data-fog')==='game';
  function load(src,cb){var t=D.createElement('script');t.src=ROOT+src;t.onload=cb;D.body.appendChild(t)}
  function start(){if(busy)return;busy=true;load('relief.js',function(){load('map3d.js',function(){try{M=W.Map3D(m,{tex:ROOT+'img/relief.webp',north:$('.cmp svg',s),still2:still,fog:s.getAttribute('data-fog')||'',ready:function(){if(want)pick(want)},reveal:function(k,n,t,q){if(W.__reveal)W.__reveal(k,n,t,q);chips.forEach(function(b){if(b.getAttribute('data-k')===k){b.classList.remove('mist-c');b.removeAttribute('aria-label')}});var cn=$('.cnt b',s);if(cn)cn.textContent=ar(n);if(GAME&&!q)setTimeout(function(){face(k)},60);if(n===t)setTimeout(function(){s.classList.add('clear')},900);if(!q&&navigator.vibrate)try{navigator.vibrate(12)}catch(e){}}})}catch(e){M=null}if(!M){var fb=$('.still',m);if(fb&&fb.getAttribute('data-src')){fb.src=fb.getAttribute('data-src');m.classList.add('flat')}s.classList.add('clear');return}
    new IntersectionObserver(function(es){es.forEach(function(x){if(x.isIntersecting&&x.intersectionRatio>.35)M.show();M.play(x.isIntersecting&&x.intersectionRatio>.05)})},{threshold:[0,.1,.4,.8]}).observe(s)})})}
  function pick(k){face(k);if(M&&M.state()[3]){want=null;M.show();M.go(k)}else{want=k;start()}}
  function face(k){chips.forEach(function(b){var on=b.getAttribute('data-k')===k;b.setAttribute('aria-pressed',on);if(on){var c=b.parentNode,t=b.offsetLeft-(c.clientWidth-b.offsetWidth)/2;c.scrollTo({left:t,behavior:'smooth'})}});
    var f=INFO[k],hid=GAME&&f&&!(M&&M.seen().indexOf(k)>=0);if(f){$('.h3',card).textContent=hid?f[3]:f[0];$('.lb',card).textContent=hid?'ينقشع ضبابه حيث يمرّ إصبعك.':f[1];var go=$('a',card);go.setAttribute('href',GAME?'#mawadi':'#'+f[2]);go.style.display=hid||GAME?'none':''}card.classList.toggle('on',!!f)}
  chips.forEach(function(b){b.addEventListener('click',function(){pick(b.getAttribute('data-k'))})});
  $$('a[data-pin]',m).forEach(function(a){a.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();pick(a.getAttribute('data-pin'))})});
  W.__map={pick:pick,get:function(){return M}};
  if('IntersectionObserver' in W)new IntersectionObserver(function(es,o){if(es.some(function(x){return x.isIntersecting})){o.disconnect();start()}},{rootMargin:'1400px 0px'}).observe(s);else start()})();

/* ── النفود: من الفضاء إلى الرمل ── */
(function(){var s=$('.sheet.nafud');if(!s)return;var a=$('.z.a',s),b=$('.z.b',s),hz=$('.haze',s),t1=$('.t1',s),t2=$('.t2',s),sh=$('.shade',s),last=-1;
  jobs.push(function(){var r=s.getBoundingClientRect(),h=vh();if(r.top>h||r.bottom<0)return;var p=cl(-r.top/(r.height-h),0,1);if(Math.abs(p-last)<.0005)return;last=p;
    var q=cl(p/.66,0,1),e=Math.exp(q*q*(3-2*q)*2.45);a.style.transform='scale('+e.toFixed(4)+')';a.style.opacity=(1-sm(.44,.62,p)).toFixed(3);a.style.visibility=p>.64?'hidden':'';
    b.style.transform='translateY('+(-15*sm(.5,.95,p)).toFixed(2)+'%) scale('+(1.42-.42*sm(.42,.92,p)).toFixed(4)+')';hz.style.opacity=(sm(.34,.53,p)*(1-sm(.55,.74,p))*.92).toFixed(3);
    t1.style.opacity=(1-sm(.06,.24,p)).toFixed(3);t1.style.visibility=p>.26?'hidden':'';var v=sm(.70,.88,p);t2.style.opacity=v.toFixed(3);t2.style.pointerEvents=v>.5?'':'none';sh.style.opacity=sm(.62,.84,p).toFixed(3)});
  var d=$('.dn',s);if(d)d.addEventListener('click',function(){var y=top(s)+s.offsetHeight-vh(),a0=W.pageYOffset,t0=0,own=false;if(still){W.scrollTo(0,y);return}['touchstart','wheel','keydown'].forEach(function(n){W.addEventListener(n,function(){own=true},{once:true,passive:true})});
    requestAnimationFrame(function f(n){if(!t0)t0=n;if(own)return;var p=Math.min(1,(n-t0)/3000);W.scrollTo(0,a0+(y-a0)*(p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2));if(p<1)requestAnimationFrame(f)})})})();

/* ── جامع الراجحي: تنزل العين من رأس المنارة إلى القباب ثم إلى الجامع كله ── */
(function(){var s=$('.sheet.jami');if(!s)return;var m=$('.jm',s),im=$('img',m),t=$$('.jt',s),k=$('.jsky',s),last=-1,IW=1855,IH=1668;
  var K=[[1391,500,760,.44],[1150,985,1130,.46],[1010,900,1700,.45]];
  function mix(a,b,q){return [a[0]+(b[0]-a[0])*q,a[1]+(b[1]-a[1])*q,Math.exp(Math.log(a[2])+(Math.log(b[2])-Math.log(a[2]))*q),a[3]+(b[3]-a[3])*q]}
  function paint(){var r=s.getBoundingClientRect(),h=vh(),w=im.offsetWidth||1,W0=$('.jst',s).clientWidth;if(r.top>h||r.bottom<0)return;var p=cl(-r.top/(r.height-h),0,1),e=cl((h-r.top)/h,0,1),id=p+e;if(Math.abs(id-last)<.0005)return;last=id;
    var q=p<.5?mix(K[0],K[1],sm(.10,.42,p)):mix(K[1],K[2],sm(.56,.88,p)),v=q[2]*(1+.16*(1-e)),c=W0/v,z=c*IW/w,x=Math.min(0,Math.max(W0-IW*c,W0/2-q[0]*c)),y=h*q[3]-q[1]*c;
    m.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px) scale('+z.toFixed(4)+')';m.style.opacity=(.25+.75*sm(.35,.95,e)).toFixed(3);k.style.transform='translateY('+(-p*5).toFixed(2)+'%)';
    [1-sm(.10,.22,p),sm(.30,.42,p)*(1-sm(.56,.66,p)),sm(.78,.91,p)].forEach(function(o,i){t[i].style.opacity=o.toFixed(3);t[i].style.pointerEvents=o>.5?'':'none'})}
  jobs.push(paint);im.addEventListener('load',function(){last=-1;ask()});paint()})();

/* ── الذبيحة: الضيف، ثم نار حاتم والأبيات بيتًا بعد بيت، ثم تُمدّ السفرة ── */
(function(){var s=$('.sheet.dhab');if(!s)return;var n=$('.dst .nar',s),g=$('.dgl',s),tr=$('.dtr',s),vp=$('.dvp',s),vr=$('.dvr',s),L=$$('p,cite',vr),cp=$('.dcp',s),gs=$('.dhf',s),pa=$('.dfp',s),pb=$('.dft',s),fg=$('.fog',s),c=$('.dsp',s),last=-9,P0=0;
  function vis(e,o){e.style.visibility=o<=0?'hidden':''}
  function paint(){var r=s.getBoundingClientRect(),h=vh();if(r.top>h||r.bottom<0)return;var p=-r.top/h;if(Math.abs(p-last)<.0006)return;last=p;P0=p;
    /* الضيف يرحل حين تشتعل النار */
    var a=1-sm(.40,.66,p);gs.style.transform='translate3d(0,'+(-sm(.36,.70,p)*h*.10).toFixed(1)+'px,0) scale('+(1-.08*sm(.36,.70,p)).toFixed(4)+')';gs.style.filter='';[gs,pa,pb].forEach(function(e){vis(e,a)});$('.rg',gs).parentNode.style.setProperty('opacity',a<1?a.toFixed(3):'');[pa,pb].forEach(function(e){e.style.opacity=a<1&&!(e===pa?s.classList.contains('met'):!s.classList.contains('met'))?a.toFixed(3):''});
    var q=sm(1.62,2.02,p),f=sm(.44,.78,p);n.style.transform='translate3d(0,'+(5*(1-f)-7*q).toFixed(2)+'%,0) scale('+(1.02+.05*p).toFixed(4)+')';n.style.opacity=(f*(1-q)).toFixed(3);vis(n,f*(1-q));
    L.forEach(function(x,i){var o=i<4?sm(.64+i*.15,.80+i*.15,p):sm(1.24,1.36,p);x.style.opacity=o.toFixed(3);x.style.transform='translateY('+((1-o)*14).toFixed(1)+'px)'});var v0=1-sm(1.54,1.72,p);vr.style.opacity=v0.toFixed(3);vis(vr,p<.6?0:v0);
    var t=cl((p-1.58)/.62,0,1),z=1-Math.pow(1-t,3);tr.style.opacity=sm(.0,.18,t).toFixed(3);vis(tr,t);tr.style.transform='translate3d(0,'+((1-z)*h*.86).toFixed(1)+'px,0) rotate('+(-118*(1-z)).toFixed(2)+'deg) scale('+(.84+.16*z).toFixed(4)+')';
    g.style.opacity=sm(1.6,2.1,p).toFixed(3);vp.style.opacity=(sm(1.9,2.3,p)*.8).toFixed(3);var w=sm(2.05,2.34,p);cp.style.opacity=w.toFixed(3);vis(cp,w);if(W.__dhab)W.__dhab(p)}
  jobs.push(paint);
  /* شرر النار، وفورة عند ظهور الضيف */
  if(!still&&'IntersectionObserver' in W){var x=c.getContext('2d'),S=[],B=[],on=false,lt=0,w=0,h2=0,d=1,i;
    function size(){var r=c.getBoundingClientRect();d=Math.min(2,W.devicePixelRatio||1);w=r.width;h2=r.height;if(c.width!==Math.round(w*d)){c.width=Math.round(w*d);c.height=Math.round(h2*d)}}
    function born(o,a){var f=1-sm(1.5,1.9,P0);o.x=w*(Math.random()<f?.39+(Math.random()-.5)*.20:.04+Math.random()*.92);o.y=h2*(f>.5?.585:.64+Math.random()*.08);o.v=(.07+Math.random()*.16)*h2;o.a=a?-Math.random()*3.4:0;o.l=2.2+Math.random()*3;o.f=1.2+Math.random()*2.6;o.p=Math.random()*6.3;o.m=(.006+Math.random()*.022)*w;o.s=.7+Math.random()*1.3;o.g=Math.random()<.34+.66*f}
    for(i=0;i<52;i++)S.push({});
    W.__dhabBurst=function(){if(!w)size();for(var i=0;i<64;i++){var t=Math.random()*6.283,r=.30*w*(.9+Math.random()*.2);B.push({x:w*.5+Math.cos(t)*r,y:h2*.375+Math.sin(t)*r,vx:Math.cos(t)*w*(.10+Math.random()*.42),vy:Math.sin(t)*w*(.10+Math.random()*.42)-w*.10,a:0,l:.8+Math.random()*1.3,s:.8+Math.random()*1.6})}};
    function line(X1,y1,X,y,k,al,s0){x.strokeStyle='rgba(255,'+Math.round(206-96*k)+','+Math.round(128-84*k)+','+al.toFixed(3)+')';x.lineWidth=s0;x.beginPath();x.moveTo(X1,y1);x.lineTo(X,y);x.stroke()}
    function frame(n){if(!on)return;var dt=Math.min(.05,(n-(lt||n))/1000),E=sm(.44,.78,P0);lt=n;x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,w,h2);x.globalCompositeOperation='lighter';x.lineCap='round';
      if(E>0)S.forEach(function(o){o.a+=dt;if(o.a<0)return;var k=o.a/o.l;if(k>=1){born(o);return}if(!o.g)return;var b=.055,y=o.y-o.v*o.a,X=o.x+Math.sin(o.a*o.f+o.p)*o.m*(1+k*2);line(o.x+Math.sin((o.a-b)*o.f+o.p)*o.m*(1+k*2),o.y-o.v*(o.a-b),X,y,k,Math.min(1,k*7)*Math.pow(1-k,1.4)*E*.9,o.s*(1-k*.4))});
      B=B.filter(function(o){o.a+=dt;var k=o.a/o.l;if(k>=1)return false;var e=Math.pow(.18,dt);o.vx*=e;o.vy=o.vy*e+h2*.10*dt;var X=o.x+o.vx*dt,y=o.y+o.vy*dt;line(o.x-o.vx*.03,o.y-o.vy*.03,X,y,k,Math.pow(1-k,1.3),o.s*(1-k*.5));o.x=X;o.y=y;return true});requestAnimationFrame(frame)}
    new IntersectionObserver(function(es){es.forEach(function(q){var v=q.isIntersecting;if(v&&!on){on=true;lt=0;size();if(S[0].l===undefined)S.forEach(function(o){born(o,1)});requestAnimationFrame(frame)}else if(!v)on=false})},{threshold:0}).observe($('.dst',s));W.addEventListener('resize',size)}
  s.__paint=function(){last=-9;paint()};paint()})();

/* ── الصور التي تُقلّب: تُحرّك بالإصبع، أو بالشرائط، أو بالأسماء ── */
$$('.swp').forEach(function(w){var f=$$('figure',w),box=w.parentNode,tr=$('.tr',box),ab=$$('.ar button',box),nm=$('.names',box),nb=nm?$$('button',nm):[],cur=0;
  if(tr)f.forEach(function(_,i){var b=D.createElement('button');b.type='button';b.setAttribute('aria-label',(f[i].getAttribute('data-t')||'')+'، صورة '+ar(i+1)+' من '+ar(f.length));b.addEventListener('click',function(){to(i)});tr.appendChild(b);nb.push(b)});
  else nb.forEach(function(b,i){b.addEventListener('click',function(){to(i)})});
  if(nm){var nw=function(){box.style.setProperty('--nw',nm.offsetHeight+'px')};nw();W.addEventListener('resize',nw);if(D.fonts&&D.fonts.ready)D.fonts.ready.then(nw);
    if(!still&&'IntersectionObserver' in W)new IntersectionObserver(function(es,o){es.forEach(function(x){if(x.isIntersecting){o.disconnect();if(!w.scrollLeft)w.classList.add('ndg');setTimeout(function(){w.classList.remove('ndg')},2200)}})},{threshold:.7}).observe(w)}
  function to(i){i=cl(i,0,f.length-1);w.classList.remove('ndg');var far=Math.abs(i-cur)>2;if(far&&!still){f[i].classList.remove('in');void f[i].offsetWidth;f[i].classList.add('in')}w.scrollTo({left:f[i].offsetLeft,behavior:still||far?'auto':'smooth'})}
  function mark(){nb.forEach(function(b,i){b.setAttribute('aria-current',i===cur)});if(ab.length){ab[0].disabled=cur===0;ab[1].disabled=cur===f.length-1}
    /* الصورتان التاليتان تُحمّلان قبل الوصول */
    for(var k=cur+1;k<=cur+2;k++)if(f[k]){var im=$('img',f[k]);if(im&&im.loading==='lazy')im.loading='eager'}}
  if(ab.length){ab[0].addEventListener('click',function(){to(cur-1)});ab[1].addEventListener('click',function(){to(cur+1)})}
  w.addEventListener('keydown',function(e){if(e.key==='ArrowLeft'){e.preventDefault();to(cur+1)}if(e.key==='ArrowRight'){e.preventDefault();to(cur-1)}});
  w.addEventListener('scroll',function(){var i=Math.round(Math.abs(w.scrollLeft)/w.clientWidth);if(i!==cur){cur=i;mark()}},{passive:true});mark();
  var md=null;w.addEventListener('pointerdown',function(e){if(e.pointerType==='mouse'){md=[e.clientX,w.scrollLeft,false];e.preventDefault()}});W.addEventListener('pointermove',function(e){if(md){if(!md[2]){md[2]=true;w.style.scrollSnapType='none'}w.scrollLeft=md[1]-(e.clientX-md[0])}});W.addEventListener('pointerup',function(e){if(md){var d=e.clientX-md[0];w.style.scrollSnapType='';if(Math.abs(d)>40)to(cur+(d>0?1:-1));else to(cur);md=null}})});

/* ── جبّة: المصباح يتبع الإصبع، ويمر وحده مع التمرير ── */
(function(){var r=$('.rock');if(!r)return;var x=.46,y=.30,tx=.46,ty=.30,own=false,raf=0,on=false;
  function paint(){raf=0;x+=(tx-x)*.16;y+=(ty-y)*.16;r.style.setProperty('--x',(x*100).toFixed(2)+'%');r.style.setProperty('--y',(y*100).toFixed(2)+'%');if(Math.abs(tx-x)+Math.abs(ty-y)>.0012)req()}function req(){if(!raf)raf=requestAnimationFrame(paint)}
  jobs.push(function(){if(own)return;var b=r.getBoundingClientRect(),h=vh();if(b.top>h||b.bottom<0)return;var p=cl((h-b.top)/(h+b.height),0,1);ty=.06+p*.80;tx=.50+Math.sin(p*7.2)*.24;req()});
  function pt(e){var b=r.getBoundingClientRect();tx=cl((e.clientX-b.left)/b.width,0,1);ty=cl((e.clientY-b.top)/b.height,0,1);if(!own){own=true;r.parentNode.classList.add('used')}req()}
  r.parentNode.addEventListener('pointerdown',function(e){if(e.target.closest('a,button'))return;on=true;pt(e)});r.parentNode.addEventListener('pointermove',function(e){if(on||e.pointerType==='mouse')pt(e)});['pointerup','pointercancel'].forEach(function(n){r.parentNode.addEventListener(n,function(){on=false})});
  new IntersectionObserver(function(es){es.forEach(function(q){if(!q.isIntersecting)own=false})}).observe(r)})();

/* ── جولة داخل المجلس ── */
(function(){var t=$('#tour');if(!t)return;var c=$('canvas',t),gl=null,o={antialias:false,alpha:false,preserveDrawingBuffer:false};
  try{gl=c.getContext('webgl2',o)||c.getContext('webgl',o)}catch(e){}if(!gl)return;
  var two=typeof WebGL2RenderingContext!=='undefined'&&gl instanceof WebGL2RenderingContext,LAT=[1.04311,-1.07992],yaw=-1.2,pit=-.1,vy=0,drag=null,live=false,ready=false,seen=false,raf=0,used=false;
  function sh(k,s){var x=gl.createShader(k);gl.shaderSource(x,s);gl.compileShader(x);return x}
  function start(im){var P=gl.createProgram();gl.attachShader(P,sh(gl.VERTEX_SHADER,'attribute vec2 a;varying vec2 v;void main(){v=a;gl_Position=vec4(a,0.,1.);}'));
    gl.attachShader(P,sh(gl.FRAGMENT_SHADER,'precision highp float;varying vec2 v;uniform sampler2D t;uniform vec4 q;uniform vec2 l;void main(){vec3 d=normalize(vec3(v.x*q.z,v.y*q.w,1.));float cp=cos(q.y),sp=sin(q.y);d=vec3(d.x,d.y*cp+d.z*sp,-d.y*sp+d.z*cp);float cy=cos(q.x),sy=sin(q.x);d=vec3(d.x*cy+d.z*sy,d.y,-d.x*sy+d.z*cy);float u=atan(d.x,d.z)/6.2831853+.5;float w=(l.x-asin(clamp(d.y,-1.,1.)))/(l.x-l.y);gl_FragColor=texture2D(t,vec2(u,clamp(w,.002,.998)));}'));
    gl.linkProgram(P);if(!gl.getProgramParameter(P,gl.LINK_STATUS))return;gl.useProgram(P);
    var b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);var A=gl.getAttribLocation(P,'a');gl.enableVertexAttribArray(A);gl.vertexAttribPointer(A,2,gl.FLOAT,false,0,0);
    var mx=gl.getParameter(gl.MAX_TEXTURE_SIZE),src=im;if(im.naturalWidth>mx){src=D.createElement('canvas');src.width=mx;src.height=Math.round(im.naturalHeight*mx/im.naturalWidth);src.getContext('2d').drawImage(im,0,0,src.width,src.height)}
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,src);
    [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,two?gl.REPEAT:gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]].forEach(function(p){gl.texParameteri(gl.TEXTURE_2D,p[0],p[1])});
    var Q=gl.getUniformLocation(P,'q'),L=gl.getUniformLocation(P,'l');gl.uniform2f(L,LAT[0],LAT[1]);
    draw=function(){var r=t.getBoundingClientRect(),d=Math.min(2.5,W.devicePixelRatio||1),w=Math.round(r.width*d),h=Math.round(r.height*d);if(c.width!==w||c.height!==h){c.width=w;c.height=h}gl.viewport(0,0,w,h);var f=Math.tan(.66),g=f*h/w;gl.uniform4f(Q,yaw,pit,f,g);gl.drawArrays(gl.TRIANGLES,0,3)};
    ready=true;draw();t.classList.add('on');nudge()}
  function draw(){}
  function loop(){raf=0;if(!ready)return;if(!drag&&Math.abs(vy)>.0004){yaw+=vy;vy*=.94;draw();raf=requestAnimationFrame(loop)}}
  function nudge(){if(still||used||!seen||!ready)return;seen=false;var t0=performance.now(),y0=yaw;(function s(n){if(used)return;var p=cl((n-t0)/2400,0,1);yaw=y0+Math.sin(p*Math.PI*2)*.18*(1-p*.3);draw();if(p<1)requestAnimationFrame(s)})(t0)}
  t.addEventListener('pointerdown',function(e){if(!ready||e.button)return;drag=[e.clientX,e.clientY,yaw,pit];vy=0;used=true;try{t.setPointerCapture(e.pointerId)}catch(x){}});
  t.addEventListener('pointermove',function(e){if(!drag)return;var k=1.32/t.clientWidth,dx=(e.clientX-drag[0])*k,dy=(e.clientY-drag[1])*k,py=yaw;yaw=drag[2]-dx;pit=cl(drag[3]+(e.pointerType==='mouse'?dy:dy*.6),-.42,.36);vy=(yaw-py)*.8;if(Math.abs(dx)>.12)t.classList.add('used');draw()});
  function up(){if(drag){drag=null;if(!raf)raf=requestAnimationFrame(loop)}}t.addEventListener('pointerup',up);t.addEventListener('pointercancel',up);W.addEventListener('resize',function(){if(ready)draw()});
  function load(){if(live)return;live=true;var im=new Image();im.onload=function(){try{start(im)}catch(e){}};im.src=t.getAttribute('data-src')}
  if('IntersectionObserver' in W)new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){load();if(e.intersectionRatio>.7){seen=true;nudge()}}})},{rootMargin:'900px 0px',threshold:[0,.75]}).observe(t);else load();
  W.__tour={get:function(){return [yaw,pit,ready]}}})();

/* المخفي يبقى مخفيًا */
var tst=$('.toast');function toast(t){if(!tst)return;tst.textContent=t;tst.classList.remove('sh');void tst.offsetWidth;tst.classList.add('sh')}W.__toast=toast;
$$('button.veil').forEach(function(v){v.addEventListener('click',function(){toast('يُكشف في الرحلة')})});

/* قائمة التجهيز تحفظ ما اكتمل منها */
function store(k,v){try{if(v===undefined)return JSON.parse(localStorage.getItem(k)||'null');localStorage.setItem(k,JSON.stringify(v))}catch(e){return null}}W.__store=store;
(function(){var P=$$('.pk'),st=store('hail48-pack')||{},c=$('#pkc');function pk(){var n=0;P.forEach(function(p){var y=!!st[p.id];if(y)n++;p.setAttribute('aria-checked',y)});if(c)c.textContent=n===P.length?'اكتمل التجهيز':'جُهّز '+ar(n)+' من '+ar(P.length)}
  P.forEach(function(p){p.addEventListener('click',function(){st[p.id]=!st[p.id];store('hail48-pack',st);pk()})});pk()})();
W.__ui={show:show,open:openOv,close:closeOv,fit:fit,ov:ov,img:ovi,still:still,goTo:goTo,ask:ask};
run();W.addEventListener('load',ask);
})();
