/* الافتتاح: ينزل الملف بين الصخور، ثم الطفل خلف الباب، ثم يُغلق الباب وينطفئ الضوء، ثم يُفتح على البر.
   كل سحبة تنقل مشهدًا واحدًا، ولا يُتجاوز شيء منه أول مرة. */
(function(){'use strict';
var D=document,W=window,$=function(s,r){return (r||D).querySelector(s)},$$=function(s,r){return Array.prototype.slice.call((r||D).querySelectorAll(s))},g=$('.gate');if(!g)return;
var UI=W.__ui||{},still=UI.still,S=$('.stage',g),bg=$('.g-bg',g),fg=$('.g-fg',g),sk=$('.g-sky',g),tx=$('.g-tx',g),b1=$('.b1',g),X=$$('.bx',g),N=X.length,up=$('.hup',g),cv=$('#fg0'),lt=$('.letter',g),K='hail48-m'+(cv?'b':'a');
var k=0,v=0,busy=false,full=true,open=!cv,T=[],F=null,hd=null;
function cl(x,a,b){return x<a?a:x>b?b:x}function sm(a,b,x){x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x)}function at(ms,f){T.push(setTimeout(f,ms))}
/* النزول بين الصخور */
function paint(x){v=x;var h=S.clientHeight,t=cl(x/.62,0,1),p=t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2,q=x>=.83,dk=1-sm(.70,.82,x),s=1/(1-p*.735),b=1/(1-p*.27),y=-.235*h*sm(0,1,p);
  fg.style.transform='scale('+s.toFixed(4)+')';fg.style.opacity=(1-sm(.80,1,p)).toFixed(3);bg.style.transform='translateY('+y.toFixed(1)+'px) scale('+b.toFixed(4)+')';bg.style.opacity=dk.toFixed(3);sk.style.opacity=(sm(.35,1,p)*dk).toFixed(3);
  tx.style.opacity=(1-sm(.02,.30,p)).toFixed(3);tx.style.transform='scale('+(1+p*.9).toFixed(4)+')';tx.style.visibility=p>.34?'hidden':'';
  b1.style.opacity=x<=0?0:sm(.80,.99,x).toFixed(3);b1.style.transform='scale('+(1.16-.16*sm(.76,1,x)).toFixed(4)+')';[bg,fg,sk].forEach(function(e){e.style.visibility=q?'hidden':''})}
function cls(){S.setAttribute('data-k',k);[['shut',k===3],['off',k===3]].forEach(function(c){S.classList.toggle(c[0],c[1])});S.classList.toggle('lk',k<N||!full);if(UI.ask)UI.ask()}
function hint(on){up.classList.toggle('on',!!on)}
function done(){if(full)return;full=true;S.classList.toggle('lk',k<N);if(k===N)try{localStorage.setItem(K,'1')}catch(e){}at(k===1?500:900,function(){hint(true)})}
/* النص يظهر على مهل، ومن سحب قبل تمامه اكتمل له أولًا */
function text(n,quick){var x=X[n-1];if(!x)return;x.classList.add('on');if(quick){x.classList.add('now');full=false;done();return}
  if(n===2){at(1500,function(){S.classList.add('shut')});at(3050,function(){S.classList.add('off')})}at([0,1900,4700,1900,3000][n],done)}
function finish(){if(full||busy)return;T.forEach(clearTimeout);T=[];X[k-1].classList.add('now');if(k===2)S.classList.add('shut','off');done()}
function go(n){if(n===k||busy||n<0||n>N)return;var a=k,fwd=n>a;k=n;busy=true;full=n===0;T.forEach(clearTimeout);T=[];hint(false);X.forEach(function(x){x.classList.remove('on','now');x.style.opacity=''});cls();
  function end(){busy=false;cls()}
  if(a===0||n===0){var t0=0,L=still?1:fwd?5000:1700,f0=fwd?0:1,told=false;requestAnimationFrame(function f(t){if(!t0)t0=t;var p=Math.min(1,(t-t0)/L);paint(f0+(fwd?p:-p));if(fwd&&!told&&p>.90){told=true;text(1)}if(p<1)requestAnimationFrame(f);else end()})}
  else{at(fwd?(n===4?1100:n===3?650:600):200,function(){text(n,!fwd)});at(fwd?(n===4?1500:900):600,end)}}
/* يرجع إليه من الشريط أو من رابط */
function set(n){T.forEach(clearTimeout);T=[];busy=false;k=n;full=true;hint(false);X.forEach(function(x){x.classList.remove('on','now')});cls();paint(n?1:0);if(n)text(n,n===N);if(n===0&&open)S.classList.add('free')}
function step(d){if(busy)return true;if(d>0){if(k===0){if(!open)return true;go(1);return true}if(!full){finish();return true}if(k>=N)return false;go(k+1);return true}if(k<=0)return false;go(k-1);return true}
function mine(d){return busy||(d>0?k<N||!full:k>0&&W.pageYOffset<2)}
/* السحب واللمس والعجلة ولوحة المفاتيح */
var y0=0,x0=0,m=0,mv=0;
S.addEventListener('touchstart',function(e){if(e.touches.length>1){m=2;return}y0=e.touches[0].clientY;x0=e.touches[0].clientX;m=mv=0},{passive:true});
S.addEventListener('touchmove',function(e){var d=y0-e.touches[0].clientY;mv=Math.max(mv,Math.abs(d),Math.abs(x0-e.touches[0].clientX));if(!m)m=mine(d>=0?1:-1)?1:2;if(m===1&&e.cancelable)e.preventDefault()},{passive:false});
S.addEventListener('touchend',function(e){if(m===1){var d=y0-e.changedTouches[0].clientY;if(Math.abs(d)>24)step(d>0?1:-1)}});
S.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a');if(a&&!a.classList.contains('enter'))return;if(a){e.preventDefault();e.stopPropagation()}if(mv>10){mv=0;return}if(a){if(open&&k===0)go(1);return}if(mine(1))step(1)});
var lw=0;S.addEventListener('wheel',function(e){var d=e.deltaY>0?1:-1;if(!mine(d))return;e.preventDefault();var n=Date.now(),q=n-lw>170;lw=n;if(q&&Math.abs(e.deltaY)>3)step(d)},{passive:false});
W.addEventListener('keydown',function(e){if(W.pageYOffset>4||/INPUT|TEXTAREA/.test((D.activeElement||{}).tagName))return;var d={ArrowDown:1,PageDown:1,' ':1,End:1,ArrowUp:-1,PageUp:-1}[e.key];if(d&&mine(d)&&!(e.key===' '&&D.activeElement&&D.activeElement.closest&&D.activeElement.closest('a,button'))){e.preventDefault();step(d)}});
/* من وصل إلى ما بعده فقد تجاوز الافتتاح، وكلام المشهد الأخير يتلاشى تحت الرسالة */
function scr(){var r=W.pageYOffset/Math.max(1,S.clientHeight);if(r>.5&&k<N&&!busy)set(N);if(k===N&&r<1.5){X[N-1].style.opacity=lt?(1-sm(.04,.26,r)).toFixed(3):'';if(r>.03)hint(false)}}
W.addEventListener('scroll',scr,{passive:true});W.addEventListener('resize',function(){paint(v)});
/* الضباب على الصخور: يُمسح فينزل الملف */
if(cv){F=still||!W.Fog?null:W.Fog(cv,{host:S,ghost:false,need:.38,gy:.50,cover:.97,decay:.03,r:.118,open:1.25,clear:function(){open=true;if(navigator.vibrate)try{navigator.vibrate(12)}catch(e){}S.classList.add('wiped');setTimeout(function(){if(k===0)go(1)},260)},rest:function(){F.play(false);cv.style.display='none'}});
  if(!F){open=true;cv.style.display='none';S.classList.add('free','wiped')}
  else{var w0=0;function wait(ms){clearTimeout(w0);w0=setTimeout(function(){if(!open&&W.pageYOffset<5)F.finish()},ms)}
    if(W.__teach)hd=W.__teach(S,S,{dur:1900,every:5200,wait:900,path:function(p){return [.80-.60*p,.50+Math.sin(p*6.2)*.03]},move:function(x,y){F.rub(x,y)}});
    S.addEventListener('pointerdown',function(){if(!open)wait(15000)},{passive:true});wait(24000);
    if('IntersectionObserver' in W)new IntersectionObserver(function(es){es.forEach(function(x){if(!open||F.state()[2]<1)F.play(x.isIntersecting)})}).observe(S);else F.play(true)}}
else S.classList.add('free');
W.__gate={k:function(){return k},set:set,go:go,step:step,open:function(){if(F&&!open)F.finish()},state:function(){return [k,busy,full,open]}};
cls();paint(0);scr();
})();
