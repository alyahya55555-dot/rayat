/* ورقة موافقة وليّ الأمر: رسمها، وضغطها في رابط، وإخراجها PDF */
(function(){'use strict';
var P=window.Paper={F:{w:2068,h:2924},PEN:'#1c3f93'},F=P.F,PEN=P.PEN,AR='٠١٢٣٤٥٦٧٨٩';
P.ar=function(s){return String(s).replace(/[0-9]/g,function(d){return AR[+d]})};
P.lat=function(s){return String(s).replace(/[٠-٩]/g,function(d){return AR.indexOf(d)}).replace(/[۰-۹]/g,function(d){return '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)})};
P.fee=function(s){return s.fee==='other'?P.ar(s.other)+' ريال':P.ar(s.fee)+' ريال'};
P.hijri=function(d){try{return new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-arab',{day:'numeric',month:'long',year:'numeric'}).format(d).replace(/\s*هـ\s*$/,'')+'هـ'}catch(e){return P.ar(d.getDate()+'/'+(d.getMonth()+1)+'/'+d.getFullYear())}};
function txt(c,s,x,y,px,o){o=o||{};c.direction=o.ltr?'ltr':'rtl';c.textAlign='right';c.textBaseline='alphabetic';do{c.font=(o.wt||500)+' '+px+'px TS';px-=2}while(o.max&&c.measureText(s).width>o.max&&px>20);c.fillText(s,x,y)}
/* أثر القلم: يرقّ مع السرعة */
P.ink=function(c,sig,X,Y,W,H){c.save();c.strokeStyle=PEN;c.fillStyle=PEN;c.lineCap='round';c.lineJoin='round';var B=W*.0098;
  sig.forEach(function(s){if(s.length===1){c.beginPath();c.arc(X+s[0][0]*W,Y+s[0][1]*H,B*.75,0,7);c.fill();return}
    var lw=B;for(var i=1;i<s.length;i++){var p=s[i-1],q=s[i],dx=(q[0]-p[0])*W,dy=(q[1]-p[1])*H,v=Math.sqrt(dx*dx+dy*dy)/W/Math.max(4,q[2]-p[2])*1000,t=B*Math.max(.42,Math.min(1.28,1.32-v*.42));lw+=(t-lw)*.35;
      var m0=i>1?[(s[i-2][0]+p[0])/2,(s[i-2][1]+p[1])/2]:p,m1=[(p[0]+q[0])/2,(p[1]+q[1])/2];
      c.lineWidth=lw;c.beginPath();c.moveTo(X+m0[0]*W,Y+m0[1]*H);c.quadraticCurveTo(X+p[0]*W,Y+p[1]*H,X+m1[0]*W,Y+m1[1]*H);if(i===s.length-1)c.lineTo(X+q[0]*W,Y+q[1]*H);c.stroke()}});c.restore()};
var BOX=P.BOX={yes:[1337,1764,99,84],no:[1334,1858,99,84]},FEE=P.FEE={'389':[1776,1586,182,92],'500':[1586,1586,154,92],other:[1384,1586,168,92]};
P.paint=function(c,img,s){
  c.drawImage(img,0,0,F.w,F.h);c.fillStyle=PEN;c.strokeStyle=PEN;c.lineCap='round';c.lineJoin='round';
  if(s.name)txt(c,s.name,1466,538,52,{max:600,wt:700});
  if(s.ok!==null){var b=s.ok?BOX.yes:BOX.no;c.lineWidth=10;c.beginPath();c.moveTo(b[0]+b[2]*.20,b[1]+b[3]*.52);c.quadraticCurveTo(b[0]+b[2]*.36,b[1]+b[3]*.66,b[0]+b[2]*.42,b[1]+b[3]*.86);c.quadraticCurveTo(b[0]+b[2]*.60,b[1]+b[3]*.36,b[0]+b[2]*1.06,b[1]-b[3]*.12);c.stroke()}
  if(s.fee&&s.ok!==false){var f=FEE[s.fee];c.lineWidth=6;c.beginPath();c.ellipse(f[0]+f[2]/2,f[1]+f[3]/2+4,f[2]/2+6,f[3]/2-2,-.03,.35,Math.PI*2+.12);c.stroke();
    if(s.fee==='other'&&s.other)txt(c,P.ar(s.other)+' ريال',1362,1654,48,{max:400,wt:700})}
  if(s.tel)txt(c,P.ar(s.tel),706,1822,50,{ltr:true,wt:700});
  if(s.sig.length){var B=[9,9,-9,-9];s.sig.forEach(function(t){t.forEach(function(p){B[0]=Math.min(B[0],p[0]);B[1]=Math.min(B[1],p[1]);B[2]=Math.max(B[2],p[0]);B[3]=Math.max(B[3],p[1])})});
    var sw=606,sh=sw/2.3375,z=Math.min(1.45,(sw-24)/Math.max(1,(B[2]-B[0])*sw),(247-20)/Math.max(1,(B[3]-B[1])*sh)),W2=sw*z,H2=sh*z;P.ink(c,s.sig,178+sw/2-(B[0]+B[2])/2*W2,1846+247/2-(B[1]+B[3])/2*H2,W2,H2)}
  if(s.by)txt(c,'ولي الأمر: '+s.by,790,2166,44,{max:640,wt:500});
  if(s.sig.length)txt(c,P.hijri(s.day?new Date(s.day):new Date()),790,2228,40,{max:640,wt:500})};
P.canvas=function(img,s,w){var c=document.createElement('canvas');c.width=w||1654;c.height=Math.round(c.width*F.h/F.w);var x=c.getContext('2d');x.scale(c.width/F.w,c.width/F.w);P.paint(x,img,s);return c};
function bytes(b){return new Promise(function(r){if(b.arrayBuffer)b.arrayBuffer().then(function(a){r(new Uint8Array(a))});else{var f=new FileReader();f.onload=function(){r(new Uint8Array(f.result))};f.readAsArrayBuffer(b)}})}
P.make=function(img,s){var c=P.canvas(img,s);return new Promise(function(res){c.toBlob(function(b){bytes(b).then(function(j){res({jpg:b,url:URL.createObjectURL(b),pdf:new Blob([P.pdf([{j:j,w:c.width,h:c.height}])],{type:'application/pdf'}),j:j,w:c.width,h:c.height})})},'image/jpeg',.9)})};
P.pdf=function(pg){var e=new TextEncoder(),O=[],o=[0],n=0,N=pg.length;function a(b){if(typeof b==='string')b=e.encode(b);O.push(b);n+=b.length}function ob(i,s){o[i]=n;a(i+' 0 obj\n'+s)}
  a('%PDF-1.4\n');a(new Uint8Array([37,226,227,207,211,10]));ob(1,'<</Type/Catalog/Pages 2 0 R>>\nendobj\n');ob(2,'<</Type/Pages/Kids['+pg.map(function(_,i){return (3+i*3)+' 0 R'}).join(' ')+']/Count '+N+'>>\nendobj\n');
  pg.forEach(function(p,i){var k=3+i*3,s='q 595.28 0 0 841.89 0 0 cm /I Do Q';ob(k,'<</Type/Page/Parent 2 0 R/MediaBox[0 0 595.28 841.89]/Resources<</XObject<</I '+(k+1)+' 0 R>>>>/Contents '+(k+2)+' 0 R>>\nendobj\n');
    ob(k+1,'<</Type/XObject/Subtype/Image/Width '+p.w+'/Height '+p.h+'/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length '+p.j.length+'>>\nstream\n');a(p.j);a('\nendstream\nendobj\n');ob(k+2,'<</Length '+s.length+'>>\nstream\n'+s+'\nendstream\nendobj\n')});
  var T=3+N*3,x=n;a('xref\n0 '+T+'\n0000000000 65535 f \n');for(var i=1;i<T;i++)a(('0000000000'+o[i]).slice(-10)+' 00000 n \n');a('trailer\n<</Size '+T+'/Root 1 0 R>>\nstartxref\n'+x+'\n%%EOF');
  var r=new Uint8Array(n),q=0;O.forEach(function(b){r.set(b,q);q+=b.length});return r};
/* ضغط الورقة في رابط: الحروف بستّ خانات، والتوقيع بفروق النقاط */
var TB='ءآأؤإئابةتثجحخدذرزسشصضطظعغـفقكلمنهوىي ًٌٍَُِّْ.-0123456789',D0=Date.UTC(2026,11,1),XS=1023,YS=511;
function Wr(){this.b=[];this.c=0;this.n=0}Wr.prototype.p=function(v,k){while(k--){this.c=this.c<<1|(v>>>k&1);if(++this.n===8){this.b.push(this.c);this.c=this.n=0}}};Wr.prototype.end=function(){while(this.n)this.p(0,1);return this.b};
function Rd(b){this.b=b;this.i=0}Rd.prototype.g=function(k){var v=0;while(k--){var q=this.b[this.i>>3];if(q===undefined)throw 0;v=v<<1|(q>>(7-(this.i&7))&1);this.i++}return v};
function wt(w,s){s=Array.from(s).slice(0,63);w.p(s.length,6);s.forEach(function(ch){var i=TB.indexOf(ch);if(i<0||i>62){w.p(63,6);w.p(ch.charCodeAt(0),16)}else w.p(i,6)})}
function rt(r){var n=r.g(6),s='';while(n--){var i=r.g(6);s+=i===63?String.fromCharCode(r.g(16)):TB[i]}return s}
function rdp(p,e){if(p.length<3)return p.slice();var a=p[0],b=p[p.length-1],x=b[0]-a[0],y=b[1]-a[1],L=Math.hypot(x,y)||1e-9,m=0,k=0;for(var i=1;i<p.length-1;i++){var d=L<1e-6?Math.hypot(p[i][0]-a[0],p[i][1]-a[1]):Math.abs(x*(p[i][1]-a[1])-y*(p[i][0]-a[0]))/L;if(d>m){m=d;k=i}}return m<e?[a,b]:rdp(p.slice(0,k+1),e).slice(0,-1).concat(rdp(p.slice(k),e))}
P.encode=function(s){var w=new Wr(),fee={'389':0,'500':1,other:2}[s.fee]||0,t=String(s.tel||'').replace(/\D/g,'').slice(0,15);w.p(1,3);w.p(s.ok?1:0,1);w.p(s.ok?fee:3,2);if(s.ok&&fee===2)w.p(Math.min(999999,+s.other||0),20);
  w.p(t.length,4);t.split('').forEach(function(d){w.p(+d,4)});w.p(Math.max(0,Math.min(4095,Math.floor(((s.day||Date.now())-D0)/864e5))),12);wt(w,s.name);wt(w,s.by);
  var S=[];s.sig.slice(0,31).forEach(function(k){var q=rdp(k.map(function(p){return [p[0]*XS,p[1]*YS]}),2.1).map(function(p){return [Math.round(p[0]),Math.round(p[1])]});while(q.length){S.push(q.slice(0,255));q=q.length>255?q.slice(254):[]}});
  S=S.slice(0,31);w.p(S.length,5);S.forEach(function(q){w.p(q.length,8);var l=null;q.forEach(function(p){if(l){var x=p[0]-l[0],y=p[1]-l[1],m=Math.max(Math.abs(x),Math.abs(y));if(m<16){w.p(0,1);w.p(x+16,5);w.p(y+16,5)}else if(m<128){w.p(2,2);w.p(x+128,8);w.p(y+128,8)}else{w.p(3,2);w.p(p[0],10);w.p(p[1],9)}}else{w.p(p[0],10);w.p(p[1],9)}l=p})});
  return btoa(String.fromCharCode.apply(null,w.end())).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
/* القلم بعد الفك: نقاط ناعمة، وسرعة من الانعطاف */
function smooth(q){if(q.length<2)return [[q[0][0],q[0][1],0]];var o=[],t=0,i,k;for(i=0;i<q.length-1;i++){var a=q[Math.max(0,i-1)],b=q[i],c=q[i+1],d=q[Math.min(q.length-1,i+2)],L=Math.hypot(c[0]-b[0],(c[1]-b[1])*.43),n=Math.max(1,Math.min(14,Math.round(L/.014))),T=.5;
    for(k=0;k<n;k++){var u=k/n,u2=u*u,u3=u2*u,f=function(j){var m1=(c[j]-a[j])*T,m2=(d[j]-b[j])*T;return (2*u3-3*u2+1)*b[j]+(u3-2*u2+u)*m1+(-2*u3+3*u2)*c[j]+(u3-u2)*m2},x=f(0),y=f(1),l=o[o.length-1];if(l){var ds=Math.hypot(x-l[0],(y-l[1])*.43);t+=ds*1000/(.55+Math.min(1.25,L*5.5)*Math.sin(Math.PI*(.15+.7*u)))}o.push([x,y,t])}}
  var z=q[q.length-1];o.push([z[0],z[1],t+16]);return o}
P.decode=function(c){try{c=c.replace(/-/g,'+').replace(/_/g,'/').replace(/[^A-Za-z0-9+\/]/g,'');var b=atob(c+'==='.slice((c.length+3)%4)),r=new Rd(Array.prototype.map.call(b,function(x){return x.charCodeAt(0)})),s={sig:[]};if(r.g(3)!==1)return null;s.ok=!!r.g(1);var f=r.g(2);s.fee=s.ok?['389','500','other'][f]||null:null;s.other=s.ok&&f===2?String(r.g(20)):'';var n=r.g(4);s.tel='';while(n--)s.tel+=r.g(4);s.day=D0+r.g(12)*864e5+36e5*9;s.name=rt(r);s.by=rt(r);
  var k=r.g(5);while(k--){n=r.g(8);var q=[],l=null;while(n--){if(!l)l=[r.g(10),r.g(9)];else if(!r.g(1))l=[l[0]+r.g(5)-16,l[1]+r.g(5)-16];else if(!r.g(1))l=[l[0]+r.g(8)-128,l[1]+r.g(8)-128];else l=[r.g(10),r.g(9)];q.push([l[0]/XS,l[1]/YS])}s.sig.push(smooth(q))}return s.name?s:null}catch(e){return null}};
P.say=function(s){return s.ok?'أوافق على مشاركته في رحلة حايل من ٢ إلى ٦ شعبان ١٤٤٨هـ.\nالرسوم: '+P.fee(s)+'.':'أعتذر عن مشاركته في رحلة حايل من ٢ إلى ٦ شعبان ١٤٤٨هـ.'};
P.file=function(s){return s.name.replace(/[^\u0621-\u064Aa-zA-Z0-9 ]/g,'').replace(/\s+/g,' ').trim()+' - موافقة ولي الأمر - رحلة حايل'};
P.save=function(blob,name){var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.rel='noopener';document.body.appendChild(a);a.click();setTimeout(function(){a.remove();URL.revokeObjectURL(a.href)},60000)};
P.canShare=function(){try{return !!(navigator.share&&navigator.canShare&&navigator.canShare({files:[new File([new Uint8Array(8)],'a.pdf',{type:'application/pdf'})]}))}catch(e){return false}};
P.fonts=function(){return document.fonts&&document.fonts.load?Promise.all([document.fonts.load('700 40px TS','أ٣'),document.fonts.load('500 40px TS','أ٣')]):Promise.resolve()};
})();
