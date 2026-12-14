import { escapeHtml } from '../lib/text.js';

export interface LayoutOptions {
  title: string;
  body: string;
  /** Extra tags for <head>, already safe HTML. */
  head?: string;
  /** Two-column pages (checkout) use the wide frame; everything else reads in one column. */
  wide?: boolean;
}

/** Page shell shared by every server-rendered page: light/dark, phone width, test-mode notice. */
export function layoutView({ title, body, head = '', wide = false }: LayoutOptions): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="robots" content="noindex">
<title>${escapeHtml(title)} · Trail &amp; Travel Demo Store</title>
<style>${STYLES}</style>
${head}
</head>
<body${wide ? ' class="wide"' : ''}>
<p class="testmode">Stripe test mode · no real charges</p>
<header class="top">
  <div class="top-inner">
    <a class="brand" href="/">Trail &amp; Travel <span>Demo Store</span></a>
  </div>
</header>
<main>${body}</main>
</body>
</html>`;
}

/** Small inline icons, one stroke weight, sized by the surrounding text. */
export const ICONS = {
  check:
    '<svg class="icon" viewBox="0 0 20 20" aria-hidden="true"><path d="M4.5 10.5l3.5 3.5 7.5-8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  alert:
    '<svg class="icon" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 6.5v4.5M10 14h.01M8.6 3.4L2.3 14.6A1.6 1.6 0 0 0 3.7 17h12.6a1.6 1.6 0 0 0 1.4-2.4L11.4 3.4a1.6 1.6 0 0 0-2.8 0z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};

const STYLES = `
:root{color-scheme:light dark;
--bg:light-dark(#f5f6f8,#0f1114);--card:light-dark(#fff,#181b1f);--text:light-dark(#121418,#eceef1);
--muted:light-dark(#59616c,#a3abb5);--line:light-dark(#dde1e6,#2d3238);
--accent:light-dark(#13603c,#4cc38a);--accent-hover:light-dark(#0e4d30,#6fd6a0);--on-accent:light-dark(#fff,#06200f);
--ok-bg:light-dark(#e8f5ed,#12261b);--ok:light-dark(#13603c,#6fd6a0);
--held-bg:light-dark(#fff4dd,#2b2112);--held:light-dark(#8a5300,#f0b45a);
--danger:light-dark(#a1261b,#ff8a7f);--font:system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",sans-serif}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;font:16px/1.5 var(--font);background:var(--bg);color:var(--text);caret-color:var(--accent)}
::selection{background:light-dark(#cfe8da,#1f4a33);color:var(--text)}
:focus-visible{outline:2px solid var(--accent);outline-offset:2px;border-radius:4px}
a{color:var(--accent);text-underline-offset:3px}
.top{background:var(--card);border-bottom:1px solid var(--line)}
body{--page:648px}body.wide{--page:1088px}
.testmode{margin:0;padding:6px 16px;text-align:center;font-size:13px;font-weight:600;background:var(--text);color:var(--card)}
.top-inner{max-width:var(--page);margin:0 auto;padding:16px 24px;display:flex;align-items:center}
.brand{font-size:20px;font-weight:700;letter-spacing:-0.01em;color:var(--text);text-decoration:none;display:flex;align-items:center;gap:12px}
.brand span{font-weight:400;color:var(--muted);padding-left:12px;border-left:1px solid var(--line)}
main{max-width:var(--page);margin:0 auto;padding:32px 24px 48px}
.card{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:28px}
.card + .card,.card + .foot{margin-top:16px}
h1{font-size:24px;line-height:1.25;letter-spacing:-0.01em;margin:0 0 8px;text-wrap:balance}
h2{font-size:22px;line-height:1.3;margin:0 0 6px}
p{margin:0}
.muted{color:var(--muted)}
.small{font-size:14px}
.num{font-variant-numeric:tabular-nums}
.icon{width:1.25em;height:1.25em;flex:none}
.note{display:flex;gap:10px;align-items:center;padding:12px 14px;border-radius:8px;font-size:15px}
.note.ok{background:var(--ok-bg);color:var(--ok)}
.note.warn{background:var(--held-bg);color:var(--held)}
.foot{font-size:14px;color:var(--muted);text-align:center}
button,.button{font:inherit;font-weight:600;display:block;width:100%;padding:13px 16px;border-radius:8px;border:1px solid transparent;
cursor:pointer;background:var(--accent);color:var(--on-accent);text-align:center;text-decoration:none;transition:background-color .15s ease-out}
button:hover,.button:hover{background:var(--accent-hover)}
button.secondary{background:transparent;color:var(--danger);border-color:var(--line)}
button.secondary:hover{background:light-dark(#fbeceb,#2a1715)}
button:disabled{opacity:.6;cursor:progress}
code{font:14px/1.4 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;word-break:break-all}
/* Checkout */
.checkout{display:grid;grid-template-columns:1fr 1fr;gap:24px;align-items:start}
.checkout .card + .card{margin-top:0}
.product{display:flex;gap:20px;align-items:flex-start}
.product img{width:160px;height:160px;object-fit:cover;border-radius:10px;flex:none;background:var(--line)}
.product .muted{font-size:15px}
.product .eta{margin-top:10px}
.stock{font-size:15px;font-weight:600;color:var(--ok);margin-top:2px}
.stock.low{color:var(--text)}
.rows{width:100%;border-collapse:collapse;margin:24px 0 20px;border-top:1px solid var(--line)}
.rows th{font-weight:400;text-align:left;padding:8px 0 0}
.rows td{text-align:right;padding:8px 0 0}
.rows tr:first-child > *{padding-top:16px}
.rows tr:nth-last-child(2) > *{padding-bottom:16px}
.rows tr.total > *{border-top:1px solid var(--line);padding-top:16px;vertical-align:baseline}
.rows tr.total th{font-size:18px;font-weight:700}
.rows tr.total td{font-size:34px;line-height:1.1;font-weight:700;letter-spacing:-0.02em}
.pay > .muted{margin-bottom:20px}
#payment-element{margin:0 0 20px;min-height:180px}
.error{color:var(--danger);font-size:14px;min-height:1.5em;margin-top:8px}
/* Order */
.status{font-size:28px;margin-bottom:6px}
.status.authorized{color:var(--held)}.status.captured{color:var(--ok)}.status.canceled{color:var(--muted)}
.track{list-style:none;display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:24px 0;padding:0}
.track li{display:flex;flex-direction:column;gap:8px;font-size:14px;color:var(--muted)}
.track .bar{height:6px;border-radius:3px;background:var(--line);transition:background-color .2s ease-out}
.track .label{display:flex;gap:4px;align-items:center;font-weight:600}
.track .label .icon{width:1.1em;height:1.1em}
.track .done{color:var(--text)}.track .done .bar{background:var(--accent)}
.track .current{color:var(--held)}.track .current .bar{background:var(--held)}
.track .stopped{color:var(--danger)}.track .stopped .bar{background:var(--danger)}
.track .released{color:var(--text)}.track .released .bar{background:var(--muted)}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.facts{margin:0;border-top:1px solid var(--line)}
.facts div{display:flex;justify-content:space-between;align-items:baseline;gap:16px;padding:12px 0;border-bottom:1px solid var(--line)}
.facts dt{color:var(--muted)}.facts dd{margin:0;text-align:right;font-weight:600}
.facts .total dd{font-size:24px;line-height:1.2}
.supplier{margin-top:24px}
.actions{display:grid;grid-template-columns:1.4fr 1fr;gap:12px;margin-top:10px}
.retry{margin-top:24px}
/* Home and messages */
.next{margin-top:16px}
.home h2{font-size:18px;margin-top:28px}
.connector{padding:12px 14px;border:1px solid var(--line);border-radius:8px;background:var(--bg);margin:4px 0 10px}
@media (max-width:860px){.checkout{grid-template-columns:1fr;gap:16px}}
@media (max-width:640px){
  .product{gap:14px}.product img{width:96px;height:96px}
  .rows tr.total td{font-size:30px}.status{font-size:24px}
  .actions{grid-template-columns:1fr}
}
@media (max-width:640px){
  .top-inner{padding:12px 16px}.brand{font-size:18px}
  main{padding:20px 16px 40px}.card{padding:20px}h1{font-size:22px}h2{font-size:20px}
}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
`;
