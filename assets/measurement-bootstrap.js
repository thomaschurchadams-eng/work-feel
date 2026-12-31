// Reuse the existing CUAI tag only on its production host. No private/test page views.
(function (root) {
  'use strict';
  const measurement = 'G-RF6EFK06G5';
  let internal = root.navigator.webdriver === true || root.CUAIInternalTraffic === true ||
    root.navigator.globalPrivacyControl === true || root['ga-disable-' + measurement] === true;
  try { internal ||= root.localStorage.getItem('cuai_internal_traffic') === 'true'; } catch { /* other guards remain */ }
  if (internal || !['creditunionainews.com', 'www.creditunionainews.com'].includes(root.location.hostname)) return;
  if (root.CUAIMeasurementConfigured) return;
  root.CUAIMeasurementConfigured = true;
  root.dataLayer = root.dataLayer || [];
  root.gtag = root.gtag || function () { root.dataLayer.push(arguments); };
  root.gtag('js', new Date());
  const tags = document.currentScript && document.currentScript.dataset;
  if (tags && tags.publication === 'money') {
    const params = { content_group: 'CUAI Money' };
    if (tags.primaryTopic) params.primary_topic = tags.primaryTopic;
    root.gtag('config', measurement, params);
  } else if (tags && tags.publication === 'local-directory') {
    root.gtag('config', measurement, { content_group: 'CUAI Local directory' });
  } else {
    root.gtag('config', measurement);
  }
  if (tags && tags.existingGoogleTag === 'true') return;
  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurement;
  document.head.appendChild(script);
})(window);
// CUAI reader signals v1. Append once to the existing first-party analytics bundle.
(function (w,d) {
  'use strict';
  var id='G-RF6EFK06G5', host=w.location.hostname, path=w.location.pathname;
  var main=host==='creditunionainews.com'||host==='www.creditunionainews.com';
  var city=/^(atlanta|dfw|portland)\.creditunionainews\.com$/.exec(host);
  if ((!main&&!city)||!d.addEventListener||w.__cuaiRead1) return;
  function blocked(){
    try {
      return w.navigator.webdriver||w.navigator.globalPrivacyControl||w.CUAIInternalTraffic||
        w['ga-disable-'+id]||w.localStorage.getItem('cuai_internal_traffic')==='true'||
        /bot\b|crawler|spider|headless|lighthouse|pagespeed|prerender|facebookexternalhit/i.test(w.navigator.userAgent)||
        w.location.pathname!==path||w.top!==w;
    } catch(e){return true}
  }
  function init(){
    if(blocked()||w.__cuaiRead1)return;
    var money=main&&/^\/money\//.test(path);
    var el=d.querySelector(city?'[data-cuai-story-body]':money?'article.reading':'.article-body');
    if(!el||(!city&&!money&&/^\/local(\/|$)/.test(path)))return;
    w.__cuaiRead1=true;
    var ms=0,previous=null,lastInput=-1,first=-1,gesture=false,visibleSent=false,strongSent=false;
    var initial=w.scrollY,progress=false,paused=false;
    function onScreen(){
      var r=el.getBoundingClientRect();
      return r.width>0&&r.height>0&&r.right>0&&r.left<w.innerWidth&&
        Math.min(w.innerHeight,r.bottom)-Math.max(0,r.top)>=Math.min(80,r.height);
    }
    function ready(){
      return !paused&&d.visibilityState==='visible'&&d.hasFocus()&&el.isConnected&&onScreen();
    }
    function input(e){
      if(!e.isTrusted||!ready()||blocked())return;
      if(e.type==='keydown'&&(e.repeat||!['PageDown','PageUp','ArrowDown','ArrowUp',' ','End','Home'].includes(e.key)))return;
      lastInput=w.performance.now();
      if(first<0)first=lastInput;
      if(lastInput-first>=2000)gesture=true;
    }
    var events=['wheel','touchstart','pointerdown','keydown'];
    function reset(){previous=null}
    function hide(){paused=true;reset()}
    function show(){paused=false;reset()}
    function scroll(){
      if(lastInput>=0&&w.performance.now()-lastInput<2000&&Math.abs(w.scrollY-initial)>=80)progress=true;
    }
    function stop(){
      w.clearInterval(timer);
      events.forEach(function(n){w.removeEventListener(n,input)});
      w.removeEventListener('scroll',scroll);
      w.removeEventListener('blur',reset);
      w.removeEventListener('pagehide',hide);
      w.removeEventListener('pageshow',show);
      d.removeEventListener('visibilitychange',reset);
    }
    function emit(name){
      w.gtag('event',name,{send_to:id,publication:city?city[1]:money?'money':'news',reader_version:'1'});
    }
    function tick(){
      try {
        if(blocked()||!el.isConnected){stop();return}
        if(!ready()){reset();return}
        var now=w.performance.now();
        if(previous!==null&&now-previous<=1500)ms+=Math.max(0,now-previous);
        previous=now;
        if(ms<30000||typeof w.gtag!=='function')return;
        if(!visibleSent){visibleSent=true;emit('cuai_read_30')}
        if(!strongSent&&gesture&&progress&&now-lastInput<=30000){
          strongSent=true;stop();emit('cuai_interactive_30');
        }
      } catch(e){stop()}
    }
    events.forEach(function(n){w.addEventListener(n,input,{passive:true})});
    w.addEventListener('scroll',scroll,{passive:true});
    w.addEventListener('blur',reset);
    w.addEventListener('pagehide',hide);
    w.addEventListener('pageshow',show);
    d.addEventListener('visibilitychange',reset);
    var timer=w.setInterval(tick,500);
    tick();
  }
  if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',init,{once:true});
  else init();
})(window,document);
