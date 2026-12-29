// Common course navigation. Skipping the experience never writes learning progress.
(() => {
  'use strict';
  const base = new URL('./', document.currentScript.src);
  const homeURL = () => new URL('?theme=space&home=station', base);
  function lessonURL(n) {
    if (n < 1 || n > 9) return homeURL();
    if (n <= 5) return new URL('?theme=space&lesson='+n, base);
    return new URL('dusk-photo/play/'+(n===6?'':'?stop='+n), base);
  }
  function home(){ window.top.location.assign(homeURL().href); }
  function skip(n){ window.top.location.assign(lessonURL(n+1).href); }
  function mount(host, n, opts={}) {
    const group=document.createElement('div');
    group.className='journey-corners';
    group.innerHTML='<button type="button" class="journey-skip">跳过</button><button type="button" class="journey-home">×</button>';
    const next=group.querySelector('.journey-skip'), exit=group.querySelector('.journey-home');
    const setLesson=(value)=>{
      n=value;
      next.setAttribute('aria-label',n<9?'跳过本关，进入下一课':'跳过本关，返回空间站');
      next.title=next.getAttribute('aria-label');
      group.dataset.lesson=String(n);
    };
    setLesson(n);
    exit.title='返回空间站';exit.setAttribute('aria-label','返回空间站');
    next.addEventListener('click',()=>{opts.cleanup?.();skip(n);});
    exit.addEventListener('click',()=>{opts.cleanup?.();home();});
    if(opts.noHome)exit.hidden=true;
    host.append(group);
    return {group,setLesson};
  }
  window.journeyNav=Object.freeze({home,skip,lessonURL,homeURL,mount});
})();
