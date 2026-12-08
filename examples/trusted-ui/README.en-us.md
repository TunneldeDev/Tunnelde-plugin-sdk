# Trusted UI example

[简体中文](README.zh-cn.md)

This example has two paths:

- `ui/index.mjs` is the immediately installable plain-ESM example.
- `src/` is a TypeScript/JSX + Vite build that bundles Shoelace Web Components
  into the plugin while using the host-provided React only as the view adapter. Shoelace runs as standards-based Web Components, so it does not import a second React runtime.

Build the library example with Node 22 or newer:

```sh
npm install
npm run build
```

The build writes `ui/built/index.mjs` and `ui/built/index.css`; the manifest declares the CSS
for the component view. `check-bundle.mjs` prints total built asset size and fails beyond the
current 32 MiB per-plugin frontend limit. Review generated assets before packaging;
The build fails if a bare `react` import remains. Plugin ESM does not resolve package bare specifiers at runtime; React-based libraries with a React peer import need a host-provided module bridge before they can be bundled this way.

Install the example directory locally on a host advertising UI SDK 0.1.0. Open
**UI example** from its activity icon or F1. Review the trusted-code approval:
the module shares the host JavaScript context and native bridge and is not
sandboxed. Shadow DOM isolates view styles, not JavaScript authority. CSS is
injected into the view's Shadow Root. Stop the plugin to remove its views and
commands; restart in restricted mode if trusted frontend code prevents response.
The built bundle registers both declared commands (`hello` and `inspect-host`)
alongside the component view.
