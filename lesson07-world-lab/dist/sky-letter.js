// A single native dialog holds the focus during delivery. No detached loop,
// persisted unlock or change to the orbit. Dismissing cancels the 3D letter.
export function skyLetter(canvas,clear,reduced){
  const sheet=document.getElementById('sky-letter');
  if(!sheet?.showModal)return null;
  const skip=sheet.querySelector('#letter-skip'),close=sheet.querySelector('#letter-close');
  let timer;
  function finish(){
    clearTimeout(timer);
    if(sheet.open)sheet.close();
    sheet.dataset.phase='flying';
    canvas.focus({preventScroll:true});
  }
  function dismiss(){
    if(!sheet.open||sheet.dataset.phase==='leaving')return;
    clear();
    if(sheet.dataset.phase==='flying'||reduced){finish();return;}
    sheet.dataset.phase='leaving';
    timer=setTimeout(finish,350);
  }
  sheet.oncancel=e=>{e.preventDefault();dismiss()};
  sheet.onclick=e=>{if(e.target===sheet&&sheet.dataset.phase==="reading")dismiss()};
  skip.onclick=close.onclick=dismiss;
  return {
    busy:()=>sheet.open,
    begin(){sheet.dataset.phase='flying';sheet.showModal();},
    reveal(x,y){
      if(!sheet.open||sheet.dataset.phase!=='flying')return;
      sheet.style.setProperty('--dx',Math.max(-.5,Math.min(.5,x*.5))*innerWidth+'px');
      sheet.style.setProperty('--dy',Math.max(-.5,Math.min(.5,-y*.5))*innerHeight+'px');
      sheet.dataset.phase='reading';
      sheet.querySelector('article').scrollTop=0;
      close.focus({preventScroll:true});
    },
    dispose(){clearTimeout(timer);sheet.close();sheet.oncancel=sheet.onclick=skip.onclick=close.onclick=null;}
  };
}
