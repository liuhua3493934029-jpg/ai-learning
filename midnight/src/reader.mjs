
const allowed = new Set('section aside p h2 h3 h4 strong em span small a b i ul ol li pre code blockquote details summary br hr table thead tbody tr th td'.split(' '));

// Parse inside an inert template. Import only static prose and HTTPS links,
// with no pack-provided events, control IDs, styling or remote embeds.
function prose(html) {
  const template = document.createElement('template');
  template.innerHTML = html;
  const page = document.createDocumentFragment();
  function copy(source, parent) {
    for (const node of source.childNodes) {
      if (node.nodeType === Node.TEXT_NODE) {
        parent.append(node.data);
        continue;
      }
      if (node.nodeType !== Node.ELEMENT_NODE || ['title','meta'].includes(node.localName)) continue;
      const tag = node.localName;
      if (!allowed.has(tag)) throw Error('Unsupported reading content');
      const el = document.createElement(tag);
      if (tag === 'a') {
        const url = new URL(node.getAttribute('href'));
        if (url.protocol !== 'https:') throw Error('Invalid reading link');
        el.href = url.href;
        el.rel = 'noopener noreferrer';
        el.target = '_blank';
      }
      if (node.classList.contains('paper-course-link')) el.className = 'paper-course-link';
      copy(node, el);
      parent.append(el);
    }
  }
  copy(template.content, page);
  if (!page.textContent.trim()) throw Error('Empty reading content');
  return page;
}

function dial() {
  const ticks = Array.from({length:60}, (_,i) =>
    `<path transform="rotate(${i*6})" d="M0 -43v${i%5 ? 3 : 7}"/>`).join('');
  return `<svg viewBox="-141 -55 282 103" aria-hidden="true" fill="none" stroke="currentColor">
    <path d="M-139 0h88m102 0h88M-118 4h53m130 0h53"/>
    <circle r="46"/><circle r="34"/>${ticks}
    <g stroke-width=".75" transform="rotate(-19)">
      <ellipse rx="65" ry="17"/><ellipse rx="56" ry="10"/>
      <circle cx="56" r="3" fill="currentColor"/>
    </g>
    <path fill="currentColor" stroke="none" d="M0-52L5-6 23 0 5 6 0 30 -5 6 -23 0 -5-6Z M-94-7l2 5 4 2-4 2-2 5-2-5-4-2 4-2Z M94-7l2 5 4 2-4 2-2 5-2-5-4-2 4-2Z"/>
    <circle r="3" fill="#f7e8c7"/>
  </svg>`;
}

export function makeReader({onClose, onReady=()=>{}, slot='08', name='第八课'}) {
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = new URL('reader.css', import.meta.url);
  document.head.append(css);

  const book = document.createElement('dialog');
  book.id = 'reader';
  book.setAttribute('aria-label',name+'阅读');
  book.innerHTML = `<header><span></span>
    <button id="reader-close">合上书本</button></header>
    <div id="reader-scroll" tabindex="0" autofocus>

      <p role="status" id="reader-status">正在翻开书页…</p>
      <button id="reader-retry" hidden>重新载入</button>
      <article hidden>
        <div class="title-leaf">
         <div class="reader-dial">${dial()}</div>
         <h1></h1><p class="reader-source"></p>
        </div><div class="lesson-leaf">
        <div id="reader-body"></div>
        <footer><button id="reader-undo" hidden>撤销已读</button>
          <button id="reader-finish">读完并归还</button>
        </footer></div>
      </article>
    </div>`;
  book.querySelector('header span').textContent=name;
  document.body.append(book);
  const $ = selector => book.querySelector(selector);
  const scroll = $('#reader-scroll'), article = $('article'), message = $('#reader-status');
  const finish = $('#reader-finish'), undo = $('#reader-undo'), retry = $('#reader-retry');
  let entry, bookmark, pending, fallback, timer, progress;
  let retries = 0;
  css.onload = () => { if (entry && book.open) present(); };
  let position = 0;

  function remember() {
    if (!book.open || !entry) return;
    const distance = scroll.scrollHeight - scroll.clientHeight;
    if (distance <= 0) return;
    position = Math.max(0, Math.min(1, scroll.scrollTop / distance));
    try { localStorage.setItem(bookmark, String(position)); } catch {}
  }
  function updateActions() {
    let done = false;
    try { done = progress.readProgress(localStorage,entry) === 'done'; } catch {}
    done = fallback ?? done;
    finish.textContent = done ? '归还书本' : '读完并归还';
    undo.hidden = !done;
  }
  function present() {
    updateActions();
    article.hidden = false;
    scroll.scrollTop = position * (scroll.scrollHeight - scroll.clientHeight);
  }
  function load() {
    if (pending || entry) return;
    retry.hidden = false;
    retry.disabled = true;
    message.textContent = '正在翻开书页…';
    const abort = new AbortController();
    let timeout;
    // Keep a missing loader from disabling the entire end scene. A new
    // module URL lets a retry recover from a cached module fetch failure.
    const suffix = retries ? '?retry='+retries : '';
    pending = Promise.all([
      import('../course-packs/catalog.mjs'+suffix),
      import('../course-packs/progress.mjs'+suffix)
    ]).then(([catalog,store]) => {
      // The initial WebGL compile can block module evaluation on slow GPUs.
      // Count only the course request, never time spent booting the scene.
      timeout = setTimeout(() => abort.abort(), 30000);
      progress = store;
      return catalog.loadCourse(slot, {fetcher:(url,options) =>
        fetch(url,{...options, cache:'no-cache', signal:abort.signal})});
    }).then(data => {
      const {course} = data;
      const content = prose(data.html);
      const identity = course.id+'@'+course.progressVersion;
      bookmark = 'ai_learning_bookmark_v1/'+identity;
      try { position = Math.min(1, Math.max(0, Number(localStorage.getItem(bookmark)) || 0)); } catch {}
      $('h1').textContent = course.title;
      $('.reader-source').textContent = course.subtitle;
      $('#reader-body').replaceChildren(content);
      message.textContent = '';
      retry.hidden = true;
      entry = data;
      progress.observeProgress(()=>{
        fallback = undefined;
        if(book.open&&!closing)updateActions();
      });
      if (book.open) present();
      onReady(identity);
    }).catch(error => {
      if (entry) throw error;
      retries++;
      message.textContent = '书页未能载入，请检查连接后重试。';
      retry.disabled = false;
    }).finally(() => { clearTimeout(timeout); pending = null; });
  }
  function save(done) {
    try {
      progress.writeProgress(localStorage,entry, done ? 'done' : 'todo');
      fallback = undefined;
    } catch {
      fallback = done;
      message.textContent = '浏览器无法保存进度，本次阅读记录仅在当前页面有效。';
    }
  }
  let closing=false;
  async function close(completed) {
    if (!book.open || closing) return;
    closing=true;
    if(book.classList.contains('bound')&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      book.classList.add('put-away');
      await Promise.allSettled(book.getAnimations().map(a=>a.finished));
      book.classList.remove('put-away');
    }
    closing=false;
    clearTimeout(timer);
    if(completed){
      position=0;
      try { localStorage.removeItem(bookmark); } catch {}
    }else remember();
    book.close();
    if (completed) {
      document.body.dispatchEvent(new CustomEvent('course:reading-complete',{
        bubbles:true, detail:{slot,courseId:entry.course.id}
      }));
    }
    onClose(completed);
  }
  scroll.onscroll = () => {
    clearTimeout(timer);
    timer = setTimeout(remember,250);
  };
  window.addEventListener('pagehide', remember);
  book.onkeydown = event => event.stopPropagation();
  book.oncancel = event => { event.preventDefault(); close(false); };
  $('#reader-close').onclick = () => close(false);
  retry.onclick = load;
  undo.onclick = () => { if(closing)return; remember(); save(false); present(); finish.focus(); };
  finish.onclick = () => {
    if (!book.open || !entry || closing) return;
    const returning = !undo.hidden;
    updateActions();
    if(returning && undo.hidden)return;
    if(undo.hidden)save(true);
    close(true);
  };
  load();
  return {open(bound=false) {
    if (book.open) return;
    // Also allow use as a direct click handler. A DOM event is not a camera handoff.
    book.classList.toggle('bound',bound===true);
    book.showModal();
    if (entry) present();
  }};
}
