import { mkdir, writeFile } from "node:fs/promises";

// Original, locally served illustrations for the demo catalogue.
const art = {
  mouse: '<path d="M100 12c-28 0-43 23-43 54v17c0 27 18 42 43 42s43-15 43-42V66c0-31-15-54-43-54Z" fill="url(#object)"/><path d="M100 13v49M58 62h84"/><rect x="94" y="29" width="12" height="23" rx="6" fill="#334155"/>',
  hub: '<rect x="21" y="45" width="158" height="56" rx="15" fill="url(#object)"/><path d="M179 70h12q8 0 8-11V34" fill="none"/><rect x="188" y="23" width="19" height="17" rx="4" fill="#94a3b8"/><g fill="#334155"><rect x="40" y="63" width="28" height="17" rx="3"/><rect x="79" y="63" width="28" height="17" rx="3"/><rect x="119" y="67" width="34" height="9" rx="4"/></g>',
  headphones: '<path d="M38 83V66a62 62 0 0 1 124 0v17" fill="none" stroke-width="15"/><path d="M40 64a60 60 0 0 1 120 0" fill="none" stroke="#cbd5e1" stroke-width="5"/><rect x="27" y="70" width="35" height="53" rx="14" fill="url(#object)"/><rect x="138" y="70" width="35" height="53" rx="14" fill="url(#object)"/>',
  charger: '<rect x="57" y="12" width="86" height="114" rx="15" fill="url(#object)"/><path d="m106 34-24 37h17l-5 29 26-40h-18Z" fill="#fbbf24"/><path d="M82 116h36" stroke="#475569"/>',
  lamp: '<path d="M55 120h91q0-13-45-13t-46 13Z" fill="url(#object)"/><path d="m100 108 17-48-35-31" fill="none" stroke-width="10"/><circle cx="117" cy="60" r="7" fill="#94a3b8"/><path d="M55 40q10-36 48-27l12 16-56 25Z" fill="url(#object)"/><path d="m59 54 56-25" stroke="#fbbf24" stroke-width="6"/>',
  mug: '<path d="M137 45h17q23 0 23 22t-23 23h-18" fill="none" stroke-width="12"/><path d="M45 36h95v59q0 28-47 28T45 95Z" fill="url(#object)"/><ellipse cx="92" cy="36" rx="47" ry="12" fill="#64748b"/><ellipse cx="92" cy="36" rx="38" ry="7" fill="#9a653e"/>',
  basket: '<path d="M28 48h144l-15 66q-57 22-114 0Z" fill="url(#object)"/><ellipse cx="100" cy="48" rx="72" ry="16" fill="#b77948"/><path d="M44 69q56 19 112 0M48 83q52 18 104 0M52 98q48 16 96 0M67 58l8 61m25-56v60m32-65-8 61" fill="none" stroke="#a16235"/>',
  notebook: '<path d="m48 22 93-7 14 103-95 9Z" fill="#e2e8f0"/><path d="m43 15 93-7 14 103-95 9Z" fill="url(#object)"/><path d="m56 15 14 103" stroke="#475569"/><rect x="77" y="38" width="48" height="25" rx="4" fill="#f8fafc"/><path d="M85 47h32m-29 8h23" stroke="#94a3b8"/>',
  pens: '<g transform="rotate(-17 100 70)"><rect x="54" y="13" width="19" height="98" rx="7" fill="#38bdf8"/><path d="m54 108 10 17 9-17Z" fill="#cbd5e1"/></g><g><rect x="91" y="9" width="19" height="102" rx="7" fill="#a78bfa"/><path d="m91 108 10 17 9-17Z" fill="#cbd5e1"/></g><g transform="rotate(17 100 70)"><rect x="127" y="13" width="19" height="98" rx="7" fill="#fb7185"/><path d="m127 108 10 17 9-17Z" fill="#cbd5e1"/></g>',
  planner: '<rect x="42" y="18" width="116" height="107" rx="8" fill="url(#object)"/><path d="M43 45h114M73 46v78m29-78v78m28-78v78M44 70h112M44 96h112" stroke="#64748b"/><path d="M65 10v18m25-18v18m25-18v18m25-18v18" stroke-width="5"/>',
};
const items = [
  ["demo-el-01", "mouse", "blue"], ["demo-el-02", "hub", "blue"], ["demo-el-03", "headphones", "blue"], ["demo-el-04", "charger", "blue"],
  ["demo-hl-01", "lamp", "amber"], ["demo-hl-02", "mug", "amber"], ["demo-hl-03", "basket", "amber"],
  ["demo-st-01", "notebook", "violet"], ["demo-st-02", "pens", "violet"], ["demo-st-03", "planner", "violet"],
];
const colors = { blue: ["#dbeafe", "#93c5fd", "#60a5fa"], amber: ["#fef3c7", "#fdba74", "#f59e0b"], violet: ["#ede9fe", "#c4b5fd", "#a78bfa"] };
function svg(contents, color) {
  const [light, mid, dark] = colors[color];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 280"><defs><linearGradient id="bg" x2="1" y2="1"><stop stop-color="${light}"/><stop offset="1" stop-color="${mid}"/></linearGradient><linearGradient id="object" x2="1" y2="1"><stop stop-color="#f8fafc"/><stop offset=".55" stop-color="${dark}"/><stop offset="1" stop-color="#475569"/></linearGradient><pattern id="dots" width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.3" fill="#fff" opacity=".45"/></pattern></defs><rect width="400" height="280" rx="18" fill="url(#bg)"/><rect width="400" height="280" rx="18" fill="url(#dots)"/><ellipse cx="200" cy="235" rx="122" ry="15" fill="#334155" opacity=".13"/><g stroke="#334155" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${contents}</g></svg>`;
}
const directory = new URL("../public/catalogue-images/", import.meta.url);
await mkdir(directory, { recursive: true });
for (const [name, icon, color] of items) {
  await writeFile(new URL(`${name}.svg`, directory), svg(`<g transform="translate(85 45) scale(1.15)">${art[icon]}</g>`, color));
}
for (const [name, icons, color] of [["electronics", ["mouse", "headphones"], "blue"], ["home-living", ["lamp", "mug"], "amber"], ["stationery", ["notebook", "pens"], "violet"]]) {
  await writeFile(new URL(`${name}.svg`, directory), svg(`<g transform="translate(34 67) scale(.9)">${art[icons[0]]}</g><g transform="translate(190 75) scale(.85)">${art[icons[1]]}</g>`, color));
}
