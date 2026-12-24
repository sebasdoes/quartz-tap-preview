# quartz-tap-preview

Quartz 5 plugin: **on touch devices**, tapping internal links opens a preview sheet (title, content preview, "Open page" button) instead of navigating. Desktop hover popovers are untouched.

Scoped by slug prefix — e.g. only `Glossary/` notes get tap-previews, everything else navigates on the first tap.

## Install

```sh
npx quartz plugin add github:sebasdoes/quartz-tap-preview
```

## Usage

```yaml
plugins:
  - source: github:sebasdoes/quartz-tap-preview
    enabled: true
    options:
      pathPrefixes: ["/glossary/"]   # empty = all internal links
      openLabel: "Open"
      placement: bottom              # bottom | center
```

The plugin is inert on pointer devices (`pointer: coarse` / `hover: none` detection), so desktop behavior is unchanged.

Behavior on touch:

- first tap on a matching internal link → preview sheet (loading, then title + content + *Open page*)
- *Open page* → full navigation; tapping outside the sheet or scrolling away → closes
- taps on non-matching links navigate immediately

## License

MIT
