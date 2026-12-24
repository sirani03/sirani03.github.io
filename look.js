// SIRANI — each client's own look
// A look = { bg, acc, acc2, text, font, style, corner, logoColors }
const LOOK_FONTS = {
  elegant: { label:"Elegant (serif)", css:"'Cormorant Garamond', 'Noto Serif Ethiopic', Georgia, serif", q:"Cormorant+Garamond:wght@500", card:'500 {}px "Cormorant Garamond", "Noto Serif Ethiopic", serif', size:42 },
  modern:  { label:"Modern (clean)", css:"Inter, 'Noto Sans Ethiopic', system-ui, sans-serif", q:"Inter:wght@400;500", card:'500 {}px Inter, "Noto Sans Ethiopic", sans-serif', size:34 },
  soft:    { label:"Soft (rounded)", css:"Nunito, 'Noto Sans Ethiopic', system-ui, sans-serif", q:"Nunito:wght@700", card:'700 {}px Nunito, "Noto Sans Ethiopic", sans-serif', size:36 },
  strong:  { label:"Strong (bold)", css:"Oswald, 'Noto Sans Ethiopic', Impact, sans-serif", q:"Oswald:wght@600", card:'600 {}px Oswald, "Noto Sans Ethiopic", sans-serif', size:38 }
};
const LOOK_STYLES = { plain:"Plain", glow:"Soft glow", gradient:"Smooth colour fade", lines:"Fine lines", dots:"Small dots" };
const LOOK_CORNERS = { round:"Rounded", sharp:"Sharp", pill:"Very round" };
const PRESETS = {
  ice:       { bg:"#03060f", acc:"#8fd8f2", acc2:"#8fd8f2", text:"#e4f2ff", font:"elegant", style:"plain", corner:"round" },
  gold:      { bg:"#0b0806", acc:"#d9b26a", acc2:"#d9b26a", text:"#f3d08b", font:"elegant", style:"plain", corner:"round" },
  rose:      { bg:"#1a0710", acc:"#e7a9a0", acc2:"#e7a9a0", text:"#ffc9be", font:"elegant", style:"plain", corner:"round" },
  emerald:   { bg:"#03120c", acc:"#5fd3a0", acc2:"#5fd3a0", text:"#c9f5de", font:"elegant", style:"plain", corner:"round" },
  champagne: { bg:"#060b1a", acc:"#e6d3a3", acc2:"#e6d3a3", text:"#f5e6bf", font:"elegant", style:"plain", corner:"round" }
};
const lkRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const lkHex = a => "#" + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
const lkMix = (a, b, k) => lkHex(lkRgb(a).map((v, i) => v + (lkRgb(b)[i] - v) * k));
const lkLum = h => { const c = lkRgb(h); return c[0] * .3 + c[1] * .59 + c[2] * .11; };
const lkSat = c => { const M = Math.max(...c), m = Math.min(...c); return M ? (M - m) / M : 0; };
// Moves a colour towards white (dark page) or black (light page) until it can be read on the background
function lkReadable(col, bg, need) {
  const to = lkLum(bg) < 128 ? "#ffffff" : "#000000";
  for (let i = 0; i < 20 && Math.abs(lkLum(col) - lkLum(bg)) < need; i++) col = lkMix(col, to, .1);
  return col;
}
function safeLook(l) {
  if (!l || typeof l !== "object") return null;
  const ok = v => /^#[0-9a-f]{6}$/i.test(v || "");
  if (!ok(l.bg) || !ok(l.acc) || !ok(l.text)) return null;
  return { bg:l.bg, acc:l.acc, acc2: ok(l.acc2) ? l.acc2 : l.acc, text:l.text, font: LOOK_FONTS[l.font] ? l.font : "elegant",
    style: LOOK_STYLES[l.style] ? l.style : "plain", corner: LOOK_CORNERS[l.corner] ? l.corner : "round", logoColors: !!l.logoColors };
}

// All the page colours that follow from a look
function lookVars(l) {
  const dark = lkLum(l.bg) < 128, acc = lkReadable(l.acc, l.bg, 60), acc2 = lkReadable(l.acc2, l.bg, 60), text = lkReadable(l.text, l.bg, 130);
  const onBtn = lkLum(acc) > 140 ? "#0b0b0c" : "#ffffff";
  const a = (h, o) => "rgba(" + lkRgb(h).join(",") + "," + o + ")", g = dark ? .20 : .16;
  const art = { plain:"none",
    glow:"radial-gradient(90% 420px at 50% 60px, " + a(acc, g) + ", transparent 70%), radial-gradient(70% 380px at 50% 100%, " + a(acc2, g * .6) + ", transparent 70%)",
    gradient:"linear-gradient(165deg, " + a(acc, g * 1.3) + ", transparent 45%, " + a(acc2, g * 1.2) + ")",
    lines:"repeating-linear-gradient(115deg, " + a(acc, .10) + " 0 1px, transparent 1px 14px)",
    dots:"radial-gradient(" + a(acc, .20) + " 1.3px, transparent 1.6px)" }[l.style];
  return { "--bg":l.bg, "--panel":lkMix(l.bg, text, dark ? .06 : .045), "--acc":acc, "--link":lkReadable(l.acc, l.bg, 125), "--acc2":acc2, "--text":text, "--muted":lkMix(text, l.bg, .32), "--btn":acc, "--onbtn":onBtn,
    "--head":LOOK_FONTS[l.font].css, "--headsize":LOOK_FONTS[l.font].size + "px", "--r":{ round:"14px", sharp:"3px", pill:"28px" }[l.corner], "--art":art, "--artsize": l.style === "dots" ? "20px 20px" : "auto" };
}
function loadLookFont(l) {
  const id = "font-" + l.font; if (document.getElementById(id)) return;
  const e = document.createElement("link"); e.id = id; e.rel = "stylesheet"; e.href = "https://fonts.googleapis.com/css2?family=" + LOOK_FONTS[l.font].q + "&display=swap"; document.head.appendChild(e);
}
function applyLook(el, l) { loadLookFont(l); const v = lookVars(l); Object.keys(v).forEach(k => el.style.setProperty(k, v[k])); }

// Loads a picture file into a canvas, at most max px wide or high
function pictureToCanvas(file, max) {
  return new Promise(function (ok, no) {
    const u = URL.createObjectURL(file), i = new Image();
    i.onload = function () { const k = Math.min(1, max / Math.max(i.width, i.height)), c = document.createElement("canvas"); c.width = Math.max(1, Math.round(i.width * k)); c.height = Math.max(1, Math.round(i.height * k));
      const x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c); };
    i.onerror = function () { no(new Error("This picture can't be opened. Try a JPG or PNG.")); }; i.src = u;
  });
}
function squareJpeg(src, S, quality) {
  const c = document.createElement("canvas"), m = Math.min(src.width, src.height); c.width = c.height = S; const x = c.getContext("2d");
  x.fillStyle = "#fff"; x.fillRect(0, 0, S, S); x.imageSmoothingQuality = "high"; x.drawImage(src, (src.width - m) / 2, (src.height - m) / 2, m, m, 0, 0, S, S); return c.toDataURL("image/jpeg", quality);
}
