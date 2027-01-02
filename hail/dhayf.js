/* ضيف السفرة: يحجبه الضباب، ثم ينقشع عنه فجأة */
(function(){'use strict';var D=document,W=window,s=D.querySelector('.sheet.dhab');if(!s)return;var UI=W.__ui||{},game=s.getAttribute('data-fog')==='game',host=s.querySelector('.dst'),c=s.querySelector('.fog'),met=false,end=false,F=null,tm=0,P=-1;
  function meet(){if(met)return;met=true;clearTimeout(tm);s.classList.add('met');if(W.__dhabBurst&&P<.4)W.__dhabBurst();if(s.__paint)s.__paint();if(navigator.vibrate)try{navigator.vibrate([10,40,18])}catch(e){}}
  if(!UI.still&&W.Fog&&'IntersectionObserver' in W)F=W.Fog(c,{host:host,need:game?.13:.10,gy:.47,cover:1,decay:game?.05:.02,r:.17,open:.85,ghost:false,clear:meet,rest:function(){end=true;F.play(false);c.style.visibility='hidden'}});
  if(!F){c.style.display='none';meet();return}
  new IntersectionObserver(function(es){es.forEach(function(x){var v=x.isIntersecting&&x.intersectionRatio>.04;if(!end)F.play(v);if(!game&&!met){clearTimeout(tm);if(x.intersectionRatio>.72)tm=setTimeout(function(){F.finish()},1500)}})},{threshold:[0,.05,.3,.75,.95]}).observe(host);
  W.__dhab=function(p){P=p;if(!met&&p>(game?.62:.30)){if(game){c.style.opacity=Math.max(0,1-(p-.42)/.2)}else F.finish()}if(game&&!met)c.style.opacity=p<.42?1:Math.max(0,1-(p-.42)/.2)};
  if(game&&W.__teach)W.__teach(host,s,{dur:1700,every:6200,wait:1100,path:function(p){return [.78-.56*p,.37+Math.sin(p*6.2)*.03]},move:function(x,y){F.rub(x,y/.74)},ok:function(){return !met}});
  W.__dhayf={fog:function(){return F},met:function(){return met},finish:function(){F.finish()}}})();
