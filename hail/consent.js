/* ورقة الموافقة: خانة في كل خطوة، ثم التوقيع، ثم تُرسل الورقة ملف PDF */
(function(){'use strict';
var D=document,W=window,$=function(s,r){return (r||D).querySelector(s)},$$=function(s,r){return Array.prototype.slice.call((r||D).querySelectorAll(s))},P=W.Paper,UI=W.__ui,F=P.F,cv=$('#paper');if(!cv)return;
var WA='966591143086',still=UI.still,BOX=P.BOX,FEE=P.FEE,lat=P.lat,sec=$('#consent'),pv=$('#pv');
var st={name:'',ok:null,fee:null,other:'',tel:'',by:'',sig:[]},img=new Image(),ready=false;img.onload=function(){ready=true;draw()};
if('IntersectionObserver' in W)new IntersectionObserver(function(es,o){if(es[0].isIntersecting){o.disconnect();img.src=cv.getAttribute('data-form')}},{rootMargin:'2200px 0px'}).observe(cv);else img.src=cv.getAttribute('data-form');
/* المعاينة تقترب من الخانة التي تُملأ، ومركزها سطر الخانة */
var ctx=cv.getContext('2d'),V={full:{x:0,y:F.h/2,w:0},name:{x:560,y:520,w:1500},ok:{x:790,y:1800,w:1278},fee:{x:990,y:1625,w:1078},tel:{x:60,y:1800,w:1200},by:{x:60,y:2120,w:1200},sig:{x:60,y:1985,w:1200}};
function asp(){return (cv.clientWidth||1)/(cv.clientHeight||1)}
function aim(n){if(n!=='full')return V[n];var w=F.h*asp()*1.05;return {x:(F.w-w)/2,y:F.h/2,w:w}}
var cur=aim('full'),goal='full',anim=0;
function size(){var r=cv.getBoundingClientRect(),d=Math.min(3,W.devicePixelRatio||1),w=Math.round(r.width*d),h=Math.round(r.height*d);if(w&&(cv.width!==w||cv.height!==h)){cv.width=w;cv.height=h}}
function draw(){size();var k=cv.width/cur.w,y=cur.y-cv.height/k/2;ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#0a1129';ctx.fillRect(0,0,cv.width,cv.height);ctx.setTransform(k,0,0,k,-cur.x*k,-y*k);if(ready)P.paint(ctx,img,st)}
function look(n){goal=n;var g=aim(n);if(still){cur=Object.assign({},g);draw();return}var a=Object.assign({},cur),t0=0,id=++anim;requestAnimationFrame(function step(t){if(!t0)t0=t;if(id!==anim)return;var p=Math.min(1,(t-t0)/620),e=p<.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2;['x','y','w'].forEach(function(q){cur[q]=a[q]+(g[q]-a[q])*e});draw();if(p<1)requestAnimationFrame(step)})}
if(W.ResizeObserver)new ResizeObserver(function(){if(goal==='full')cur=aim('full');draw()}).observe(cv);
/* الخطوات */
var ALL=['name','ok','fee','by','tel','sig'],now='name',nx=$('#nxt'),bk=$('#bak'),dn=$('#done'),hop=0;
var iN=$('#i-name'),iB=$('#i-by'),iT=$('#i-tel'),iO=$('#i-other'),INP={name:iN,by:iB,tel:iT};
function steps(){return ALL.filter(function(q){return !(q==='fee'&&st.ok===false)})}
function say(t){$('#msg').textContent=t||''}
function lack(q){if(q==='name'&&st.name.length<3)return 'اكتبوا اسم الطالب';if(q==='ok'&&st.ok===null)return 'اختاروا أحد الخيارين';if(q==='fee'){if(!st.fee)return 'اختاروا الرسوم';if(st.fee==='other'&&!(+st.other>0))return 'اكتبوا المبلغ'}
  if(q==='by'&&st.by.length<3)return 'اكتبوا اسم وليّ الأمر';if(q==='tel'&&!/^(05\d{8}|(00)?966\d{9}|\d{9,14})$/.test(st.tel))return st.tel?'رقم الجوال غير مكتمل':'اكتبوا رقم الجوال';if(q==='sig'&&sigLen()<.25)return 'بقي التوقيع';return ''}
function bar(){var L=steps(),i=L.indexOf(now);$('#pgt').textContent='الخطوة '+P.ar(i+1)+' من '+P.ar(L.length);$('#pgb').style.width=((i+1)/L.length*100).toFixed(1)+'%';var g=$('#pgr');g.setAttribute('aria-valuenow',i+1);g.setAttribute('aria-valuemax',L.length);
  bk.parentNode.classList.toggle('one',i===0);nx.textContent=now==='sig'?'عرض الورقة':'التالي'}
function show(q,back,focus){clearTimeout(hop);now=q;say('');ALL.forEach(function(x){var e=$('#f-'+x);e.classList.remove('miss','bk');e.classList.toggle('on',x===q);if(x===q&&back)e.classList.add('bk')});bar();look(q);if(q==='sig')psize();if(focus&&INP[q])INP[q].focus({preventScroll:true});else if(D.activeElement&&D.activeElement.blur&&/INPUT|TEXTAREA/.test(D.activeElement.tagName))D.activeElement.blur();
  if(!INP[q]||!focus)settle()}
function settle(){[60,460].forEach(function(t){setTimeout(place,t)})}
/* الورقة والخانة وزر التالي في شاشة واحدة */
function place(){var v=W.visualViewport,h=v?v.height:innerHeight,r=sec.getBoundingClientRect(),typ=sec.classList.contains('typing'),a=(typ?pv:$('#pgr')).getBoundingClientRect(),b=dn.getBoundingClientRect(),t=a.top-10;if(r.top>h*.6||r.bottom<h*.2)return;if(a.top>=6&&b.bottom<=h-6)return;if(!typ&&b.bottom-a.top>h-16)t=b.bottom-h+12;W.scrollTo({top:W.pageYOffset+t,behavior:still?'auto':'smooth'})}
function next(){var m=lack(now);if(m){say(m);var e=$('#f-'+now);e.classList.remove('miss');void e.offsetWidth;e.classList.add('miss');if(INP[now])INP[now].focus({preventScroll:true});else if(now==='fee'&&st.fee==='other')iO.focus({preventScroll:true});return}
  var L=steps(),i=L.indexOf(now);if(i<L.length-1)show(L[i+1],false,true);else finish()}
function prev(){var L=steps(),i=L.indexOf(now);if(i>0)show(L[i-1],true,false)}
dn.addEventListener('click',next);bk.addEventListener('click',prev);
function auto(){clearTimeout(hop);hop=setTimeout(next,still?200:850)}
/* لمس الورقة نفسها يملأ الخانة */
cv.addEventListener('click',function(e){var r=cv.getBoundingClientRect(),k=cur.w/r.width,x=cur.x+(e.clientX-r.left)*k,y=cur.y-r.height*k/2+(e.clientY-r.top)*k,p=34;function hit(b){return x>b[0]-p&&x<b[0]+b[2]+p&&y>b[1]-p/2&&y<b[1]+b[3]+p/2}if(now==='ok'){if(hit(BOX.yes))setOk(true);else if(hit(BOX.no))setOk(false)}else if(now==='fee'){for(var q in FEE)if(hit(FEE[q])){setFee(q);break}}else if(INP[now])INP[now].focus({preventScroll:true})});
function bind(el,key,fn){el.addEventListener('input',function(){st[key]=fn?fn(el.value):el.value.trim().replace(/\s+/g,' ');var b=$('#f-'+now);b.classList.remove('miss');say('');draw();keep()});el.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();next()}})}
bind(iN,'name');bind(iB,'by');bind(iT,'tel',function(v){return lat(v).replace(/\D/g,'').slice(0,14)});bind(iO,'other',function(v){return lat(v).replace(/\D/g,'').replace(/^0+/,'').slice(0,6)});
/* لوحة المفاتيح تفتح: تضيق المعاينة ليبقى كل شيء ظاهرًا */
var tch=W.matchMedia&&matchMedia('(pointer:coarse)').matches,ty=0;[iN,iB,iT,iO].forEach(function(i){i.addEventListener('focus',function(){clearTimeout(ty);if(goal!==now)look(now);if(tch){sec.classList.add('typing');setTimeout(place,380)}});i.addEventListener('blur',function(){ty=setTimeout(function(){sec.classList.remove('typing');settle()},140)})});if(W.visualViewport)visualViewport.addEventListener('resize',function(){if(sec.classList.contains('typing'))setTimeout(place,60)});
function radio(g,on){$$('.opt',g).forEach(function(o){var y=o.getAttribute('data-v')===on;o.setAttribute('aria-checked',y);o.tabIndex=(y||on===null)?0:-1})}
function setOk(v,q){st.ok=v;radio($('#f-ok'),v?'yes':'no');$('#f-ok').classList.remove('miss');say('');bar();draw();keep();if(!q)auto()}
function setFee(v,q){st.fee=v;radio($('#f-fee'),v);$('#w-other').hidden=v!=='other';$('#f-fee').classList.remove('miss');say('');draw();keep();if(q)return;if(v==='other'){clearTimeout(hop);iO.focus({preventScroll:true})}else auto()}
$$('#f-ok .opt').forEach(function(o){o.addEventListener('click',function(){setOk(o.getAttribute('data-v')==='yes')})});$$('#f-fee .opt').forEach(function(o){o.addEventListener('click',function(){setFee(o.getAttribute('data-v'))})});
$$('[role=radiogroup]').forEach(function(g){g.addEventListener('keydown',function(e){var L=$$('.opt',g),i=L.indexOf(D.activeElement);if(i<0)return;var d={ArrowLeft:1,ArrowDown:1,ArrowRight:-1,ArrowUp:-1}[e.key];if(d){e.preventDefault();L[(i+d+L.length)%L.length].focus()}})});
/* لوحة التوقيع */
var pad=$('#sig'),pc=pad.getContext('2d'),cs=null;
function psize(){var r=pad.getBoundingClientRect(),d=Math.min(3,W.devicePixelRatio||1),w=Math.round(r.width*d),h=Math.round(r.height*d);if(!w)return;if(pad.width!==w||pad.height!==h){pad.width=w;pad.height=h}pc.clearRect(0,0,pad.width,pad.height);P.ink(pc,st.sig,0,0,pad.width,pad.height)}
function pt(e){var r=pad.getBoundingClientRect();return [Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),Math.max(0,Math.min(1,(e.clientY-r.top)/r.height)),e.timeStamp||Date.now()]}
pad.addEventListener('pointerdown',function(e){if(e.button)return;e.preventDefault();try{pad.setPointerCapture(e.pointerId)}catch(x){}cs=[pt(e)];st.sig.push(cs);$('#sigh').style.display='none';$('#f-sig').classList.remove('miss');say('');psize()});
pad.addEventListener('pointermove',function(e){if(!cs)return;e.preventDefault();var L=e.getCoalescedEvents?e.getCoalescedEvents():[e];if(!L.length)L=[e];L.forEach(function(q){var p=pt(q),l=cs[cs.length-1];if(Math.abs(p[0]-l[0])+Math.abs(p[1]-l[1])>.0022)cs.push(p)});psize()});
function up(){if(cs){cs=null;draw();keep()}}pad.addEventListener('pointerup',up);pad.addEventListener('pointercancel',up);pad.addEventListener('touchstart',function(e){e.preventDefault()},{passive:false});
$('#clr').addEventListener('click',function(){st.sig=[];cs=null;$('#sigh').style.display='';psize();draw();keep()});
function sigLen(){var n=0;st.sig.forEach(function(s){for(var i=1;i<s.length;i++)n+=Math.abs(s[i][0]-s[i-1][0])+Math.abs(s[i][1]-s[i-1][1])});return n}
/* ما كُتب يبقى على الجهاز نفسه إن أُغلقت الصفحة */
var kt=0;function keep(){clearTimeout(kt);kt=setTimeout(function(){try{sessionStorage.setItem('hail48-w',JSON.stringify(st))}catch(e){}},350)}
(function(){var s=null;try{s=JSON.parse(sessionStorage.getItem('hail48-w')||'null')}catch(e){}if(s){['name','by','tel','other'].forEach(function(k){if(s[k])st[k]=s[k]});iN.value=st.name;iB.value=st.by;iT.value=st.tel;iO.value=st.other;if(s.ok===true||s.ok===false)setOk(s.ok,true);if(s.fee)setFee(s.fee,true);if(s.sig&&s.sig.length){st.sig=s.sig;$('#sigh').style.display='none'}
  var L=steps(),q=null;L.forEach(function(x){if(!q&&lack(x))q=x});q=q||'sig';if(q!=='name'){now=q;ALL.forEach(function(x){$('#f-'+x).classList.toggle('on',x===q)})}}bar();cur=aim('full');goal='full'})();
/* أول ظهور: الورقة كاملة، ثم تقترب من أول خانة */
if('IntersectionObserver' in W)new IntersectionObserver(function(es,o){if(es.some(function(x){return x.intersectionRatio>.6})){o.disconnect();setTimeout(function(){if(goal==='full'&&!(UI.ov&&UI.ov.classList.contains('on')))look(now)},1300)}},{threshold:[.6]}).observe(cv);
/* الورقة تامة: تُعرض كاملة، وملفها جاهز للإرسال */
var OUT=null,nt=$('#nt'),snd=$('#snd'),CAN=P.canShare(),HOW=CAN?'الورقة جاهزة. اضغطوا الإرسال، ثم اختاروا واتساب، ثم محادثة المشرف.':'تُحفظ الورقة في الجهاز وتُفتح محادثة المشرف، فأرفقوها فيها.';
function finish(){var L=steps(),b=null;L.forEach(function(q){if(!b&&lack(q))b=q});if(b){show(b,true,false);setTimeout(next,60);return}
  say('');look('full');st.day=Date.now();nx.textContent='لحظة';P.fonts().then(function(){return P.make(img,st)}).then(function(o){bar();OUT=o;OUT.name=P.file(st);OUT.file=null;try{OUT.file=new File([o.pdf],OUT.name+'.pdf',{type:'application/pdf'})}catch(e){}UI.img.onload=function(){UI.fit(false)};UI.img.src=o.url;UI.img.alt='ورقة الموافقة بعد تعبئتها وتوقيعها';nt.textContent=HOW;UI.open('m-pp','ورقة الموافقة');setTimeout(function(){UI.fit(false)},60)})}
function chat(){return 'https://wa.me/'+WA+'?text='+encodeURIComponent('السلام عليكم ورحمة الله وبركاته\nأنا '+st.by+'، وليّ أمر الطالب '+st.name+'.\n'+P.say(st)+'\nومرفق ورقة الموافقة موقّعة.')}
function byHand(){P.save(OUT.pdf,OUT.name+'.pdf');nt.textContent='حُفظت الورقة في الجهاز. أرفقوها في محادثة المشرف من علامة المشبك.';setTimeout(function(){var w=W.open(chat(),'_blank');if(!w)location.href=chat()},700)}
snd.addEventListener('click',function(){if(!OUT)return;if(!CAN||!OUT.file){byHand();return}
  navigator.share({files:[OUT.file]}).then(function(){nt.textContent='شكر الله لكم. إن لم تصل الورقة إلى المشرف، فاضغطوا الإرسال مرة أخرى.'}).catch(function(e){if(e&&e.name==='AbortError')nt.textContent='لم تُرسل الورقة بعد. اضغطوا الإرسال متى شئتم.';else{CAN=false;nt.textContent='اضغطوا الإرسال مرة أخرى: تُحفظ الورقة وتُفتح محادثة المشرف.'}})});
$('#sav').addEventListener('click',function(){if(!OUT)return;P.save(OUT.pdf,OUT.name+'.pdf');nt.textContent='حُفظت نسخة في الجهاز.'});
$('#edt').addEventListener('click',function(){UI.close();show('name',true,false)});
$('#pvx').addEventListener('click',function(){P.fonts().then(function(){return P.make(img,st)}).then(function(o){UI.show(o.url,'ورقة الموافقة','m-ph',1.17)})});
function resize(){if(goal==='full')cur=aim('full');draw();psize()}W.addEventListener('resize',resize);if(D.fonts&&D.fonts.ready)D.fonts.ready.then(resize);resize();
W.__hail={st:st,now:function(){return now},lack:lack,look:look,draw:draw,setOk:setOk,setFee:setFee,next:next,out:function(){return OUT},chat:chat};
})();
