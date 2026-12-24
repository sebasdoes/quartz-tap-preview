export const defaultOptions = {
  /** Internal-link slug prefixes that get tap-previews. Empty array = all. */
  pathPrefixes: [],
  /** Label of the button that leaves the preview and navigates to the page. */
  openLabel: "Open page",
  /** Where the sheet appears: "bottom" | "center". */
  placement: "bottom",
}

export function TapPreview(userOptions = {}) {
  const opts = {
    ...defaultOptions,
    ...userOptions,
  }

  const cfgJson = JSON.stringify({
    prefixes: opts.pathPrefixes,
    openLabel: opts.openLabel,
    placement: opts.placement,
  })

  return {
    name: "tap-preview",
    userOptions: opts,

    markdownPlugins() {
      return [] // script-only plugin: resources below ship without transforms
    },

    externalResources() {
      return {
        css: [
          {
            content: `
              .tap-preview-sheet {
                position: fixed; left: 0; right: 0; bottom: 0;
                max-height: 62vh; overflow-y: auto;
                border-top: 1px solid var(--lightgray, #444);
                background: var(--light, #161618);
                color: var(--darkgray, #ddd);
                z-index: 99998;
                padding: 0.9rem 1.1rem 1.4rem;
                box-shadow: 0 -8px 30px rgba(0,0,0,.5);
                border-radius: 14px 14px 0 0;
              }
              .tap-preview-sheet.centered {
                top: 50%; left: 50%; right: auto; bottom: auto;
                transform: translate(-50%, -50%);
                width: min(560px, 92vw); max-height: 70vh;
                border-radius: 12px; box-shadow: 0 12px 40px rgba(0,0,0,.6);
              }
              .tap-preview-head { display: flex; align-items: center; justify-content: space-between; gap: 1rem; margin-bottom: 0.6rem; }
              .tap-preview-head h2 { margin: 0; font-size: 1.1rem; overflow-wrap: anywhere; }
              .tap-preview-open {
                flex: none; text-decoration: none; cursor: pointer;
                border: 1px solid var(--secondary, #7b97aa); color: var(--secondary, #7b97aa);
                border-radius: 6px; padding: 0.25rem 0.7rem; font-size: 0.85rem;
                background: transparent;
              }
              .tap-preview-open:hover { color: var(--tertiary, #84a59d); border-color: var(--tertiary, #84a59d); }
              .tap-preview-content { font-size: 0.95rem; line-height: 1.5rem; }
              .tap-preview-content article h1.article-title { display: none; }
            `,
            inline: true,
          },
        ],
        js: [
          {
            script: `
              (function () {
                if (window.__tapPreview) return
                window.__tapPreview = true
                const cfg = ${cfgJson}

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

                let tapStart = null

                function onTapStart(e) {
                  const link = e.target.closest && e.target.closest('a.internal')
                  tapStart = link && matches(link) ? { href: link.href, x: e.touches[0].clientX, y: e.touches[0].clientY } : null
                }

                function onTapEnd(e) {
                  if (!tapStart) return
                  const t = e.changedTouches[0]
                  const moved = Math.hypot(t.clientX - tapStart.x, t.clientY - tapStart.y)
                  const link = e.target.closest && e.target.closest('a.internal')
                  const isSame = link && link.href === tapStart.href
                  const insideSheet = !!e.target.closest('.tap-preview-sheet')
                  if (!isSame) { tapStart = null; if (!insideSheet) close(); return }
                  if (moved > 12) { tapStart = null; return } // scroll gesture
                  e.preventDefault()
                  show(link)
                  tapStart = null
                }

                document.addEventListener('touchstart', onTapStart, { passive: true })
                document.addEventListener('touchend', onTapEnd)

                // close on backdrop; navigate when "Open" is clicked
                document.addEventListener('click', (e) => {
                  if (sheet.style.display === 'none') return
                  if (e.target.closest && e.target.closest('.tap-preview-open')) { close(); return }
                  if (!e.target.closest('.tap-preview-sheet')) close()
                })
              })()
            `,
            contentType: "inline",
            loadTime: "afterDOMReady",
          },
        ],
      }
    },
  }
}

export default TapPreview
