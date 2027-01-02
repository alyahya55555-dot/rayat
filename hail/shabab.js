/* ملف الطلاب: الغلاف، والعدّ، وما تحت الضباب، والبطاقة */
(function(){'use strict';
var D=document,W=window,$=function(s,r){return (r||D).querySelector(s)},$$=function(s,r){return Array.prototype.slice.call((r||D).querySelectorAll(s))},UI=W.__ui,AR='٠١٢٣٤٥٦٧٨٩',ar=function(s){return String(s).replace(/[0-9]/g,function(d){return AR[+d]})},still=UI.still;
function seen(el,f,th){if(!('IntersectionObserver' in W)){f(true);return}new IntersectionObserver(function(es){es.forEach(function(x){f(x.isIntersecting&&x.intersectionRatio>=(th||.05))})},{threshold:[0,.05,.3,.6]}).observe(el)}
/* الغلاف */
(function(){var g=$('#gate'),c=$('#fg0');if(!c||still)return;var F=W.Fog(c,{host:g,ghost:false,need:.30,gy:.50,cover:.96,decay:.045,r:.16,clear:function(){if(navigator.vibrate)try{navigator.vibrate(12)}catch(e){}},rest:function(){F.play(false)}});if(!F)return;if(W.__teach)W.__teach(g,g,{dur:1900,every:6400,wait:1000,path:function(p){return [.80-.60*p,.50+Math.sin(p*6.2)*.03]},move:function(x,y){F.rub(x,y)},any:false});seen(g,function(on){if(!(F.state()[1]&&F.state()[2]>=1))F.play(on)})})();
/* الباقي على فجر الأحد ٢ شعبان، وفجر الرياض ٥:١٧ */
(function(){var c=$('#cd');if(!c)return;var T=Date.parse('2027-01-10T05:17:00+03:00'),Z=Date.parse('2027-01-15T00:00:00+03:00'),B={};$$('b',c).forEach(function(b){B[b.getAttribute('data-c')]=b});
  function two(n){return ar(n<10?'0'+n:n)}
  function pl(k,n,o,f,m){var e=B[k].parentNode.lastChild;e.textContent=n>=3&&n<=10?f:n>10?m:o}
  function tick(){var n=Date.now(),d=Math.max(0,Math.floor((T-n)/1000));if(n>=T){c.className='cd web-only now';c.innerHTML='<p>'+(n<Z?'الرحلة جارية، في حفظ الله.':'تقبّل الله منكم.')+'</p>';return}B.d.textContent=ar(Math.floor(d/86400));B.h.textContent=two(Math.floor(d%86400/3600));B.m.textContent=two(Math.floor(d%3600/60));B.s.textContent=two(d%60);pl('d',Math.floor(d/86400),'يوم','أيام','يومًا');pl('h',Math.floor(d%86400/3600),'ساعة','ساعات','ساعة');pl('m',Math.floor(d%3600/60),'دقيقة','دقائق','دقيقة');pl('s',d%60,'ثانية','ثوانٍ','ثانية');setTimeout(tick,1000-n%1000+8)}tick()})();
/* تحت الضباب */
(function(){var k=$('#kf');if(!k)return;var f=$$('figure',k),c=$$('.kc',k),b=$$('.kn button'),box=k.parentNode,nm=$('.kn'),n=$('#kn'),cur=0,got={},F=null;try{got=JSON.parse(sessionStorage.getItem('hail48-k')||'{}')}catch(e){}
  function nw(){box.style.setProperty('--nw',nm.offsetHeight+'px')}nw();W.addEventListener('resize',nw);if(D.fonts&&D.fonts.ready)D.fonts.ready.then(nw);
  function count(){var q=0;f.forEach(function(x,i){var on=!!got[x.getAttribute('data-k')];if(on){q++;b[i].classList.remove('mist-n');b[i].removeAttribute('aria-label')}});var z=box.querySelector('.swh .lb');z.textContent=q?ar(q)+' من '+ar(f.length):ar(f.length)+' مواضع';return q}
  function open(){var key=f[cur].getAttribute('data-k'),nw1=!got[key];got[key]=1;try{sessionStorage.setItem('hail48-k',JSON.stringify(got))}catch(e){}c[cur].classList.add('open');k.classList.add('open');var q=count();if(nw1&&navigator.vibrate)try{navigator.vibrate(12)}catch(e){}if(nw1&&q===f.length)setTimeout(function(){W.__toast('انقشع الضباب كله')},1400)}
  function go(i){cur=(i+f.length)%f.length;f.forEach(function(x,j){x.classList.toggle('on',j===cur)});c.forEach(function(x,j){x.classList.toggle('on',j===cur);x.classList.remove('open')});b.forEach(function(x,j){x.setAttribute('aria-current',j===cur)});k.classList.remove('open');[cur,cur+1].forEach(function(j){var im=f[j%f.length]&&$('img',f[j%f.length]);if(im)im.loading='eager'});
    var on=!!got[f[cur].getAttribute('data-k')];if(F){F.reset(on);F.play(vis)}if(on||!F)open()}
  var vis=false;F=still?null:W.Fog($('.fog',k),{host:k,ghost:false,need:.33,gy:.40,decay:.05,r:.15,clear:open,rest:function(){F.play(false)}});
  seen(k,function(on){vis=on;if(F&&!(F.state()[1]&&F.state()[2]>=1))F.play(on)});
  b.forEach(function(x,i){x.addEventListener('click',function(){go(i)})});$('#kx').addEventListener('click',function(){var i,t;for(i=1;i<=f.length;i++){t=(cur+i)%f.length;if(!got[f[t].getAttribute('data-k')]){go(t);return}}go(cur+1)});
  if(F&&W.__teach)W.__teach(k,box,{dur:1800,every:6000,wait:1000,path:function(p){return [.80-.60*p,.40+Math.sin(p*6.2)*.03]},move:function(x,y){F.rub(x,Math.min(1,y*k.clientHeight/Math.max(1,$('.fog',k).clientHeight)))}});
  count();go(0);W.__kashf={go:go,fog:function(){return F},got:function(){return got}}})();
/* الضغط المطوّل يخفّف الضباب */
$$('.mist').forEach(function(m){var t=0;function off(){clearTimeout(t);m.classList.remove('soft')}m.addEventListener('pointerdown',function(){clearTimeout(t);t=setTimeout(function(){m.classList.add('soft');if(navigator.vibrate)try{navigator.vibrate(8)}catch(e){}},260)});['pointerup','pointercancel','pointerleave'].forEach(function(n){m.addEventListener(n,off)});m.addEventListener('contextmenu',function(e){e.preventDefault()})});
/* البطاقة */
(function(){var c=$('#bc');if(!c)return;var x=c.getContext('2d'),I={},need=4,name='',inp=$('#bn'),w=c.width,h=c.height;
  function load(k,u){var i=new Image();i.onload=function(){I[k]=i;draw()};i.src=u}
  function t(s,y,px,f,col,max){x.direction='rtl';x.textAlign='center';x.fillStyle=col;do{x.font=f+' '+px+'px '+(f==='900'?'TD':'TS');px-=3}while(max&&x.measureText(s).width>max&&px>30);x.fillText(s,w/2,y)}
  function draw(){x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,w,h);x.save();x.beginPath();var r=46;x.moveTo(r,0);x.arcTo(w,0,w,h,r);x.arcTo(w,h,0,h,r);x.arcTo(0,h,0,0,r);x.arcTo(0,0,w,0,r);x.closePath();x.clip();x.fillStyle='#0a1128';x.fillRect(0,0,w,h);if(I.bg)x.drawImage(I.bg,0,0,w,h);
    if(I.a&&I.b){var ha=78,wa=I.a.naturalWidth*ha/I.a.naturalHeight,wb=I.b.naturalWidth*ha/I.b.naturalHeight,g=34,X=(w-wa-wb-g*2)/2;x.drawImage(I.b,X,66,wb,ha);x.fillStyle='rgba(246,234,211,.5)';x.fillRect(X+wb+g-1,76,2,58);x.drawImage(I.a,X+wb+g*2,66,wa,ha)}
    if(I.logo){var lw=560,lh=I.logo.naturalHeight*lw/I.logo.naturalWidth;if(lh>470){lh=470;lw=I.logo.naturalWidth*lh/I.logo.naturalHeight}x.shadowColor='rgba(6,8,24,.6)';x.shadowBlur=34;x.drawImage(I.logo,(w-lw)/2,205,lw,lh);x.shadowBlur=0}
    t('رفيق الرحلة',1006,42,'700','#f4d79a');t(name||'الاسم',1124,104,'900',name?'#fff4dd':'rgba(255,244,221,.34)',900);
    /* الطريق من الرياض إلى حايل */
    var y=1262,a=w-150,b=150;x.lineCap='round';var lg=x.createLinearGradient(b,0,a,0);lg.addColorStop(0,'#fff0cf');lg.addColorStop(1,'rgba(232,185,104,.55)');x.strokeStyle=lg;x.lineWidth=3;x.beginPath();x.moveTo(a,y);x.bezierCurveTo(w*.64,y-64,w*.38,y+52,b,y);x.stroke();x.fillStyle='#e8b968';x.beginPath();x.arc(a,y,9,0,7);x.fill();
    var rg=x.createRadialGradient(b,y,0,b,y,60);rg.addColorStop(0,'rgba(255,214,140,.85)');rg.addColorStop(1,'rgba(255,190,100,0)');x.fillStyle=rg;x.beginPath();x.arc(b,y,60,0,7);x.fill();x.fillStyle='#fff0cf';x.beginPath();x.arc(b,y,13,0,7);x.fill();
    x.textAlign='right';x.font='700 38px TS';x.fillStyle='#f6ead3';x.fillText('الرياض',a+20,y+72);x.textAlign='left';x.fillText('حايل',b-20,y+72);x.textAlign='center';x.fillStyle='#f4d79a';x.font='700 38px TS';x.fillText('٦٣٣ كم',w/2,y+72);
    x.strokeStyle='rgba(232,185,104,.42)';x.lineWidth=2;x.beginPath();x.moveTo(150,1400);x.lineTo(w-150,1400);x.stroke();t('من الأحد ٢ إلى الخميس ٦ شعبان ١٤٤٨هـ',1476,42,'700','#f6ead3',820);
    x.restore();x.strokeStyle='rgba(232,185,104,.55)';x.lineWidth=3;x.beginPath();r=36;x.moveTo(20+r,20);x.arcTo(w-20,20,w-20,h-20,r);x.arcTo(w-20,h-20,20,h-20,r);x.arcTo(20,h-20,20,20,r);x.arcTo(20,20,w-20,20,r);x.closePath();x.stroke()}
  seen(c,function(on){if(on&&!I._){I._=1;load('bg',c.getAttribute('data-bg'));load('logo',c.getAttribute('data-logo'));load('a',c.getAttribute('data-a'));load('b',c.getAttribute('data-b'))}},0);
  (D.fonts&&D.fonts.load?Promise.all([D.fonts.load('900 60px TD','أ'),D.fonts.load('700 40px TS','أ')]):Promise.resolve()).then(draw);draw();
  inp.addEventListener('input',function(){name=inp.value.replace(/\s+/g,' ').trim();draw()});inp.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();inp.blur()}});
  function blob(f){if(!name){inp.focus();W.__toast('بقي كتابة الاسم');return}c.toBlob(function(b){f(b)},'image/png')}
  var can=false;try{can=!!(navigator.canShare&&navigator.canShare({files:[new File([new Uint8Array(4)],'a.png',{type:'image/png'})]}))}catch(e){}if(!can){$('#bh').style.display='none';$('.row2').style.gridTemplateColumns='1fr'}
  $('#bs').addEventListener('click',function(){blob(function(b){var a=D.createElement('a');a.href=URL.createObjectURL(b);a.download='بطاقة رحلة حايل.png';D.body.appendChild(a);a.click();setTimeout(function(){a.remove()},3000)})});
  $('#bh').addEventListener('click',function(){blob(function(b){navigator.share({files:[new File([b],'بطاقة رحلة حايل.png',{type:'image/png'})]}).catch(function(){})})});W.__card={draw:draw}})();
})();
