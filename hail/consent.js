/* تعبئة ورقة الموافقة وتوقيعها وإرسالها */
(function(){'use strict';
var D=document,W=window,$=function(s,r){return (r||D).querySelector(s)},$$=function(s,r){return Array.prototype.slice.call((r||D).querySelectorAll(s))},P=W.Paper,UI=W.__ui,F=P.F,cv=$('#paper');if(!cv)return;
var WA='966591143086',still=UI.still,BOX=P.BOX,FEE=P.FEE,lat=P.lat;
var st={name:'',ok:null,fee:null,other:'',tel:'',by:'',sig:[]},img=new Image(),ready=false;img.onload=function(){ready=true;draw()};
if('IntersectionObserver' in W)new IntersectionObserver(function(es,o){if(es[0].isIntersecting){o.disconnect();img.src=cv.getAttribute('data-form')}},{rootMargin:'2200px 0px'}).observe(cv);else img.src=cv.getAttribute('data-form');
/* المعاينة تقترب من الخانة التي تُملأ */
var ctx=cv.getContext('2d'),AS=374/297,V={full:{x:0,y:-.03*F.h,w:F.h*AS*1.06},name:{x:560,y:300,w:1500},ok:{x:830,y:1500,w:1230},fee:{x:1010,y:1320,w:1050},tel:{x:60,y:1500,w:1200},by:{x:60,y:1640,w:1200},sig:{x:60,y:1560,w:1200}};V.full.x=(F.w-V.full.w)/2;
var cur=Object.assign({},V.full),goal=V.full,anim=0;
function size(){var r=cv.getBoundingClientRect(),d=Math.min(3,W.devicePixelRatio||1),w=Math.round(r.width*d),h=Math.round(r.height*d);if(w&&(cv.width!==w||cv.height!==h)){cv.width=w;cv.height=h}}
function draw(){size();var k=cv.width/cur.w;ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#0a1129';ctx.fillRect(0,0,cv.width,cv.height);ctx.setTransform(k,0,0,k,-cur.x*k,-cur.y*k);if(ready)P.paint(ctx,img,st)}
function look(n){goal=V[n];if(still){cur=Object.assign({},goal);draw();return}var a=Object.assign({},cur),t0=0,id=++anim;requestAnimationFrame(function step(t){if(!t0)t0=t;if(id!==anim)return;var p=Math.min(1,(t-t0)/520),e=1-Math.pow(1-p,3);['x','y','w'].forEach(function(q){cur[q]=a[q]+(goal[q]-a[q])*e});draw();if(p<1)requestAnimationFrame(step)})}
cv.addEventListener('click',function(e){var r=cv.getBoundingClientRect(),k=cur.w/r.width,x=cur.x+(e.clientX-r.left)*k,y=cur.y+(e.clientY-r.top)*k,p=34;function hit(b){return x>b[0]-p&&x<b[0]+b[2]+p&&y>b[1]-p/2&&y<b[1]+b[3]+p/2}
  if(cur.w>1700){if(y<700){look('name');iN.focus({preventScroll:true})}else if(y>1700)look('ok');else if(y>1500)look('fee');return}
  if(hit(BOX.yes))setOk(true);else if(hit(BOX.no))setOk(false);else for(var q in FEE)if(hit(FEE[q])){setFee(q);break}});
function clean(id){var e=$(id);if(e)e.classList.remove('miss');say('')}function say(t){$('#msg').textContent=t}
var iN=$('#i-name'),iB=$('#i-by'),iT=$('#i-tel'),iO=$('#i-other');
function bind(el,key,view,fn){el.addEventListener('focus',function(){look(view)});el.addEventListener('input',function(){st[key]=fn?fn(el.value):el.value.trim().replace(/\s+/g,' ');clean('#f-'+key);draw();keep()})}
[iN,iB].forEach(function(t){t.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();t.blur()}})});
bind(iN,'name','name');bind(iB,'by','by');bind(iT,'tel','tel',function(v){return lat(v).replace(/\D/g,'').slice(0,14)});bind(iO,'other','fee',function(v){return lat(v).replace(/\D/g,'').replace(/^0+/,'').slice(0,6)});
function radio(g,on){$$('.opt',g).forEach(function(o){var y=o.getAttribute('data-v')===on;o.setAttribute('aria-checked',y);o.tabIndex=(y||on===null)?0:-1})}
function setOk(v){st.ok=v;radio($('#f-ok'),v?'yes':'no');$('#f-fee').style.display=v?'':'none';clean('#f-ok');look('ok');keep()}
function setFee(v,q){st.fee=v;radio($('#f-fee'),v);$('#w-other').hidden=v!=='other';clean('#f-fee');look('fee');if(v==='other'&&!q)iO.focus({preventScroll:true});keep()}
$$('#f-ok .opt').forEach(function(o){o.addEventListener('click',function(){setOk(o.getAttribute('data-v')==='yes')})});$$('#f-fee .opt').forEach(function(o){o.addEventListener('click',function(){setFee(o.getAttribute('data-v'))})});
$$('[role=radiogroup]').forEach(function(g){g.addEventListener('keydown',function(e){var L=$$('.opt',g),i=L.indexOf(D.activeElement);if(i<0)return;var d={ArrowLeft:1,ArrowDown:1,ArrowRight:-1,ArrowUp:-1}[e.key];if(d){e.preventDefault();var n=L[(i+d+L.length)%L.length];n.focus();n.click()}})});
/* لوحة التوقيع */
var pad=$('#sig'),pc=pad.getContext('2d'),cs=null;
function psize(){var r=pad.getBoundingClientRect(),d=Math.min(3,W.devicePixelRatio||1),w=Math.round(r.width*d),h=Math.round(r.height*d);if(w&&(pad.width!==w||pad.height!==h)){pad.width=w;pad.height=h}pc.clearRect(0,0,pad.width,pad.height);P.ink(pc,st.sig,0,0,pad.width,pad.height)}
function pt(e){var r=pad.getBoundingClientRect();return [Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),Math.max(0,Math.min(1,(e.clientY-r.top)/r.height)),e.timeStamp||Date.now()]}
pad.addEventListener('pointerdown',function(e){if(e.button)return;e.preventDefault();if(D.activeElement&&D.activeElement.blur)D.activeElement.blur();try{pad.setPointerCapture(e.pointerId)}catch(x){}cs=[pt(e)];st.sig.push(cs);$('#sigh').style.display='none';clean('#f-sig');if(goal!==V.sig)look('sig');psize()});
pad.addEventListener('pointermove',function(e){if(!cs)return;e.preventDefault();var L=e.getCoalescedEvents?e.getCoalescedEvents():[e];if(!L.length)L=[e];L.forEach(function(q){var p=pt(q),l=cs[cs.length-1];if(Math.abs(p[0]-l[0])+Math.abs(p[1]-l[1])>.0022)cs.push(p)});psize()});
function up(){if(cs){cs=null;draw();keep()}}pad.addEventListener('pointerup',up);pad.addEventListener('pointercancel',up);pad.addEventListener('touchstart',function(e){e.preventDefault()},{passive:false});
$('#clr').addEventListener('click',function(){st.sig=[];cs=null;$('#sigh').style.display='';psize();draw();keep()});
function sigLen(){var n=0;st.sig.forEach(function(s){for(var i=1;i<s.length;i++)n+=Math.abs(s[i][0]-s[i-1][0])+Math.abs(s[i][1]-s[i-1][1])});return n}
/* ما كُتب يبقى محفوظًا على الجهاز نفسه إن أُغلقت الصفحة */
var kt=0;function keep(){clearTimeout(kt);kt=setTimeout(function(){try{sessionStorage.setItem('hail48-w',JSON.stringify(st))}catch(e){}},350)}
(function(){var s=null;try{s=JSON.parse(sessionStorage.getItem('hail48-w')||'null')}catch(e){}if(!s)return;['name','by','tel','other'].forEach(function(k){if(s[k])st[k]=s[k]});iN.value=st.name;iB.value=st.by;iT.value=st.tel;iO.value=st.other;if(s.ok===true||s.ok===false)setOk(s.ok);if(s.fee)setFee(s.fee,true);if(s.sig&&s.sig.length){st.sig=s.sig;$('#sigh').style.display='none'}cur=Object.assign({},V.full);anim++;goal=V.full})();
/* المراجعة ثم الإرسال */
function check(){var m=[];if(st.name.length<3)m.push(['#f-name','بقي اسم الطالب','name']);if(st.ok===null)m.push(['#f-ok','بقي اختيار الموافقة أو عدمها','ok']);if(st.ok&&!st.fee)m.push(['#f-fee','بقي اختيار الرسوم','fee']);else if(st.ok&&st.fee==='other'&&!(+st.other>0))m.push(['#f-fee','بقي كتابة المبلغ','fee']);
  if(st.by.length<3)m.push(['#f-by','بقي اسم وليّ الأمر','by']);if(!/^(05\d{8}|(00)?966\d{9}|\d{9,14})$/.test(st.tel))m.push(['#f-tel','رقم التواصل غير مكتمل','tel']);if(sigLen()<.25)m.push(['#f-sig','بقي التوقيع','sig']);return m}
function base(){var b=D.documentElement.getAttribute('data-base')||'';if(/^https?:/.test(location.protocol))b=location.href.split(/[?#]/)[0].replace(/[^\/]*$/,'');return b}
function link(){return base()+'w/#'+P.encode(st)}
function msg(){return 'السلام عليكم ورحمة الله وبركاته\nأنا '+st.by+'، وليّ أمر الطالب '+st.name+'.\n'+P.say(st)+'\nرقم التواصل: '+P.ar(st.tel)+'\n\nورقة الموافقة موقّعةً:\n'+link()}
var OUT=null,nt=$('#nt'),HINT=nt?nt.textContent:'';
$('#done').addEventListener('click',function(){var m=check();$$('.miss').forEach(function(e){e.classList.remove('miss')});
  if(m.length){m.forEach(function(q){$(q[0]).classList.add('miss')});say(m[0][1]);look(m[0][2]);$(m[0][0]).scrollIntoView({block:'center',behavior:still?'auto':'smooth'});return}
  say('');look('full');st.day=Date.now();P.fonts().then(function(){return P.make(img,st)}).then(function(o){OUT=o;OUT.name=P.file(st);UI.img.onload=function(){UI.fit(false)};UI.img.src=o.url;UI.img.alt='ورقة الموافقة بعد تعبئتها وتوقيعها';$('#wa').href='https://wa.me/'+WA+'?text='+encodeURIComponent(msg());
    $('#shr').style.display=P.canShare()?'':'none';$('#shr').parentNode.style.gridTemplateColumns=P.canShare()?'':'1fr';nt.textContent=HINT;UI.open('m-pp','الورقة جاهزة');setTimeout(function(){UI.fit(false)},60)})});
$('#wa').addEventListener('click',function(){setTimeout(function(){nt.textContent='يبقى الضغط على زر الإرسال في واتساب. شكر الله لكم.'},600)});
$('#sav').addEventListener('click',function(){P.save(OUT.pdf,OUT.name+'.pdf');nt.textContent='حُفظت الورقة على الجهاز.'});
$('#shr').addEventListener('click',function(){navigator.share({files:[new File([OUT.pdf],OUT.name+'.pdf',{type:'application/pdf'})]}).catch(function(){})});
$('#pvx').addEventListener('click',function(){P.fonts().then(function(){return P.make(img,st)}).then(function(o){UI.show(o.url,'ورقة الموافقة','m-ph',1.17)})});
function resize(){draw();psize()}W.addEventListener('resize',resize);if(D.fonts&&D.fonts.ready)D.fonts.ready.then(resize);resize();
W.__hail={st:st,check:check,look:look,draw:draw,setOk:setOk,setFee:setFee,link:link,msg:msg};
})();
