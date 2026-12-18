const template = document.createElement('template');
template.innerHTML = `<style>
:host{
  display:block;
  color-scheme:dark;
  --bg:#131416; --ink:#f0f1f3; --sub:#b0b4bc; --line:#474c55;
  --acc:#8aaeff; --node:#22252a; --src:#2b2e34;
}
*{box-sizing:border-box;min-width:0}
:host{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 Geist,system-ui,sans-serif;overflow-x:clip;-webkit-font-smoothing:antialiased}
h1,h2,p,ul{margin:0}
button{font:inherit;color:inherit;cursor:pointer;border:0;background:none}
:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
code{font-family:"Geist Mono",ui-monospace,monospace;font-size:.88em}
.wrap{display:flex;flex-direction:column;min-height:var(--flow-viewport,100vh);width:100%;margin:0;padding:clamp(16px,2vw,32px)}
.bar{display:flex;flex-wrap:wrap;align-items:center;gap:10px 16px;margin-bottom:12px}
.bar h1{font-family:"Geist Mono",ui-monospace,monospace;font-size:18px;font-weight:600;letter-spacing:-.01em}
.bar .hint{color:var(--sub);font-size:13px}
.sp{flex:1}
.ctl{display:flex;align-items:center;flex-wrap:wrap;gap:4px}
.btn{position:relative;min-width:28px;height:26px;padding:2px 8px;border-radius:4px;background:var(--node);font:500 12px/1 Geist,system-ui,sans-serif}
.btn.primary{background:#fff;color:#101829}
.btn:hover,.links button:hover{box-shadow:inset 0 0 0 1px var(--acc)}
.grid{flex:1;display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:1fr auto;gap:12px}
.chart{align-self:center;overflow-x:auto;overscroll-behavior-x:contain;scrollbar-width:thin}
.chart svg{display:block;width:60%;min-width:558px;height:auto;margin-inline:auto}
.bandlabel{fill:var(--sub);font:500 13px "Geist Mono",monospace}
.edge{fill:none;stroke:var(--line);stroke-width:2;transition:stroke .25s,opacity .25s}
.edge.lit{stroke:var(--acc);stroke-width:3}
.dim .edge:not(.lit){opacity:.35}
.elabel{fill:var(--acc);font:500 12px "Geist Mono",monospace;paint-order:stroke;stroke:var(--bg);stroke-width:5px;opacity:0;transition:opacity .25s;pointer-events:none}
.elabel.lit{opacity:1}
.nd{cursor:pointer;outline:none;transition:opacity .25s}
.nd rect.b{fill:var(--node);stroke:var(--line);stroke-width:1.5;transition:stroke .2s}
.nd.src rect.b{fill:var(--src)}
.nd:hover rect.b{stroke:var(--ink)}
.nd:focus-visible rect.b{stroke:var(--acc);stroke-width:2.5}
.nd.on rect.b{stroke:var(--acc);stroke-width:3}
.nd.near rect.b{stroke:var(--acc)}
.dim .nd:not(.on):not(.near){opacity:.72}
.nd .t{fill:var(--ink);font:600 15px Geist,sans-serif}
.nd .s{fill:var(--sub);font:400 11.5px "Geist Mono",monospace}
.nd .num{fill:var(--bg);font:600 11px "Geist Mono",monospace}
.nd circle.nb{fill:var(--ink)}
.nd.on circle.nb{fill:var(--acc)}
.pkt{fill:var(--acc);pointer-events:none}
.panel{max-width:76ch;padding:0 0 4px;font:400 12px/1.45 Geist,system-ui,sans-serif;overflow-wrap:anywhere}
.panel h2{font-size:14px;line-height:1.3;margin:2px 0 4px;font-weight:600}
.kind,.sec h3{font:500 11px/1.4 "Geist Mono",monospace}
.kind{color:var(--acc)}
.sec{margin-top:7px}
.sec h3{color:var(--sub);margin:0 0 3px}
.sec ul{padding-left:16px}
.chips,.links{display:flex;flex-wrap:wrap;gap:4px}
.chip,.links button{background:var(--node);border-radius:4px;padding:2px 6px}
.chip,.panel code{font:400 11px/1.5 "Geist Mono",monospace}
.links button{min-height:24px;color:var(--acc);font-size:12px}
.rule{margin-top:8px;color:var(--sub)}
.empty p{color:var(--sub);margin-top:3px}
@media(max-width:1000px){
  .nd .t{font-size:16px}
  .nd .s,.elabel{font-size:14px}
}
@media(pointer:coarse){
  .ctl{column-gap:8px;row-gap:16px;padding-block:9px}
  .btn{min-width:36px}
  .btn::after{content:"";position:absolute;inset:-9px -4px}
  .links button{min-height:32px}
}
@media(prefers-reduced-motion:reduce){*{transition:none!important}}
</style>
<div class="wrap">
  <div class="bar">
    <h1>Try my agentic workflow</h1>
    <span class="hint">Click a node to see what happens there. Press Start to walk through the ten steps.</span>
    <span class="sp"></span>
    <div class="ctl">
      <button class="btn" id="prev" type="button" aria-label="Previous step">←</button>
      <button class="btn primary" id="play" type="button">Start</button>
      <button class="btn" id="next" type="button" aria-label="Next step">→</button>
      <button class="btn" id="reset" type="button">Reset</button>
    </div>
  </div>
  <div class="grid">
    <div class="chart"><svg id="svg" viewBox="0 0 1200 620" role="group" aria-label="Flow chart of the agentic design workflow"></svg></div>
    <aside class="panel" id="panel" aria-live="polite"></aside>
  </div>
</div>`;

class UpkeptDesignWorkflow extends HTMLElement {
  connectedCallback() {
    const root = this.shadowRoot || this.attachShadow({ mode: 'open' });
    root.replaceChildren(template.content.cloneNode(true));
    this.stopWorkflow = initializeWorkflow(root);
  }

  disconnectedCallback() {
    this.stopWorkflow();
  }
}

function initializeWorkflow(root) {
  const NS = "http://www.w3.org/2000/svg";
  const W = 178, H = 42;
  const N = {
    jira:   { x: 160,  y: 70,  t: "Jira", s: "tickets · criteria", src: 1 },
    ph:     { x: 470,  y: 70,  t: "PostHog", s: "MCP · read-only", src: 1 },
    sb:     { x: 810,  y: 70,  t: "Storybook", s: "design system", src: 1 },
    prodR:  { x: 1090, y: 70,  t: "Prod repo", s: "read-only clone", src: 1 },
    intent: { x: 160,  y: 245, t: "Intent", s: "specs-to-intent", n: 1 },
    refine: { x: 420,  y: 245, t: "Refinement", s: "intent-to-refinement", n: 2 },
    options:{ x: 680,  y: 245, t: "Options", s: "intent-to-specs", n: 3 },
    demo:   { x: 940,  y: 245, t: "Expo demo", s: "upkept-designer", n: 4 },
    cross:  { x: 940,  y: 365, t: "Cross-check", s: "design-crosscheck", n: 5 },
    qa:     { x: 680,  y: 365, t: "Design QA", s: "upkept-design-qa", n: 6 },
    handoff:{ x: 420,  y: 365, t: "Handoff", s: "dev-handoff", n: 7 },
    mcp:    { x: 420,  y: 545, t: "upkept-design MCP", s: "get_design", n: 8 },
    build:  { x: 810,  y: 545, t: "Build", s: "prod repo · PR", n: 9 },
    stage:  { x: 1090, y: 545, t: "Stage QA", s: "stage-qa", n: 10 }
  };
  const r = (k) => N[k].x + W / 2, l = (k) => N[k].x - W / 2, top = (k) => N[k].y - H / 2, bot = (k) => N[k].y + H / 2;
  const E = [
    { a: "jira", b: "intent", d: () => `M${N.jira.x},${bot("jira")} L${N.intent.x},${top("intent")}`, lab: "ticket", at: [172, 160] },
    { a: "ph", b: "intent", d: () => `M${N.ph.x - 40},${bot("ph")} C${N.ph.x - 40},170 ${N.intent.x + 60},170 ${N.intent.x + 60},${top("intent")}`, lab: "usage evidence", at: [262, 168] },
    { a: "ph", b: "options", d: () => `M${N.ph.x + 40},${bot("ph")} C${N.ph.x + 40},170 ${N.options.x - 40},170 ${N.options.x - 40},${top("options")}`, lab: "hypothesis events", at: [520, 168] },
    { a: "sb", b: "demo", d: () => `M${N.sb.x + 40},${bot("sb")} C${N.sb.x + 40},170 ${N.demo.x - 20},170 ${N.demo.x - 20},${top("demo")}`, lab: "components · props", at: [860, 158] },
    { a: "sb", b: "qa", d: () => `M${N.sb.x - 6},${bot("sb")} L${N.sb.x - 6},${N.qa.y - 22} Q${N.sb.x - 6},${N.qa.y} ${r("qa")},${N.qa.y}`, lab: "guideline check", at: [700, 310] },
    { a: "sb", b: "build", d: () => `M${N.sb.x + 6},${bot("sb")} L${N.sb.x + 6},${top("build")}`, lab: "upkept-designer skill", at: [822, 470] },
    { a: "prodR", b: "cross", d: () => `M${N.prodR.x + 40},${bot("prodR")} C${N.prodR.x + 80},200 ${N.prodR.x + 80},${N.cross.y} ${r("cross")},${N.cross.y}`, lab: "sync-reference", at: [1080, 190] },
    { a: "intent", b: "refine", d: () => `M${r("intent")},${N.intent.y} L${l("refine")},${N.refine.y}` },
    { a: "refine", b: "options", d: () => `M${r("refine")},${N.refine.y} L${l("options")},${N.options.y}` },
    { a: "options", b: "demo", d: () => `M${r("options")},${N.options.y} L${l("demo")},${N.demo.y}` },
    { a: "demo", b: "cross", d: () => `M${N.demo.x},${bot("demo")} L${N.cross.x},${top("cross")}` },
    { a: "cross", b: "qa", d: () => `M${l("cross")},${N.cross.y} L${r("qa")},${N.qa.y}` },
    { a: "qa", b: "handoff", d: () => `M${l("qa")},${N.qa.y} L${r("handoff")},${N.handoff.y}` },
    { a: "handoff", b: "mcp", d: () => `M${N.handoff.x},${bot("handoff")} L${N.mcp.x},${top("mcp")}`, lab: "ready · merged to main", at: [432, 470] },
    { a: "mcp", b: "build", d: () => `M${r("mcp")},${N.mcp.y} L${l("build")},${N.build.y}`, lab: "get_design · get_acceptance", at: [520, 535] },
    { a: "build", b: "stage", d: () => `M${r("build")},${N.build.y} L${l("stage")},${N.stage.y}`, lab: "staging build", at: [912, 535] }
  ];

  const INFO = {
    jira: { kind: "Source", title: "Jira", lead: "Where the work starts. A ticket's description and success criteria become the intent, and design QA later checks each criterion.",
      skills: ["Atlassian MCP (read)"], out: ["Ticket text and success criteria", "Status of build stories"],
      ex: "ENG-2051: mobile lists need search, filter and sort.", rule: "Read-only. The agent quotes the ticket; it doesn't rewrite it." },
    ph: { kind: "Source · read-only MCP", title: "PostHog", lead: "Real usage, queried live. Numbers land in evidence files with the query, then get cited in the intent, the hypotheses and design QA.",
      skills: ["PostHog MCP (execute-sql)", "upkept-users-ingest"], out: ["evidence/analytics-*.md", "numbers cited in intent", "events for each hypothesis"],
      ex: "Dispatch's unassigned list: median 74 items, p90 191, loading 50 at a time.", rule: "Never create or change anything in PostHog. Query, cite, flag the caveats." },
    sb: { kind: "Source · design system", title: "Storybook", lead: "The AI reads the design system. A generated catalogue of every component, its variants, props and usage rules is shipped inside the upkept-designer plugin.",
      skills: ["upkept-designer", "Storybook catalogue", "tokens.json"], out: ["the right component and props", "gaps flagged as new asks"],
      ex: "The demo's chip row and filter sheet come from catalogue components, not hand-drawn UI.", rule: "Tokens, not values. If nothing fits, flag a design-system gap; never invent one." },
    prodR: { kind: "Source · read-only", title: "Prod repo", lead: "A read-only clone of the shipped app. sync-reference extracts its components, data contracts and endpoints into reference/.",
      skills: ["sync-reference", "upkept-business-rules"], out: ["reference/component-inventory.md", "reference/data-contracts.md", "business rules"],
      ex: "Finds the list pages by 50, so search has to hit the server.", rule: "The design repo never writes to the app clone." },
    intent: { kind: "Step 1 · design repo", title: "Intent", lead: "Problem, users, job and success criteria, captured before any design.",
      skills: ["specs-to-intent", "upkept-users"], out: ["plan/<ticket>/intent.md"],
      ex: "Who: chief engineers in morning triage. Job: find the work they need in a long list.", rule: "Cite or flag. Every claim traces to a source, or is marked [assumption] or [open]." },
    refine: { kind: "Step 2 · design repo", title: "Refinement", lead: "A Jira-ready description: scope, acceptance criteria, dependencies, and the open questions carried forward.",
      skills: ["intent-to-refinement"], out: ["plan/<ticket>/refinement.md"],
      ex: "Whether filters carry between To do and Dispatch stays [open] until refinement decides.", rule: "Open questions stay open. No tidy guesses." },
    options: { kind: "Step 3 · design repo", title: "Options", lead: "At least three genuinely different approaches, each with a testable hypothesis and the PostHog event that would prove it.",
      skills: ["intent-to-specs"], out: ["design/<ticket>/design-requirements.md", "design/<ticket>/design-solution.md"],
      ex: "“We believe the users would…” plus the event that measures it, per option.", rule: "Options, not proposals. No strawmen." },
    demo: { kind: "Step 4 · design repo", title: "Expo demo", lead: "The chosen option, built in the Expo demo app from Storybook components. It runs on a phone through Expo Go, with controls for role, connection and data.",
      skills: ["upkept-designer", "build-demo-app.js", "Puppeteer walks"], out: ["demo-app/features/<ticket>", "demo-app/verify/*.test.js"],
      ex: "Puppeteer walks check the demo does what the spec says.", rule: "Storybook components only. No hand-rolled dots, dividers or raw colours." },
    cross: { kind: "Step 5 · design repo", title: "Cross-check", lead: "Checks the direction against decisions, research, constraints, the role matrix, tokens and the shipped app.",
      skills: ["design-crosscheck", "sync-reference"], out: ["plan/<ticket>/crosscheck-*.md", "conflicts recorded as [open]"],
      ex: "Catches clashes with what's shipped before engineering does.", rule: "A cross-check that finds only agreement hasn't been run properly." },
    qa: { kind: "Step 6 · design repo", title: "Design QA", lead: "Scenario-based QA of the spec and the demo, before any product code. It uses personas, live PostHog data, the Jira criteria, a Storybook guideline check, an axe scan in both themes and a glossary check.",
      skills: ["upkept-design-qa", "design-qa", "upkept-users-digest"], out: ["design/<ticket>/qa/report.html", "results.json", "evidence/"],
      ex: "ENG-2136: 7 of 11 criteria met; light-theme contrast and a Spanish grammar error found before handoff.", rule: "QA produces findings. It doesn't authorise changes; Mia decides." },
    handoff: { kind: "Step 7 · design repo", title: "Handoff", lead: "One folder per ticket: a README header, a spec that tags every component [reuse], [change], [new] or [BE], acceptance steps, and a live guide.",
      skills: ["dev-handoff"], out: ["deliverable-front-end/<ticket>/README.md", "spec.md", "acceptance.md", "guide/"],
      ex: "Status goes draft-for-review → ready, then merges to main.", rule: "Reuse is named, novelty is declared. Never quietly invent a component or a field." },
    mcp: { kind: "Step 8 · bridge", title: "upkept-design MCP", lead: "Serves ready handoffs from main to any engineer's agent, through the upkept-designer plugin.",
      skills: ["get_design", "get_acceptance", "list_designs"], out: ["the spec, components, demo and skills for a ticket", "what done looks like"],
      ex: "/plugin install upkept-designer@upkept-design", rule: "Never resolve an [open] item in code. List it back to design." },
    build: { kind: "Step 9 · prod repo", title: "Build", lead: "The engineer's agent fetches the design, checks component props in the Storybook catalogue, and builds with the same components the demo used.",
      skills: ["upkept-designer", "design-from-ticket", "review-design", "audit-ui"], out: ["a pull request in the prod repo"],
      ex: "audit-ui checks the PR against the scenarios, the guidelines and WCAG 2.2 AA before merge.", rule: "Use only the components and paths the spec names." },
    stage: { kind: "Step 10 · staging", title: "Stage QA", lead: "Tests the built feature on a verified staging build against acceptance.md. Then PostHog measures the hypothesis after launch.",
      skills: ["stage-qa"], out: ["executed cases with evidence", "a prioritised To-improve table", "a scoped recommendation"],
      ex: "Closes the loop back to PostHog.", rule: "A local demo doesn't prove staging behaviour." }
  };

  const svg = root.getElementById("svg"), panel = root.getElementById("panel");
  const el = (t, a, p) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); (p || svg).appendChild(e); return e; };

  [["Design repo", 352, "t2"], ["am-upkept-design-core", 372, ""], ["skills · subagents", 390, ""]].forEach(([txt, y, c]) => { const e = el("text", { class: "bandlabel", x: 62, y }); e.textContent = txt; if (c) e.setAttribute("style", "fill:var(--ink);font:600 15px Geist,sans-serif"); });
  const gE = el("g", {}), gL = el("g", {}), gN = el("g", {}), gP = el("g", {});
  E.forEach((e, i) => {
    e.el = el("path", { class: "edge", d: e.d(), "marker-end": "" }, gE);
    if (e.lab) { e.t = el("text", { class: "elabel", x: e.at[0], y: e.at[1] }, gL); e.t.textContent = e.lab; }
  });
  for (const k in N) {
    const n = N[k];
    const g = el("g", { class: "nd" + (n.src ? " src" : ""), tabindex: 0, role: "button", "aria-label": `${n.t}: ${n.s}` }, gN);
    el("rect", { x: n.x - W / 2, y: n.y - 29, width: W, height: 58, fill: "transparent" }, g);
    el("rect", { class: "b", x: n.x - W / 2, y: n.y - H / 2, width: W, height: H, rx: 5 }, g);
    el("text", { class: "t", x: n.x, y: n.y - 3, "text-anchor": "middle" }, g).textContent = n.t;
    el("text", { class: "s", x: n.x, y: n.y + 13, "text-anchor": "middle" }, g).textContent = n.s;
    if (n.n) { el("circle", { class: "nb", cx: n.x - W / 2 + 4, cy: n.y - H / 2 + 4, r: 9 }, g); el("text", { class: "num", x: n.x - W / 2 + 4, y: n.y - H / 2 + 8, "text-anchor": "middle" }, g).textContent = n.n; }
    g.addEventListener("click", () => { stop(); select(k); });
    g.addEventListener("keydown", (ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); stop(); select(k); } });
    n.g = g;
  }

  const STEPS = Object.keys(N).filter((k) => N[k].n).sort((a, b) => N[a].n - N[b].n);
  let cur = null, timer = null;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  function select(k) {
    cur = k;
    svg.classList.add("dim");
    for (const j in N) N[j].g.classList.toggle("on", j === k), N[j].g.classList.remove("near");
    const lit = E.filter((e) => e.a === k || e.b === k);
    E.forEach((e) => { const on = lit.includes(e); e.el.classList.toggle("lit", on); e.t && e.t.classList.toggle("lit", on); });
    lit.forEach((e) => N[e.a === k ? e.b : e.a].g.classList.add("near"));
    packets(lit);
    render(k, lit);
    const chart = svg.parentElement;
    if (chart.scrollWidth > chart.clientWidth) {
      const node = N[k].g.getBoundingClientRect(), view = chart.getBoundingClientRect();
      if (node.left < view.left + 8 || node.right > view.right - 8) {
        chart.scrollLeft += (node.left + node.right - view.left - view.right) / 2;
      }
    }
  }
  function render(k, lit) {
    const i = INFO[k], n = N[k];
    const ins = lit.filter((e) => e.b === k).map((e) => e.a), outs = lit.filter((e) => e.a === k).map((e) => e.b);
    const link = (arr) => arr.map((j) => `<button type="button" data-go="${j}">${N[j].t}</button>`).join("");
    panel.innerHTML = `<div class="kind">${i.kind}</div><h2>${i.title}</h2><p class="lead">${i.lead}</p>
      <div class="sec"><h3>SKILLS AND TOOLS</h3><div class="chips">${i.skills.map((s) => `<span class="chip">${s}</span>`).join("")}</div></div>
      <div class="sec"><h3>PRODUCES</h3><ul>${i.out.map((o) => `<li><code>${o.replace(/</g, "&lt;")}</code></li>`).join("")}</ul></div>
      <div class="sec"><h3>EXAMPLE</h3><p>${i.ex}</p></div>
      ${ins.length ? `<div class="sec"><h3>COMES FROM</h3><div class="links">${link(ins)}</div></div>` : ""}
      ${outs.length ? `<div class="sec"><h3>FEEDS</h3><div class="links">${link(outs)}</div></div>` : ""}
      <p class="rule">${i.rule}</p>`;
    panel.querySelectorAll("[data-go]").forEach((b) => b.onclick = () => { stop(); select(b.dataset.go); });
  }
  function empty() {
    cur = null; svg.classList.remove("dim"); svg.parentElement.scrollLeft = 0;
    for (const j in N) N[j].g.classList.remove("on", "near");
    E.forEach((e) => { e.el.classList.remove("lit"); e.t && e.t.classList.remove("lit"); });
    packets([]);
    panel.innerHTML = `<div class="empty"><h2>How it works</h2>
      <p>Four sources feed seven design steps. Engineering retrieves the handoff through MCP, builds the feature and tests it on staging.</p></div>`;
  }

  let raf = null, active = [];
  function packets(edges) {
    gP.innerHTML = ""; active = [];
    if (reduce) return;
    edges.forEach((e) => { const len = e.el.getTotalLength(); for (let j = 0; j < 2; j++) active.push({ e, len, off: j / 2, c: el("circle", { class: "pkt", r: 5.5 }, gP) }); });
    if (!raf && active.length) raf = requestAnimationFrame(tick);
  }
  function tick(t) {
    if (!active.length) { raf = null; return; }
    active.forEach((p) => { const f = ((t / 1600) + p.off) % 1, pt = p.e.el.getPointAtLength(f * p.len); p.c.setAttribute("cx", pt.x); p.c.setAttribute("cy", pt.y); });
    raf = requestAnimationFrame(tick);
  }

  const playBtn = root.getElementById("play");
  function step(d) { const i = cur && N[cur].n ? STEPS.indexOf(cur) : -1; const ni = Math.min(STEPS.length - 1, Math.max(0, i + d)); select(STEPS[ni]); return ni; }
  function stop() { clearInterval(timer); timer = null; playBtn.textContent = "Start"; }
  playBtn.onclick = () => {
    if (timer) return stop();
    if (!cur || cur === "stage" || !N[cur].n) select(STEPS[0]); else step(1);
    playBtn.textContent = "Pause";
    timer = setInterval(() => { if (step(1) === STEPS.length - 1) stop(); }, 3200);
  };
  root.getElementById("next").onclick = () => { stop(); step(1); };
  root.getElementById("prev").onclick = () => { stop(); step(-1); };
  root.getElementById("reset").onclick = () => { stop(); empty(); };
  empty();
  return () => {
    stop();
    cancelAnimationFrame(raf);
  };
}

customElements.define('upkept-design-workflow', UpkeptDesignWorkflow);
