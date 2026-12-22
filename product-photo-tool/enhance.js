/* Sahaay enhance.js — additive UX layer. Does not change calculator IDs or logic. */
(function(){
"use strict";
var ICONS={
 'emi-calculator.html':['ic-emerald','<path d="M4 20V9l8-5 8 5v11"/><path d="M9 20v-6h6v6"/>'],
 'sip-calculator.html':['ic-sky','<path d="M4 19h16"/><path d="M5 15l4-5 4 3 6-8"/><path d="M15 5h4v4"/>'],
 'income-tax-calculator.html':['ic-violet','<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h6"/>'],
 'salary-calculator.html':['ic-teal','<rect x="3" y="7" width="18" height="12" rx="3"/><path d="M16 13h.01"/><path d="M3 10h18"/>'],
 'fd-rd-calculator.html':['ic-navy','<path d="M4 21h16M5 21V10m5 11V10m4 11V10m5 11V10"/><path d="M3 10l9-6 9 6z"/>'],
 'gst-calculator.html':['ic-amber','<path d="M6 3h12v18l-2-1.5L14 21l-2-1.5L10 21l-2-1.5L6 21z"/><path d="M9 8h6M9 12h6"/>'],
 'percentage-calculator.html':['ic-rose','<circle cx="7" cy="7" r="3"/><circle cx="17" cy="17" r="3"/><path d="M19 5L5 19"/>'],
 'fuel-cost-calculator.html':['ic-amber','<path d="M5 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16"/><path d="M3 21h14"/><path d="M15 9l3 3v5a2 2 0 0 0 4 0V9l-3-3"/><path d="M8 7h4v4H8z"/>'],
 'bmi-calculator.html':['ic-rose','<path d="M12 20s-7-4.5-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.5-9 9-9 9z"/>'],
 'age-calculator.html':['ic-indigo','<rect x="4" y="5" width="16" height="16" rx="3"/><path d="M4 10h16M8 3v4M16 3v4"/>'],
 'tools.html':['ic-violet','<path d="M14 7a4 4 0 0 1 5.6-3.7L16 6.9l2.1 2.1 3.6-3.6A4 4 0 0 1 18 11l-8.5 8.5a2.1 2.1 0 0 1-3-3L15 8"/>'],
 'calculators.html':['ic-emerald','<rect x="5" y="3" width="14" height="18" rx="3"/><path d="M8 7h8"/><circle cx="8.5" cy="12" r=".6"/><circle cx="12" cy="12" r=".6"/><circle cx="15.5" cy="12" r=".6"/><circle cx="8.5" cy="16" r=".6"/><circle cx="12" cy="16" r=".6"/><circle cx="15.5" cy="16" r=".6"/>']
};
function iconFor(href){
  var key=(href||'').split('/').pop().split('#')[0];
  var m=ICONS[key]; if(!m) return '';
  return '<span class="icon-chip '+m[0]+'" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+m[1]+'</svg></span>';
}
/* Icon chips on tool/grid cards */
document.querySelectorAll('.tool-grid a, .grid .card').forEach(function(el){
  if(el.querySelector('.icon-chip'))return;
  var a=el.tagName==='A'?el:el.querySelector('a[href]');
  var html=a?iconFor(a.getAttribute('href')):'';
  if(html) el.insertAdjacentHTML('afterbegin',html);
});
function parseNum(t){var n=parseFloat(String(t).replace(/[^0-9.\-]/g,''));return isNaN(n)?null:n;}
function statsData(stats){
  return Array.prototype.map.call(stats.querySelectorAll('.stat'),function(s){
    var b=s.querySelector('b'),sp=s.querySelector('span');
    return {value:b?parseNum(b.textContent):null,label:sp?sp.textContent.trim():''};
  }).filter(function(x){return x.value!==null&&x.value>0;});
}
var COLORS=['#2CC79F','#1E9BE0','#F2A93B','#E85D8A'];
function breakdown(stats,host){
  var data=statsData(stats); if(data.length<2)return;
  /* Prefer a pair that sums to a third (principal+interest=total etc.), else first two */
  var pair=null;
  for(var i=0;i<data.length&&!pair;i++)for(var j=i+1;j<data.length;j++)for(var k=0;k<data.length;k++){
    if(k!==i&&k!==j&&Math.abs(data[i].value+data[j].value-data[k].value)<Math.max(2,data[k].value*0.01)){pair=[data[i],data[j]];break;}
  }
  if(!pair)pair=data.slice(0,2);
  var total=pair[0].value+pair[1].value; if(total<=0)return;
  var pct=Math.round(pair[0].value/total*100);
  var old=host.querySelector('.donut-wrap,.bar-wrap'); if(old)old.remove();
  var wrap=document.createElement('div');wrap.className='donut-wrap';
  wrap.innerHTML='<div class="donut" role="img" aria-label="'+pair[0].label+' '+pct+' percent, '+pair[1].label+' '+(100-pct)+' percent" style="background:conic-gradient('+COLORS[0]+' 0 '+pct+'%,'+COLORS[1]+' '+pct+'% 100%)"></div>'+
   '<div class="legend"><div><i style="background:'+COLORS[0]+'"></i>'+pair[0].label+' · '+pct+'%</div><div><i style="background:'+COLORS[1]+'"></i>'+pair[1].label+' · '+(100-pct)+'%</div></div>';
  host.appendChild(wrap);
}
/* Calculator pages: inputs + stats inside a card -> two-column, sliders, sticky results */
var calcCard=null;
document.querySelectorAll('.card').forEach(function(c){
  if(!calcCard&&c.querySelector('.stats')&&c.querySelector('input:not([type=hidden]),textarea,select'))calcCard=c;
});
if(calcCard){
  var stats=calcCard.querySelector('.stats');
  var note=calcCard.querySelector('#note,.note,#verdict,#summary,#results');
  var layout=document.createElement('div');layout.className='calc-layout';
  var left=document.createElement('div');left.className='calc-inputs';
  var right=document.createElement('div');right.className='calc-results';
  Array.prototype.slice.call(calcCard.childNodes).forEach(function(n){
    if(n===stats||n===note)right.appendChild(n);else left.appendChild(n);
  });
  layout.appendChild(left);layout.appendChild(right);
  calcCard.appendChild(layout);calcCard.style.padding='26px';
  /* Sliders synced with number inputs (additive; original listeners still fire) */
  left.querySelectorAll('input[type=number]').forEach(function(inp){
    var v=parseFloat(inp.value); if(isNaN(v)||v<=0)return;
    var label=(inp.id||'')+' '+(left.querySelector('label[for="'+inp.id+'"]')||{}).textContent;
    var min,max,step;
    if(/rate|%|percent/i.test(label)){min=0;max=Math.max(20,v*1.6);step=0.1;}
    else if(/year|tenure|age/i.test(label)){min=1;max=Math.max(30,v*2);step=1;}
    else if(v>=10000){min=Math.round(v*0.1);max=v*3;step=Math.max(1000,Math.round(v/100/1000)*1000);}
    else{min=0;max=v*3;step=Math.max(1,Math.round(v/50));}
    var r=document.createElement('input');
    r.type='range';r.min=min;r.max=max;r.step=step;r.value=v;
    r.setAttribute('aria-label','Adjust '+(label.trim()||'value'));
    inp.insertAdjacentElement('afterend',r);
    function fill(){var p=(r.value-r.min)/(r.max-r.min)*100;r.style.setProperty('--fill',p+'%');}
    fill();
    r.addEventListener('input',function(){inp.value=r.value;fill();inp.dispatchEvent(new Event('input',{bubbles:true}));});
    inp.addEventListener('input',function(){var nv=parseFloat(inp.value);if(!isNaN(nv)){r.value=Math.min(max,Math.max(min,nv));fill();}});
  });
  if(stats.id==='out')breakdown(stats,right);
  var last='';
  new MutationObserver(function(){
    var t=stats.textContent; if(t===last)return; last=t;
    if(stats.id==='out')breakdown(stats,right);
    var first=stats.querySelector('.stat'); if(first){first.classList.remove('pop');void first.offsetWidth;first.classList.add('pop');}
  }).observe(stats,{childList:true,subtree:true});
}else{
  /* Long-tail / answer pages: stats without inputs -> answer hero */
  document.querySelectorAll('.stats').forEach(function(stats){
    if(stats.closest('.hero,.calc-results'))return;
    var wrap=document.createElement('div');wrap.className='answer-hero';
    stats.parentNode.insertBefore(wrap,stats);wrap.appendChild(stats);
    breakdown(stats,wrap);
  });
}
/* Homepage finder: filter tool cards / jump on enter */
var finder=document.getElementById('toolFinder');
if(finder){
  var cards=Array.prototype.slice.call(document.querySelectorAll('.hero .tool-grid a'));
  finder.addEventListener('input',function(){
    var q=finder.value.trim().toLowerCase();
    cards.forEach(function(c){c.style.display=(!q||c.textContent.toLowerCase().indexOf(q)>-1)?'':'none';});
  });
  finder.addEventListener('keydown',function(e){
    if(e.key==='Enter'){var first=cards.filter(function(c){return c.style.display!=='none';})[0];if(first)location.href=first.getAttribute('href');}
  });
}
})();

/* Dynamic, live-feeling layer (real data only) */
(function(){
"use strict";
/* Live date + financial year */
var now=new Date(), months=['January','February','March','April','May','June','July','August','September','October','November','December'];
var fyStart=now.getMonth()>=3?now.getFullYear():now.getFullYear()-1;
document.querySelectorAll('[data-live-date]').forEach(function(el){
  el.textContent=now.getDate()+' '+months[now.getMonth()]+' '+now.getFullYear()+' · FY '+fyStart+'-'+String(fyStart+1).slice(2);
});
/* Rotating popular queries */
var rot=document.querySelector('[data-rotator]');
if(rot&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  var items=rot.getAttribute('data-rotator').split('|'),i=0;
  setInterval(function(){i=(i+1)%items.length;rot.style.opacity=0;setTimeout(function(){rot.textContent=items[i];rot.style.opacity=1;},220);},3400);
  rot.style.transition='opacity .22s';
}
/* Animated counters */
var counters=document.querySelectorAll('[data-count]');
if('IntersectionObserver' in window&&counters.length){
  var io=new IntersectionObserver(function(es){es.forEach(function(e){
    if(!e.isIntersecting)return;io.unobserve(e.target);
    var end=parseFloat(e.target.getAttribute('data-count')),t0=null;
    function step(t){if(!t0)t0=t;var p=Math.min(1,(t-t0)/900);e.target.textContent=Math.round(end*(1-Math.pow(1-p,3)));if(p<1)requestAnimationFrame(step);}
    requestAnimationFrame(step);
  });},{threshold:.4});
  counters.forEach(function(c){io.observe(c);});
}
/* Scroll reveals */
var secs=document.querySelectorAll('.section');
if('IntersectionObserver' in window&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  var io2=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io2.unobserve(e.target);}});},{threshold:.08});
  secs.forEach(function(s){s.classList.add('reveal');io2.observe(s);});
}
/* Hero mini EMI calculator */
var amt=document.getElementById('mcAmount'),rate=document.getElementById('mcRate'),yrs=document.getElementById('mcYears');
if(amt&&rate&&yrs){
  var fmt=function(n){return '₹'+Math.round(n).toLocaleString('en-IN');};
  function calc(){
    var P=+amt.value,r=+rate.value/1200,n=+yrs.value*12;
    var emi=r>0?P*r*Math.pow(1+r,n)/(Math.pow(1+r,n)-1):P/n;
    document.getElementById('mcAmountVal').textContent=fmt(P);
    document.getElementById('mcRateVal').textContent=(+rate.value).toFixed(1)+'%';
    document.getElementById('mcYearsVal').textContent=yrs.value+' years';
    document.getElementById('mcEmi').textContent=fmt(emi);
    document.getElementById('mcInterest').textContent='Total interest '+fmt(emi*n-P)+' over '+yrs.value+' years';
    [amt,rate,yrs].forEach(function(s){s.style.setProperty('--fill',((s.value-s.min)/(s.max-s.min)*100)+'%');});
  }
  [amt,rate,yrs].forEach(function(s){s.addEventListener('input',calc);});
  calc();
}

/* 3D tilt on cards (pointer devices only, reduced-motion respected) */
if(matchMedia('(hover:hover) and (prefers-reduced-motion: no-preference)').matches){
  document.querySelectorAll('.tool-grid a, .grid .card').forEach(function(card){
    card.addEventListener('pointermove',function(e){
      var r=card.getBoundingClientRect();
      var x=(e.clientX-r.left)/r.width-.5, y=(e.clientY-r.top)/r.height-.5;
      card.style.transform='perspective(800px) rotateX('+(-y*7).toFixed(2)+'deg) rotateY('+(x*9).toFixed(2)+'deg) translateY(-4px)';
    });
    card.addEventListener('pointerleave',function(){card.style.transform='';});
  });
  /* Parallax-lite: hero mini-calculator drifts a few px on scroll */
  var mc=document.querySelector('.mini-calc'), ticking=false;
  if(mc){addEventListener('scroll',function(){
    if(ticking)return; ticking=true;
    requestAnimationFrame(function(){
      var y=Math.min(18,scrollY*0.04);
      mc.style.translate='0 '+y.toFixed(1)+'px'; ticking=false;
    });
  },{passive:true});}
}
})();
