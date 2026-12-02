// @ts-check
import starlight from "@astrojs/starlight";
import { defineConfig } from "astro/config";

const repo = "https://github.com/4matic/trackparse";


export default defineConfig({
  site: "https://4matic.github.io",
  base: "/trackparse",
  trailingSlash: "always",
  // Starlight 0.43 stopped setting this. The component styles are written to lose to custom.css.
  scopedStyleStrategy: "where",
  // The Python guide was folded into the other pages (every example has a Python tab). PyPI links here.
  redirects: { "/guides/python/": "/trackparse/start/getting-started/" },
  markdown: { smartypants: false },
  // Starlight is a multi-page site. Prefetching every link as it scrolls into view, plus the
  // cross-document view transitions in custom.css, makes page changes instant without a JS router.
  prefetch: { prefetchAll: true, defaultStrategy: "viewport" },
  integrations: [
    starlight({
      title: "trackparse",
      disable404Route: true,
      description:
        "Turn messy track names into structured data: artists, features, remixes, versions and the noise around them. JavaScript, Python, Rust, Go and C, one spec.",
      logo: { light: "./src/assets/logo-light.svg", dark: "./src/assets/logo-dark.svg", replacesTitle: false },
      favicon: "/favicon.svg",
      social: [
        { icon: "github", label: "GitHub", href: repo },
        { icon: "npm", label: "npm", href: "https://www.npmjs.com/package/trackparse" },
      ],
      editLink: { baseUrl: `${repo}/edit/main/site/` },
      customCss: ["./src/styles/custom.css"],
      components: { SocialIcons: "./src/components/SocialIcons.astro" },
      head: [
        // With site data blocked, reading localStorage or sessionStorage throws, and Starlight's
        // theme, tabs and sidebar scripts stop there. An in-memory store keeps them working for
        // the visit. It runs before Starlight's own head scripts.
        {
          tag: "script",
          content:
            'for(const n of["localStorage","sessionStorage"]){try{window[n].getItem("tp")}catch{const m=new Map();const s={getItem:k=>m.has(String(k))?m.get(String(k)):null,setItem:(k,v)=>{m.set(String(k),String(v))},removeItem:k=>{m.delete(String(k))},clear:()=>m.clear(),key:i=>[...m.keys()][i]??null,get length(){return m.size}};try{Object.defineProperty(window,n,{value:s,configurable:true})}catch{}}}',
        },
        { tag: "meta", attrs: { property: "og:image", content: "https://4matic.github.io/trackparse/og.png" } },
        { tag: "meta", attrs: { property: "og:image:width", content: "1200" } },
        { tag: "meta", attrs: { property: "og:image:height", content: "630" } },
        { tag: "meta", attrs: { name: "twitter:card", content: "summary_large_image" } },
        // Inline code without a space in a table cell (`time-out-of-order`, `knownArtists`) never
        // breaks at a hyphen; code with spaces still wraps at the spaces (custom.css, code.nowrap).
        {
          tag: "script",
          content:
            'document.addEventListener("DOMContentLoaded",()=>{for(const c of document.querySelectorAll(".sl-markdown-content :is(td,th) code"))if(!/\\s/.test(c.textContent))c.classList.add("nowrap")})',
        },
      ],
      expressiveCode: {
        themes: ["vitesse-dark", "vitesse-light"],
        // Plain frames: no terminal window dots, no shadow, hairline border like the rest of the site.
        defaultProps: { overridesByLang: { "sh,bash,shell,zsh": { frame: "code" } } },
        styleOverrides: {
          borderRadius: "8px",
          borderColor: "var(--tp-border)",
          codeBackground: ({ theme }) => (theme.type === "dark" ? "#0f0f0f" : "#fafafa"),
          codeFontFamily: "var(--sl-font-mono)",
          codeFontSize: "0.85rem",
          codeLineHeight: "1.65",
          uiFontFamily: "var(--sl-font)",
          frames: { shadowColor: "transparent", frameBoxShadowCssValue: "none" },
        },
      },
      sidebar: [
        {
          label: "Start here",
          items: [
            { label: "Introduction", slug: "start/introduction" },
            { label: "Getting started", slug: "start/getting-started" },
            { label: "Playground", link: "/playground/", badge: { text: "live", variant: "note" } },
          ],
        },
        {
          label: "Guides",
          items: [
            { label: "What it understands", slug: "guides/what-it-understands" },
            { label: "Artists and credits", slug: "guides/artists" },
            { label: "Versions and remixes", slug: "guides/versions" },
            { label: "Junk, flags and prefixes", slug: "guides/junk-and-flags" },
            { label: "Modes", slug: "guides/modes" },
            { label: "Formatting", slug: "guides/formatting" },
            { label: "Tracklists", slug: "guides/tracklists" },
            { label: "Editing tracklists", slug: "guides/editing-tracklists" },
          ],
        },
        {
          label: "Reference",
          items: [
            { label: "parse and ParsedTrack", slug: "reference/parse" },
            { label: "Options", slug: "reference/options" },
            { label: "Other functions", slug: "reference/functions" },
            { label: "Tracklist API", slug: "reference/tracklist" },
            { label: "Warnings", slug: "reference/warnings" },
            { label: "Specification", slug: "reference/spec" },
          ],
        },
        {
          label: "Project",
          items: [
            { label: "How it works", slug: "project/how-it-works" },
            { label: "How it's tested", slug: "project/testing" },
            { label: "Ports", slug: "project/ports" },
            { label: "Compared to others", slug: "project/comparison" },
            { label: "Limitations and roadmap", slug: "project/roadmap" },
            { label: "Changelog", slug: "project/changelog" },
            { label: "Contributing", slug: "project/contributing" },
          ],
        },
      ],
    }),
  ],
});
