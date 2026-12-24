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

  // Config rides on the script URL as base64url (URL query params are
  // attribute-safe, and the runtime decodes it itself). preview.js parses its
  // own src, so nothing raw ever has to pass through JSX escaping — the
  // additionalHead approach rendered as visible text (escaped) and never ran.
  const cfgString = JSON.stringify({
    prefixes: opts.pathPrefixes,
    openLabel: opts.openLabel,
    placement: opts.placement,
  })
  const cfgParam = Buffer.from(cfgString, "utf8").toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")

  // preview.js ships as a build asset at a stable URL — stable paths are
  // immune to the hashed-resource emit-ordering trap where a page may
  // reference a script hash from a different build.
  const here = dirname(fileURLToPath(import.meta.url))
  const scriptPath = join(here, "preview.js")
  const scriptSrc = "/static/plugins/quartz-tap-preview/preview.js?cfg=" + cfgParam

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
      const resolvedSrc = base ? `https://${base}${scriptSrc}` : scriptSrc

      return {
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
