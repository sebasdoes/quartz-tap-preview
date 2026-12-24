// quartz-tap-preview runtime (touch devices only; scoped via the cfg URL param)
;(function () {
  if (window.__tapPreview) return
  window.__tapPreview = true

  // Read our own script tag's URL for the config (base64url JSON).
  let cfg = { prefixes: [], openLabel: "Open page", placement: "bottom" }
  try {
    const own = (document.currentScript && document.currentScript.src) || ""
    const q = own.match(/[?&]cfg=([A-Za-z0-9_-]+)/)
    if (q) {
      let b64 = q[1].replace(/-/g, "+").replace(/_/g, "/")
      while (b64.length % 4) b64 += "="
      cfg = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))))
    }
  } catch (e) {
    // fall back to defaults (previews on all internal links)
  }

  const CSS = '.tap-preview-sheet{position:fixed;left:0;right:0;bottom:0;display:flex;flex-direction:column;max-height:62vh;border-top:1px solid var(--lightgray,#444);background:var(--light,#161618);color:var(--darkgray,#ddd);z-index:99998;padding:.9rem 1.1rem 1.4rem;box-shadow:0 -8px 30px rgba(0,0,0,.5);border-radius:14px 14px 0 0;}' +
    '.tap-preview-sheet.centered{top:50%;left:50%;right:auto;bottom:auto;transform:translate(-50%,-50%);width:min(560px,92vw);max-height:70vh;border-radius:12px;box-shadow:0 12px 40px rgba(0,0,0,.6);}' +
    '.tap-preview-head{flex:none;display:flex;align-items:center;justify-content:space-between;gap:1rem;margin-bottom:.6rem;}' +
    '.tap-preview-head h2{margin:0;font-size:1.1rem;overflow-wrap:anywhere;}' +
    '.tap-preview-open{flex:none;text-decoration:none;cursor:pointer;border:1px solid var(--secondary,#7b97aa);color:var(--secondary,#7b97aa);border-radius:6px;padding:.25rem .7rem;font-size:.85rem;background:transparent;}' +
    '.tap-preview-open:hover{color:var(--tertiary,#84a59d);border-color:var(--tertiary,#84a59d);}' +
    '.tap-preview-content{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;font-size:.95rem;line-height:1.5rem;}' +
    '.tap-preview-content article h1.article-title{display:none;}'
  const styleEl = document.createElement('style')
  styleEl.textContent = CSS
  document.head.appendChild(styleEl)

  if (!window.matchMedia("(pointer: coarse)").matches && !window.matchMedia("(hover: none)").matches) return

  const sheet = document.createElement('div')
  sheet.className = 'tap-preview-sheet' + (cfg.placement === 'center' ? ' centered' : '')
  sheet.style.display = 'none'

  // The SPA router rewrites the body on in-site navigation, wiping the sheet
  // (a direct body child) while this script keeps running with its original
  // references — after one internal nav the popup silently detached. Reattach
  // before showing.
  function ensureAttached() {
    if (!sheet.isConnected) document.body.appendChild(sheet)
  }
  ensureAttached()

  // Scrolling is fully native from here: the definition area scrolls itself
  // (overflow + overscroll-behavior: contain stop the chain to the page) and
  // no script intercepts touch events. Every custom scroll fix (body locks,
  // touchmove gates) ended up defeating the native scroller on real devices.

  function close() {
    sheet.style.display = 'none'
    sheet.dataset.target = ''
  }

  function matches(link) {
    if (cfg.prefixes.length === 0) return true
    // Substring match: deployed paths carry the baseUrl subpath (e.g.
    // /blog/glossary/x), so a leading prefix like "/glossary/" must match
    // anywhere in the pathname.
    let p = decodeURIComponent(new URL(link.href, location.href).pathname).toLowerCase()
    return cfg.prefixes.some((pre) => p.indexOf(pre.toLowerCase()) !== -1)
  }

  // Persistent sheet children: CSS + a body wrapper. Both survive reattachment
  // and are never wiped — only the wrapper's children change per preview.
  const cssEl = document.createElement('style')
  cssEl.className = 'tap-preview-style'
  cssEl.textContent = CSS

  const bodyWrap = document.createElement('div')
  bodyWrap.className = 'tap-preview-bodywrap'
  bodyWrap.style.flex = '1'
  bodyWrap.style.minHeight = '0'
  bodyWrap.style.display = 'flex'
  bodyWrap.style.flexDirection = 'column'
  bodyWrap.style.overflow = 'hidden'

  async function show(link) {
    ensureAttached()
    if (!sheet.querySelector('style.tap-preview-style')) sheet.appendChild(cssEl)
    if (!sheet.querySelector('.tap-preview-bodywrap')) sheet.appendChild(bodyWrap)
    sheet.dataset.target = link.href
    bodyWrap.innerHTML = '<div style="text-align:center;padding:1rem;color:var(--gray,#888)">Loading…</div>'
    sheet.style.display = 'flex'
    try {
      const url = new URL(link.href, location.href)
      url.hash = ''
      url.search = ''
      const res = await fetch(url)
      const doc = new DOMParser().parseFromString(await res.text(), 'text/html')
      const title = (doc.querySelector('.article-title') || doc.querySelector('h1') || {}).textContent || url.pathname.split('/').pop()
      const head = document.createElement('div')
      head.className = 'tap-preview-head'
      const h2 = document.createElement('h2')
      h2.textContent = title.trim()
      const open = document.createElement('a')
      open.className = 'tap-preview-open'
      open.textContent = cfg.openLabel
      open.href = link.href
      head.appendChild(h2); head.appendChild(open)
      const content = document.createElement('div')
      content.className = 'tap-preview-content'
      for (const elt of [...doc.querySelectorAll('.popover-hint')]) content.appendChild(elt)
      bodyWrap.innerHTML = ''
      bodyWrap.appendChild(head)
      bodyWrap.appendChild(content)
      content.scrollTop = 0
    } catch (err) {
      close()
    }
  }

  // Tap flow: ONE capture-phase click listener. The SPA router (script
  // module) listens in the bubble phase on window and does not check
  // preventDefault — it only skips anchors marked data-router-ignore, so
  // scoped-link clicks are handled here in the capture phase (before the
  // router sees them) with preventDefault + stopPropagation; everything
  // else passes through.
  document.addEventListener('click', (e) => {
    if (sheet.style.display !== 'none' && !(e.target.closest && e.target.closest('.tap-preview-sheet'))) { close(); return }
    const link = e.target.closest && e.target.closest('a.internal')
    if (!link || !matches(link)) return
    e.preventDefault()
    e.stopPropagation()
    show(link)
  }, true)
})()
