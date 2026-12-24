// quartz-tap-preview runtime (touch devices only; glossary-scoped via __tapPreviewCfg)
;(function () {
  if (window.__tapPreview) return
  window.__tapPreview = true

  const cfg = window.__tapPreviewCfg
    ? JSON.parse(String.fromCharCode.apply(null, window.__tapPreviewCfg))
    : { prefixes: [], openLabel: "Open page", placement: "bottom" }

  if (!window.matchMedia("(pointer: coarse)").matches && !window.matchMedia("(hover: none)").matches) return

  const sheet = document.createElement('div')
  sheet.className = 'tap-preview-sheet' + (cfg.placement === 'center' ? ' centered' : '')
  sheet.style.display = 'none'
  document.body.appendChild(sheet)

  function close() { sheet.style.display = 'none'; sheet.dataset.target = '' }

  function matches(link) {
    if (cfg.prefixes.length === 0) return true
    let p = decodeURIComponent(new URL(link.href, location.href).pathname).toLowerCase()
    return cfg.prefixes.some((pre) => p.indexOf(pre.toLowerCase()) === 0)
  }

  async function show(link) {
    sheet.dataset.target = link.href
    sheet.innerHTML = '<div style="text-align:center;padding:1rem;color:var(--gray,#888)">Loading…</div>'
    sheet.style.display = 'block'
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
      sheet.innerHTML = ''
      sheet.dataset.target = link.href
      sheet.appendChild(head)
      sheet.appendChild(content)
      sheet.scrollTop = 0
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
