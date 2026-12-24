import { readFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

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

  // The head-injected config goes through JSX escaping, so it must not
  // contain characters JSX escapes (quotes above all). Encode the whole
  // config string as plain char codes; preview.js decodes it.
  const cfgString = JSON.stringify({
    prefixes: opts.pathPrefixes,
    openLabel: opts.openLabel,
    placement: opts.placement,
  })
  const codes = [...cfgString].map((c) => c.charCodeAt(0)).join(",")

  // preview.js ships as a build asset at a stable URL — stable paths are
  // immune to the hashed-resource emit-ordering trap where a page may
  // reference a script hash from a different build.
  const here = dirname(fileURLToPath(import.meta.url))
  const scriptPath = join(here, "preview.js")
  const scriptSrc = "/static/plugins/quartz-tap-preview/preview.js"

  return {
    name: "tap-preview",
    userOptions: opts,

    markdownPlugins() {
      return [] // script-only plugin: assets below ship without transforms
    },

    externalResources(ctx) {
      // Resource srcs are used verbatim, so subpath deployments need the full
      // URL. Quartz stores baseUrl without scheme/trailing slash
      // ("sebasdoes.github.io/blog") in cfg.configuration.baseUrl — mirror
      // Head.tsx's construction.
      const base = (ctx && ctx.cfg && ((ctx.cfg.configuration && ctx.cfg.configuration.baseUrl) || ctx.cfg.baseUrl)) || ""
      const resolvedSrc = base ? `https://${base}/static/plugins/quartz-tap-preview/preview.js` : scriptSrc

      return {
        additionalHead: [
          `<script>window.__tapPreviewCfg = [${codes}]</scr` + `ipt>`,
        ],
        js: [
          {
            src: resolvedSrc,
            contentType: "external",
            loadTime: "afterDOMReady",
          },
        ],
        assets: [
          {
            from: scriptPath,
            to: "quartz-tap-preview/preview.js",
          },
        ],
      }
    },
  }
}

// keep a readable copy of the script next to the plugin for maintainers
void readFileSync

export default TapPreview
