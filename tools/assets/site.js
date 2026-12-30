(() => {
  'use strict';
  const $ = (s,root=document) => root.querySelector(s);
  const all = (s,root=document) => [...root.querySelectorAll(s)];
  const en = document.documentElement.lang === 'en';
  const langPref = new URLSearchParams(location.search).get('lang');
  if ((langPref==='en'&&!en)||(langPref==='zh-CN'&&en)) {
    location.replace($('.lang').href+location.hash);return;
  }
  const t = (z,e) => en?e:z;
  const viewer=$('#viewer');
  function zoom(expand){
    const button=$('[data-act=zoom]',viewer);
    $('img',button).classList.toggle('enlarged',expand);
    button.setAttribute('aria-label',expand?t('缩小图片','Zoom out'):t('放大图片','Zoom in'));
    viewer.scrollTop=0;$('.zoom',viewer).scrollTo(0,0);
  }
  const nav = $('#nav'), burger=$('.burger'), search=$('#search'), input=$('input',search), demo=$('#demo');
  const visual=$('.visual'), motion=$('.motion'), svg=$('.machine');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let paused=reduce.matches, out=false, slide=0;
  function animate(){
    if(!svg) return;
    const idle=paused || reduce.matches || out || document.hidden || !!$('dialog[open]');
    visual.classList.toggle('paused',idle);
    if(idle){svg.pauseAnimations?.(); svg.removeAttribute('style')}
    else svg.unpauseAnimations?.();
    motion.setAttribute('aria-label',paused?t('播放动画','Play animation'):t('暂停动画','Pause animation'));
  }
  if(visual){
    reduce.addEventListener('change',()=>{paused=reduce.matches;animate()});
    if('IntersectionObserver' in window)new IntersectionObserver(([v])=>{out=!v.isIntersecting;animate()}).observe(visual);
    document.addEventListener('visibilitychange',animate);
    visual.addEventListener('pointermove',e=>{
      if(e.pointerType!=='mouse'||visual.classList.contains('paused'))return;
      const b=visual.getBoundingClientRect();
      svg.style.setProperty('--ry',((e.clientX-b.left)/b.width-.5)*6+'deg');
      svg.style.setProperty('--rx',((e.clientY-b.top)/b.height-.5)*-5+'deg');
    });
    visual.addEventListener('pointerleave',()=>svg.removeAttribute('style'));
    animate();
  }
  function menu(show=false){
    burger.setAttribute('aria-expanded',String(show));nav.classList.toggle('open',show)
  }
  function openModal(id,trigger){
    const dialog=$('#'+id);
    if(!dialog?.showModal)return;
    trigger?.focus({preventScroll:true});
    menu();
    if(dialog===search){input.value='';results()}
    if(dialog===demo)setSlide(0);
    if(dialog===viewer)zoom(false);
    dialog.showModal();dialog.scrollTop=0;animate();
    if(dialog===search)input.focus();
  }
  function results(){
    const query=input.value.trim().toLowerCase(), results=$('#results'), q=query.split(/\s+/);
    let rows=[...(window.directory||[]),...(window.toolDirectory||[]),...(window.chapters||[])].filter(row=>q.every(term=>row.join(' ').toLowerCase().includes(term)));
    if(!query)rows=rows.slice(0,8);
    else rows.sort((a,b)=>Number(b[1].toLowerCase()===query)-Number(a[1].toLowerCase()===query));
    $('#resultCount').textContent=!query?t('常用页面','Popular pages'):rows.length?t('找到 '+rows.length+' 个结果',rows.length+' results'):t('未找到匹配项。试试「投屏」或「Wi-Fi」。','No matches. Try “cast” or “Wi-Fi”.');
    results.replaceChildren();
    for(const [href,name,desc] of rows){
      const a=document.createElement('a'), title=document.createElement('strong'), sub=document.createElement('small');
      a.href=href;title.textContent=name;sub.textContent=desc;a.append(title,sub);results.append(a);
    }
    results.scrollTop=0;
  }
  input.addEventListener('input',results);
  input.addEventListener('keydown',e=>{
    if(e.isComposing)return;
    if(e.key==='Enter')$('#results a')?.click();
    if(e.key==='ArrowDown'){e.preventDefault();$('#results a')?.focus()}
  });
  $('#results').addEventListener('keydown',e=>{
    if(!['ArrowDown','ArrowUp'].includes(e.key))return;
    e.preventDefault();
    if(e.key==='ArrowDown')e.target.nextElementSibling?.focus();
    else (e.target.previousElementSibling||input).focus();
  });
  function setSlide(n){
    const slides=all('[data-slide]',demo);slide=Math.min(slides.length-1,Math.max(0,n));
    slides.forEach((s,i)=>s.hidden=i!==slide);
    $('.stepper span',demo).textContent=(slide+1)+' / '+slides.length;
    $('[data-act=prev]',demo).disabled=!slide;
    const next=$('[data-act=next]',demo);
    next.firstChild.nodeValue=slide===3?t('完成','Done'):t('下一步','Next');
  }
  function calculate(panel){
    const controls=all('input',panel), output=$('output',panel);
    const values=controls.map(el=>el.valueAsNumber),[a,b]=values;
    const format=n=>Number(n.toFixed(5)).toString();
    let message='';
    if(!controls.every(el=>el.validity.valid))message=t('请检查输入范围和数值。','Check all values and their ranges.');
    else if(panel.dataset.kind==='rooms'){
      const median=nums=>nums.sort((x,y)=>x-y)[1];
      const near=median(values.slice(0,3)), far=median(values.slice(3));
      message='A '+format(near)+' Mbps · B '+format(far)+' Mbps';
      if(near>0)message+=' · B / A '+format(far/near*100)+'%';
    }
    else if(panel.dataset.kind==='loss') message=b>a?t('未回应不能超过请求总数。','Misses cannot exceed attempts.'):format(b/a*100)+'%';
    else if(panel.dataset.kind==='speed') message=format(a/8)+' MB/s　·　'+format(a*1e6/8/1048576)+' MiB/s';
    else {
      const [min,mid,max]=values.sort((x,y)=>x-y);
      message=t('中位数 ','Median ')+format(mid)+' ms　·　'+t('极差 ','Range ')+format(max-min)+' ms';
    }
    output.textContent=message;
  }
  for(const panel of all('.calculator')){
    calculate(panel);
    panel.addEventListener('input',()=>calculate(panel));
    $('[data-act=restore]',panel).addEventListener('click',()=>{
      for(const el of all('input',panel))el.value=el.defaultValue;
      calculate(panel);
    });
  }
  for(const dialog of all('dialog')){
    dialog.addEventListener('close',animate);
    dialog.addEventListener('click',e=>{
      const link=e.target.closest('a[href]');
      if(link){
        dialog.close();
        if(link.hash && link.href===location.href)locate();
      }
      if(e.target!==dialog)return;
      const b=dialog.getBoundingClientRect();
      if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close()
    });
  }
  document.addEventListener('click',e=>{
    const a=e.target.closest('a,button');
    if(!e.target.closest('.burger,#nav')||e.target.closest('#nav a'))menu();
    if(!a)return;
    if(a.classList.contains('get')&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&$('#download').showModal){e.preventDefault();openModal('download',a)}
    if(a.dataset.view&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&$('#viewer')?.showModal){
      e.preventDefault();
      const img=$('#viewer img');
      viewer.classList.toggle('wide',a.classList.contains('screenwide'));
      img.src=a.href;img.alt=$('img',a).alt;
      $('#viewer p').textContent=img.alt;
      openModal('viewer',a);
    }
    if(a.dataset.tour){
      all('[data-tour]').forEach(el=>el.setAttribute('aria-pressed',String(a===el)));
      all('[data-pane]').forEach(el=>el.hidden=el.dataset.pane!==a.dataset.tour);
    }
    if(a.dataset.issue){
      $('.issues').hidden=true;
      all('[data-answer]').forEach(el=>el.hidden=el.dataset.answer!==a.dataset.issue);
      $('[data-answer]:not([hidden]) a').focus();
    }
    if(a.dataset.filter){
      all('[data-filter]').forEach(el=>el.setAttribute('aria-pressed',String(a===el)));
      all('[data-cat]').forEach(el=>el.hidden=a.dataset.filter!=='all'&&el.dataset.cat!==a.dataset.filter);
    }
    switch(a.dataset.act){
      case 'troubleshoot':
        $('.issues').hidden=false;
        all('[data-answer]').forEach(el=>el.hidden=true);
        if(!$('#troubleshoot').open)openModal('troubleshoot',a);
        $('.issues button').focus();break;
      case 'simulate':{
        const box=a.closest('.routebox'), off=box.classList.toggle('offline'), description=$('p',box);
        a.setAttribute('aria-pressed',String(off));
        a.textContent=off?t('恢复 A','Restore A'):t('模拟 A 离线','Take A offline');
        description.textContent=off?description.dataset.offline:description.dataset.online;
        break;
      }
      case 'menu':{
        const show=!nav.classList.contains('open');
        menu(show);
        if(show&&e.detail===0)$('a',nav).focus();
        break;
      }
      case 'demo':case 'search':openModal(a.dataset.act,a);break;
      case 'close':a.closest('dialog').close();break;
      case 'next':if(slide===3)demo.close();else setSlide(slide+1);break;
      case 'prev':setSlide(slide-1);break;
      case 'motion':paused=!paused;animate();break;
      case 'zoom':zoom(!$('.zoom img').classList.contains('enlarged'));break;
    }
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&nav.classList.contains('open')){menu();burger.focus()}
    if(demo.open&&['ArrowLeft','ArrowRight'].includes(e.key))setSlide(slide+(e.key==='ArrowLeft'?-1:1));
    if(e.target.matches('input,textarea,select,[contenteditable]')||e.isComposing)return;
    if(!document.querySelector('dialog[open]')&&(e.key==='/'||((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'))){
      e.preventDefault();openModal('search')
    }
  });
  document.addEventListener('focusin',e=>{
    if(nav.classList.contains('open')&&!e.target.closest('#nav,.burger')) menu();
  });
  matchMedia('(max-width:800px)').addEventListener('change',()=>menu());
  const anchors={'cast-android':'cast','cast-iphone':'support.html#iphone','adb':'adb','clipboard':'clipboard','file-shelf':'file-shelf','network':'monitor','miracast':'display','platforms':'platforms','platform-title':'platforms'};
  function locate(){
    const fragment=location.hash.slice(1),el=document.getElementById(fragment);
    // Only the pre-rendered links on the site policies can route former client bookmarks.
    if(el?.matches('.policy-legacy a[data-former-section]')){
      location.replace(el.href);return;
    }
    // Fragment navigation to a previously hidden task may skip native scrolling.
    if(el?.matches('[data-task]')) el.closest('.mission').scrollIntoView({behavior:'instant'});
    if(el?.matches('details')){el.open=true;el.scrollIntoView({behavior:'instant'})}
    if(document.body.classList.contains('home')&&Object.hasOwn(anchors,fragment)){
      const [name,hash]=anchors[fragment].split('#');
      location.replace((name.endsWith('.html')?name:name+'.html')+location.search+(hash?'#'+hash:''));return
    }
    const lang=$('.lang');lang.hash=location.hash;
  }
  locate();addEventListener('hashchange',locate);
  const links=all('aside>a'), sections=all('article section[id]');
  if(links.length){
    function active(){
      const index=Math.max(0,sections.filter(s=>s.getBoundingClientRect().top<160).length-1);
      links.forEach((a,i)=>a.classList.toggle('current',i===index));
    }
    active();addEventListener('scroll',active,{passive:true});
    all('.mini a').forEach(a=>a.addEventListener('click',()=>$('.mini').open=false));
  }
})();
