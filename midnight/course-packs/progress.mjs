const CURRENT='ai_learning_course_progress_v1', LEGACY='ai_learning_tracker_v2';
const validStatus=x=>['todo','done','skip'].includes(x);
const empty=version=>({version,statuses:{}});
function read(store,key,version,fallback=empty(version)){
  try{
    const p=JSON.parse(store.getItem(key)||'null');
    if(p?.version===version && p.statuses && typeof p.statuses==='object' && !Array.isArray(p.statuses))return p;
  }catch{}
  return fallback;
}
const key=c=>`${c.id}@${c.progressVersion}`;
// The older site reads/writes this default lesson only. No substitute may inherit its status.
function legacyId(entry){
  if(entry.course.progressVersion===1){
    if(entry.packId==='nine-horizons'&&entry.slot==='07'&&entry.course.id==='new-mcp')return 'new-mcp';
    if(entry.packId==='star-index'&&entry.slot==='08'&&entry.course.id==='new-eval')return 'new-eval';
  }
  return entry.packId==='ai-learning' && entry.slot==='06' &&
    entry.course.id==='ai-code-review' && entry.course.progressVersion===1 ? 'new-review' : null;
}
export function readProgress(store,entry){
  // Reset and import can intentionally omit this course. In a valid tracker that
  // means 'todo', even if an earlier visit left a 'done' in the pack cache.
  const legacy=legacyId(entry), tracker=legacy&&read(store,LEGACY,2,null);
  if(tracker){
    const old=tracker.statuses[legacy];
    return validStatus(old)?old:'todo';
  }
  const value=read(store,CURRENT,1).statuses[key(entry.course)];
  return validStatus(value)?value:'todo';
}
export function writeProgress(store,entry,status){
  if(!validStatus(status))throw new Error('Invalid course status');
  const p=read(store,CURRENT,1), legacy=legacyId(entry), storageKey=key(entry.course);
  p.statuses[storageKey]=status;
  const previous=store.getItem(CURRENT);
  store.setItem(CURRENT,JSON.stringify(p));
  if(legacy){
    try{
      const old=read(store,LEGACY,2);
      old.statuses[legacy]=status;
      store.setItem(LEGACY,JSON.stringify(old));
    }catch(error){
      try{if(previous===null)store.removeItem(CURRENT);else store.setItem(CURRENT,previous)}catch{}
      throw error;
    }
  }
}

// Listen to both formats, including a tracker reset/clear and a restored tab.
// Do not write back in a storage handler: the other tab owns this edit.
export function observeProgress(refresh){
  function changed(event){
    if(event.key===null||event.key===CURRENT||event.key===LEGACY)refresh();
  }
  function restored(event){if(event.persisted)refresh()}
  addEventListener('storage',changed);
  addEventListener('pageshow',restored);
  return ()=>{
    removeEventListener('storage',changed);
    removeEventListener('pageshow',restored);
  };
}
