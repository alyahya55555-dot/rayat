/* ضيف السفرة: يلوح نوره، ثم ظله، ثم يسكن كل شيء لحظة، ثم يظهر فجأة */
(function(){'use strict';var D=document,W=window,s=D.querySelector('.sheet.dhab');if(!s)return;var UI=W.__ui||{},game=s.getAttribute('data-fog')==='game',host=s.querySelector('.dst'),c=s.querySelector('.fog'),met=false,end=false,F=null,tm=[],P=-1,ST=0,ts=0,HD=null,hs=false;
  function buzz(v){if(navigator.vibrate)try{navigator.vibrate(v)}catch(e){}}
  function stage(n){if(n<=ST||met)return;ST=n;ts=Date.now();s.classList.add('s1');if(n>1)s.classList.add('s2');if(F&&F.tone)F.tone(n>1?.80:.95);buzz(n>1?[12,70,12]:10)}
  /* يسكن النور لحظة، ثم يظهر */
  function hush(){if(hs||met)return;hs=true;s.classList.add('hush');setTimeout(function(){F.finish()},620)}
  function meet(){if(met)return;met=true;tm.forEach(clearTimeout);s.classList.add('met');if(W.__dhabBurst&&P<.4)W.__dhabBurst();if(s.__paint)s.__paint();buzz([16,40,30]);if(HD)setTimeout(HD.free,1700)}
  if(!UI.still&&W.Fog&&'IntersectionObserver' in W)F=W.Fog(c,{host:host,need:0,gy:.47,cover:1,decay:game?.085:.02,r:game?.135:.17,open:.8,ghost:false,clear:meet,work:function(q){if(!game||met||hs)return;var n=Date.now()-ts;if(ST===0){if(q>1.3)stage(1)}else if(ST===1){if(q>3.8&&n>2400)stage(2)}else if(q>6.8&&n>2700)hush()},rest:function(){end=true;F.play(false);c.style.visibility='hidden'}});
  if(!F){c.style.display='none';meet();return}
  function auto(a,b,d,e){tm.forEach(clearTimeout);tm=[setTimeout(function(){stage(1)},a),setTimeout(function(){stage(2)},b),setTimeout(hush,d)]}
  new IntersectionObserver(function(es){es.forEach(function(x){var v=x.isIntersecting&&x.intersectionRatio>.04;if(!end)F.play(v);if(!game&&!met&&!hs){if(x.intersectionRatio>.72)auto(1500,3500,5900);else tm.forEach(clearTimeout)}})},{threshold:[0,.05,.3,.75,.95]}).observe(host);
  W.__dhab=function(p){P=p;if(!met&&p>(game?.62:.30)){if(game){c.style.opacity=Math.max(0,1-(p-.42)/.2)}else F.finish()}if(game&&!met)c.style.opacity=p<.42?1:Math.max(0,1-(p-.42)/.2)};
  if(game&&W.__hold)HD=W.__hold(s,{idle:16000,busy:24000,auto:function(){auto(0,ST>1?0:1900,ST>1?1600:4200)}});
  if(game&&W.__teach)W.__teach(host,s,{dur:1700,every:5200,wait:900,path:function(p){return [.78-.56*p,.37+Math.sin(p*6.2)*.03]},move:function(x,y){F.rub(x,y/.74)},ok:function(){return !met}});
  W.__dhayf={fog:function(){return F},met:function(){return met},stage:function(){return ST},finish:function(){F.finish()}}})();
