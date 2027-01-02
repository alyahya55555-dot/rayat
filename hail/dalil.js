/* شرح اللمس: يد تمر على الصفحة كما يمر الإصبع، وتلميح يختفي بعد أول لمسة، ودليل الخريطة */
(function(){'use strict';var D=document,W=window,$=function(s,r){return (r||D).querySelector(s)},$$=function(s,r){return Array.prototype.slice.call((r||D).querySelectorAll(s))},UI=W.__ui||{},still=UI.still,T=$('#hnd'),HAND=T?T.innerHTML:'';
function cl(x,a,b){return Math.max(a,Math.min(b,x))}
/* اليد: تظهر، وتقطع مسارها، وتختفي، ثم تعيد حتى يلمس القارئ */
W.__hand=function(host,o){var no={play:function(){},stop:function(){}};if(still||!HAND)return no;var e=D.createElement('i'),on=false,raf=0,t0=0,dead=false,L=o.dur||1900,E=o.every||5600,w0=o.wait===undefined?900:o.wait;
  e.className='hnd';e.setAttribute('aria-hidden','true');e.innerHTML=HAND;host.appendChild(e);
  function f(n){raf=0;if(!on||dead)return;if(!t0)t0=n+w0;var c=((n-t0)%E)/L;if(n<t0||c>1.3)e.style.opacity=0;else{var p=cl(c,0,1),z=p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2,q=o.path(z),a=c<.14?c/.14:c>1.08?cl(1-(c-1.08)/.2,0,1):1;e.style.opacity=a.toFixed(3);e.style.transform='translate3d('+(q[0]*host.clientWidth).toFixed(1)+'px,'+(q[1]*host.clientHeight).toFixed(1)+'px,0) scale('+(c<.14?1.22-.22*c/.14:1).toFixed(3)+')';if(c<=1&&o.move)o.move(q[0],q[1],z);if(c>1&&o.end&&!f.k){f.k=1;o.end()}if(c<=.1)f.k=0}
    raf=requestAnimationFrame(f)}
  return {play:function(v){on=!!v&&!dead;if(on&&!raf)raf=requestAnimationFrame(f);if(!on)e.style.opacity=0},stop:function(){if(dead)return;dead=true;on=false;e.style.opacity=0;setTimeout(function(){if(e.parentNode)e.parentNode.removeChild(e)},300)}}};
/* الصفحة تقف عند ما يُلمس حتى يلمسه القارئ، ولا يعلق فيها أحد */
var held=null,HL=[];function eat(e){if(held&&e.cancelable&&!(e.target.closest&&e.target.closest('.ov,.gd')))e.preventDefault()}
W.addEventListener('touchmove',eat,{passive:false});W.addEventListener('wheel',eat,{passive:false});
W.__hold=function(sec,o){var fin=still,t=0;if(fin)return {free:function(){}};sec.classList.add('hold');
  function free(){if(fin)return;fin=true;clearTimeout(t);sec.classList.remove('hold','held');if(held===sec)held=null;if(o.freed)o.freed()}
  function wait(ms){clearTimeout(t);t=setTimeout(function(){if(!fin)(o.auto||free)()},ms)}
  function see(){if(fin||held)return;var y=sec.getBoundingClientRect().top;if(y>4||y<-innerHeight*.5||(o.ready&&!o.ready()))return;held=sec;sec.classList.add('held');if(Math.abs(y)>1)W.scrollTo(0,y+W.pageYOffset);wait(o.idle||14000)}
  function pin(){if(held!==sec)return;var y=sec.getBoundingClientRect().top;if(Math.abs(y)>2)W.scrollTo(0,y+W.pageYOffset)}
  sec.addEventListener('pointerdown',function(){if(held===sec)wait(o.busy||24000)},{passive:true});W.addEventListener('scroll',function(){see();pin()},{passive:true});HL.push(function(){if(held===sec){held=null;sec.classList.remove('held');clearTimeout(t)}});return {free:free}};
/* من انتقل من الشريط أو الفهرس لا يُحبس */
D.addEventListener('click',function(e){if(held&&e.target.closest&&e.target.closest('a[href^="#"],.dock a'))HL.forEach(function(f){f()})},true);
/* يعمل ما دام المكان ظاهرًا، ويتوقف عند أول لمسة */
W.__teach=function(host,sec,o){var h=W.__hand(host,o),done=false;function stop(){if(done)return;done=true;h.stop();sec.classList.add('used')}host.addEventListener('pointerdown',function(e){if(e.target.closest&&e.target.closest('a,button')&&!o.any)return;stop()},{passive:true});
  if('IntersectionObserver' in W)new IntersectionObserver(function(es){es.forEach(function(x){if(!done)h.play(x.intersectionRatio>(o.at||.55)&&(!o.ok||o.ok()))})},{threshold:[0,.3,.55,.75,.95]}).observe(o.see||host);return {stop:stop,done:function(){return done}}};
/* ما يُقلّب: الصورة تتبع اليد قليلًا ثم ترجع */
$$('.swp').forEach(function(w){var s=w.parentNode,f=$$('figure',w);function put(v){f.forEach(function(x){x.style.transform=v?'translateX('+v.toFixed(1)+'px)':''})}
  var t=W.__teach(w,s,{dur:1700,every:4800,path:function(p){return [.34+.34*Math.sin(p*Math.PI),.40]},move:function(x){if(Math.abs(w.scrollLeft)<4)put((x-.34)*w.clientWidth*.42)},end:function(){put(0)}});
  w.addEventListener('pointerdown',function(){put(0)},{passive:true});w.addEventListener('scroll',function(){if(Math.abs(w.scrollLeft)>w.clientWidth*.3){put(0);t.stop()}},{passive:true});var n=$('.names',s);if(n)n.addEventListener('click',function(){put(0);t.stop()})});
/* الصخر يضيء تحت اليد */
(function(){var r=$('.rock');if(!r||!W.__rock)return;W.__teach(r.parentNode,r.parentNode,{dur:2600,every:5200,see:r,path:function(p){return [.74-.46*p,.30+.13*Math.sin(p*5.4)]},move:function(x,y){W.__rock(x,y*r.parentNode.clientHeight/r.clientHeight)}})})();
/* المجلس يدور تحت اليد */
(function(){var t=$('#tour');if(!t||!W.__tour)return;W.__teach(t,t,{dur:2600,every:6000,ok:function(){return W.__tour.get()[2]},path:function(p){return [.5+.24*Math.sin(p*Math.PI*2),.56]},move:function(x){W.__tour.sway((x-.5)*1.32)}});})();
/* دليل الخريطة */
(function(){var s=$('#map'),g=$('#gd');if(!s||!g)return;var b=$('.hlp',s),go=$('#gdo'),shown=false,first=true,K='hail48-g';try{first=!localStorage.getItem(K)}catch(e){}
  function M(){return W.__map&&W.__map.get()}
  function open(v){shown=v;g.classList.toggle('on',v);g.setAttribute('aria-hidden',String(!v));b.setAttribute('aria-expanded',String(v));var m=M();if(m&&m.hold)m.hold(v);if(!v){try{localStorage.setItem(K,'1')}catch(e){}first=false;if(hd)hd.free();if(!still)setTimeout(show,350)}}
  function show(){var m=M(),box=$('.m3',s);if(!m||!m.ghost||!m.left()||shown)return;var h=W.__hand(box,{dur:2300,every:1e9,wait:0,path:function(p){return [.76-.50*p,.335+.035*Math.sin(p*6.2)]},move:function(x,y){m.ghost(x,y)}});function end(){h.stop()}box.addEventListener('pointerdown',end,{once:true,passive:true});h.play(true);setTimeout(end,3300)}
  b.addEventListener('click',function(){open(!shown)});go.addEventListener('click',function(){open(false)});g.addEventListener('click',function(e){if(e.target===g)open(false)});
  var hd=first&&W.__hold?W.__hold(s,{idle:60000,busy:60000}):null;
  W.__guide=open;if('IntersectionObserver' in W){var tm=0;new IntersectionObserver(function(es){es.forEach(function(x){clearTimeout(tm);if(first&&!shown&&x.intersectionRatio>.72)tm=setTimeout(function(){if(first&&!shown)open(true)},1300)})},{threshold:[0,.5,.73,.9]}).observe(s)}})();
})();
