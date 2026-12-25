// Shared by all pages. No tracking, no storage, no libraries.
const WHATSAPP = "919705533200";
const $ = (id) => document.getElementById(id);
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

// Ads can link with ?utm_source=instagram, so the office sees where a person came from.
const SOURCES = { instagram: "Instagram", facebook: "Facebook", linkedin: "LinkedIn", google: "Google", whatsapp: "WhatsApp", youtube: "YouTube" };
const query = new URLSearchParams(location.search);
const from = SOURCES[(query.get("utm_source") || "").toLowerCase()];

function waLink({ topic, name, msg }) {
  const lines = ["Namaste Kadel."];
  if (name) lines.push(`My name is ${name}.`);
  lines.push(`${/^(Please|I) /.test(topic) ? "" : "I need help with: "}${topic}.`);
  if (msg) lines.push(msg);
  if (from) lines.push(`(I found you on ${from})`);
  return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(lines.join("\n"))}`;
}

// Every green button opens WhatsApp with the right message already written.
document.querySelectorAll("a[data-topic]").forEach((a) => {
  a.href = waLink({ topic: a.dataset.topic });
  a.target = "_blank";
  a.rel = "noopener";
});
// Keep the source when the person moves to another page.
if (from) document.querySelectorAll('a[href*=".html"]').forEach((a) => {
  const u = new URL(a.href);
  if (u.origin === location.origin) { u.searchParams.set("utm_source", query.get("utm_source")); a.href = u; }
});

$("enquiry")?.addEventListener("submit", (e) => {
  e.preventDefault();
  const url = waLink({ name: $("name").value.trim(), topic: $("topic").value, msg: $("msg").value.trim() });
  const w = window.open(url, "_blank");
  if (w) w.opener = null; else location.href = url;
});

// The factory from our film is rebuilt only as far as the cover goes.
if ($("insured")) {
  const art = $("factory"), ctx = art.getContext("2d"), N = 24, frames = [];
  let want = 12, shown = -1;
  const paint = () => {
    for (let d = 0; d < N; d++) for (const i of [want - d, want + d]) if (frames[i]?.ready) {
      if (i !== shown) { ctx.drawImage(frames[i], 0, 0, art.width, art.height); shown = i; }
      return;
    }
  };
  const drawGap = () => {
    const insured = +$("insured").value, rebuild = +$("rebuild").value, gap = rebuild - insured, part = Math.min(1, insured / rebuild);
    $("insuredOut").textContent = `₹${insured} crore`;
    $("rebuildOut").textContent = `₹${rebuild} crore`;
    $("gapBar").style.width = `${part * 100}%`;
    const b = document.createElement("b");
    b.textContent = gap > 0 ? `₹${gap} crore` : "No gap";
    $("gapText").replaceChildren(b, gap > 0 ? " may not be covered." : " in this example.");
    $("factoryNote").textContent = part >= 1 ? "The whole factory can be rebuilt." : part === 0.5 ? "Only half the factory can be rebuilt." : `Only about ${Math.round(part * 100)}% of the factory can be rebuilt.`;
    want = Math.round(part * (N - 1)); paint();
  };
  $("insured").addEventListener("input", drawGap);
  $("rebuild").addEventListener("input", drawGap);
  new IntersectionObserver(([e], io) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    const order = [12, 0, 23, 6, 18]; for (let i = 0; i < N; i++) if (!order.includes(i)) order.push(i);
    order.forEach((i) => { const im = new Image(); im.onload = () => { im.ready = true; paint(); }; im.src = `images/factory/${String(i + 1).padStart(2, "0")}.webp`; frames[i] = im; });
  }, { rootMargin: "60% 0px" }).observe(art);
  drawGap();
}

// The header turns solid as soon as the page moves. The phone bar appears after the first screen.
const first = document.querySelector(".hero, .covers-top, .factory-top, .claims-top, .paper-top"), bar = document.querySelector(".top"), dock = document.querySelector(".dock");
new IntersectionObserver(([e]) => {
  dock.classList.toggle("show", !e.isIntersecting);
}, { rootMargin: "-80px 0px 0px" }).observe(first);

// On the claims page, the phone bar offers claim help instead.
const claims = document.querySelector(".claims"), ask = dock.querySelector("[data-topic]");
if (claims) {
  const usual = { text: ask.textContent, href: ask.href };
  new IntersectionObserver(([e]) => {
    ask.textContent = e.isIntersecting ? "Send claim photos" : usual.text;
    ask.href = e.isIntersecting ? waLink({ topic: "A claim. I will send my name and photos" }) : usual.href;
  }, { rootMargin: "-45% 0px -45% 0px" }).observe(claims);
}

// On a phone the logo row slides away while reading down, and returns when the person scrolls up. The menu row stays.
let last = scrollY;
const solid = () => {
  bar.classList.toggle("solid", scrollY > 24);
  if (Math.abs(scrollY - last) > 6) { bar.classList.toggle("tuck", scrollY > last && scrollY > 200); last = scrollY; }
};
addEventListener("scroll", solid, { passive: true }); solid();

const heroVideo = $("heroVideo");
if (heroVideo) {
  if (calm || navigator.connection?.saveData) { heroVideo.removeAttribute("autoplay"); heroVideo.pause(); }
  else new IntersectionObserver(([e]) => { if (e.isIntersecting) heroVideo.play().catch(() => {}); else heroVideo.pause(); }).observe(heroVideo);
}
// Only one clip plays at a time.
const clips = [...document.querySelectorAll("video[controls]")];
clips.forEach((v) => v.addEventListener("play", () => clips.forEach((o) => o !== v && o.pause())));

// The two 3D places play as the person scrolls. Their files are fetched quietly once the page has settled,
// each is drawn when it is near, and it is cleared from memory when it is far.
const canDraw = () => { try { const c = document.createElement("canvas").getContext("webgl2"); c?.getExtension("WEBGL_lose_context")?.loseContext(); return !!c; } catch { return false; } };
const whenIdle = (f) => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 2500 }) : setTimeout(f, 600));
const settled = new Promise((ok) => { const go = () => whenIdle(ok); if (document.readyState === "complete") go(); else addEventListener("load", go, { once: true }); });
const quiet = (which) => settled.then(() => import("./scene.js")).then((m) => m.prepare(which)).catch(() => {});
const journeys = [...document.querySelectorAll(".journey")];
if (journeys.length && (calm || navigator.connection?.saveData || !canDraw())) journeys.forEach((j) => j.classList.add("still", "near"));
else journeys.forEach((journey) => {
  const stage = journey.querySelector(".stage"), beats = [...stage.querySelectorAll(".beat")];
  let view = null, loading = false, failed = false; const pass = journey.classList.contains("pass");
  const box = () => journey.getBoundingClientRect();
  const visible = () => { const b = box(); return !document.hidden && b.bottom > 0 && b.top < innerHeight; };
  const update = () => {
    const b = box(), p = Math.min(1, Math.max(0, pass ? (innerHeight - b.top) / (innerHeight + b.height) : -b.top / Math.max(1, b.height - stage.offsetHeight)));
    view?.set(p);
    beats.forEach((el) => {
      const o = Math.min(1, Math.max(0, Math.min((p - el.dataset.from) / 0.05, (el.dataset.to - p) / 0.05)));
      el.style.opacity = o; el.style.visibility = o ? "visible" : "hidden";
    });
  };
  const load = async () => {
    if (view || loading || failed) return;
    loading = true;
    try {
      // a fresh canvas each time, because a cleared one cannot be used again
      const old = stage.querySelector("canvas"), canvas = document.createElement("canvas");
      canvas.setAttribute("aria-hidden", "true"); old.replaceWith(canvas);
      const { start } = await import("./scene.js");
      view = await start({ canvas, which: journey.dataset.scene, pass, onReady: () => stage.classList.add("ready") });
      journey.view = view; update(); view.run(visible());
    } catch (err) {
      failed = true; console.warn("3D scene not available", err); journey.classList.add("still");
    }
    loading = false;
  };
  const clear = () => { if (!view) return; stage.classList.remove("ready"); view.dispose(); view = journey.view = null; };
  new IntersectionObserver(([e]) => e.isIntersecting && load(), { rootMargin: "120% 0px" }).observe(journey);
  new IntersectionObserver(([e], io) => { if (e.isIntersecting) { io.disconnect(); journey.classList.add("near"); quiet(journey.dataset.scene); } }, { rootMargin: "500% 0px" }).observe(journey);
  new IntersectionObserver(([e]) => !e.isIntersecting && clear(), { rootMargin: "320% 0px" }).observe(journey);
  new IntersectionObserver(() => view?.run(visible())).observe(journey);
  document.addEventListener("visibilitychange", () => view?.run(visible()));
  addEventListener("scroll", update, { passive: true });
  addEventListener("resize", update);
  update();
});
