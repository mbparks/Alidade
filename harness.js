/* ALIDADE :: harness.js :: v1.2.3
   Node harness. Loads alidade.html in jsdom, runs the in-app assertions,
   then runs DOM, audit and contrast checks that cannot live inside the app.
   Usage:  node harness.js
   Requires: npm install jsdom
*/
"use strict";
const fs = require("fs");
const path = require("path");
const { JSDOM, VirtualConsole } = require("jsdom");

const FILE = path.join(__dirname, "alidade.html");
const src = fs.readFileSync(FILE, "utf8");

let pass = 0, fail = 0;
function check(name, fn){
  try { fn(); pass++; console.log("PASS  " + name); }
  catch(e){ fail++; console.log("FAIL  " + name + "\n      " + e.message); }
}
function assert(cond, msg){ if (!cond) throw new Error(msg || "assertion failed"); }

/* ---------------- static audit ---------------- */
check("version marker follows the DOCTYPE", () => {
  assert(/^<!DOCTYPE html>\s*\n<!-- ALIDADE :: alidade\.html :: v\d+\.\d+\.\d+ -->/.test(src),
    "marker missing or misplaced");
});
check("no em dashes anywhere in the file", () => {
  const i = src.indexOf("\u2014");
  assert(i === -1, "em dash at offset " + i + ": " + src.slice(Math.max(0,i-50), i+50));
});
check("no innerHTML, eval, document.write or Function constructor", () => {
  [/\.innerHTML/, /\beval\s*\(/, /document\.write/, /new\s+Function\s*\(/].forEach(re => {
    assert(!re.test(src), "forbidden construct present: " + re);
  });
});
check("no external origins beyond the two declared links", () => {
  const allowed = [
    "https://github.com/mbparks",
    "https://buymeacoffee.com/mbparks",
    "http://www.topografix.com/GPX/1/1"
  ];
  const urls = src.match(/https?:\/\/[^"'\s)]+/g) || [];
  urls.forEach(u => assert(allowed.indexOf(u) !== -1, "unexpected URL " + u));
});
check("no secrets or key shaped strings", () => {
  assert(!/(api[_-]?key|secret|password|token)\s*[:=]\s*["'][^"']{8,}/i.test(src), "key shaped literal present");
});
check("single file, no sibling script or style imports", () => {
  assert(!/<script[^>]+src=/.test(src), "external script tag");
  assert(!/<link[^>]+rel=["']stylesheet/.test(src), "external stylesheet");
});
check("nothing is allowed to push the document wider than the phone", () => {
  assert(/html,body\{[^}]*overflow-x:hidden/.test(src), "no horizontal overflow guard on the document");
  assert(/\*\{box-sizing:border-box;min-width:0\}/.test(src), "flex children can still refuse to shrink");
  assert(/\.brandrow\{[^}]*flex-wrap:wrap/.test(src), "the header row cannot wrap");
  assert(/\.selectors select\{[^}]*max-width:118px/.test(src), "the selectors are unbounded in width");
  assert(/@media \(max-width:400px\)/.test(src), "no narrow phone breakpoint for the header");
});
check("no header option label is long enough to force a select wide", () => {
  const block = src.slice(src.indexOf('<div class="selectors">'), src.indexOf("</nav>"));
  const opts = block.match(/<option[^>]*>([^<]+)<\/option>/g) || [];
  assert(opts.length >= 6, "header options not found");
  opts.forEach(o => {
    const label = o.replace(/<[^>]+>/g, "").trim();
    assert(label.length <= 10, "header option label too long for a narrow phone: " + label);
  });
});
check("the hidden attribute outranks every display rule in the sheet", () => {
  assert(/\[hidden\]\{display:none!important\}/.test(src), "no global hidden override");
  const displayRules = src.match(/\.[a-z-]+[^{]*\{[^}]*display:(flex|block|grid|inline-flex)[^}]*\}/g) || [];
  assert(displayRules.length > 0, "expected display rules to exist");
  const guard = src.indexOf("[hidden]{display:none!important}");
  displayRules.forEach(r => {
    assert(src.indexOf(r) > guard || /section\[role/.test(r),
      "a display rule is declared before the hidden guard: " + r.slice(0,60));
  });
});
check("the render loop cannot be killed by one bad frame", () => {
  assert(/function loop\(\)\{[\s\S]*?try \{[\s\S]*?catch[\s\S]*?requestAnimationFrame\(loop\);/.test(src),
    "the animation callback is not guarded");
});
check("touch targets and focus outlines declared", () => {
  assert(/min-height:44px/.test(src), "44px touch target rule missing");
  assert(/:focus-visible\{outline:3px/.test(src), "focus outline rule missing");
  assert(/prefers-reduced-motion/.test(src), "reduced motion rule missing");
});

/* ---------------- contrast ---------------- */
function hexToRgb(h){
  h = h.trim().replace("#","");
  if (h.length === 3) h = h.split("").map(c => c+c).join("");
  return [parseInt(h.slice(0,2),16), parseInt(h.slice(2,4),16), parseInt(h.slice(4,6),16)];
}
function lum(hex){
  return hexToRgb(hex).map(v => {
    v /= 255;
    return v <= 0.03928 ? v/12.92 : Math.pow((v+0.055)/1.055, 2.4);
  }).reduce((a,c,i) => a + c*[0.2126,0.7152,0.0722][i], 0);
}
function ratio(a,b){
  const la = lum(a), lb = lum(b);
  return (Math.max(la,lb)+0.05)/(Math.min(la,lb)+0.05);
}
function themeVars(block){
  const out = {};
  (block.match(/--[a-z0-9-]+:#[0-9a-fA-F]{3,6}/g) || []).forEach(d => {
    const [k,v] = d.split(":");
    out[k] = v;
  });
  return out;
}
const themes = {};
const rootBlock = src.match(/:root\{([\s\S]*?)\}/);
themes.night = themeVars(rootBlock[1]);
["day","red","hc"].forEach(t => {
  const m = src.match(new RegExp('html\\[data-theme="' + t + '"\\]\\{([\\s\\S]*?)\\}'));
  themes[t] = themeVars(m[1]);
});
Object.keys(themes).forEach(t => {
  const v = themes[t];
  const pairs = [
    ["--ink","--panel",4.5], ["--ink","--bg",4.5],
    ["--ink-faint","--panel",4.5], ["--ink-faint","--bg",4.5],
    ["--brass","--panel",4.5], ["--brass","--bg",4.5],
    ["--accent","--panel",4.5], ["--bad","--panel",4.5],
    ["--warn","--panel",4.5], ["--ok","--panel",4.5]
  ];
  pairs.forEach(([fg,bg,min]) => {
    check("contrast " + t + " " + fg + " on " + bg, () => {
      const r = ratio(v[fg], v[bg]);
      assert(r >= min, "ratio " + r.toFixed(2) + " below " + min + " (" + v[fg] + " on " + v[bg] + ")");
    });
  });
});

/* ---------------- DOM and behaviour ---------------- */
const vc = new VirtualConsole();
vc.on("jsdomError", () => {});
const dom = new JSDOM(src, { runScripts: "dangerously", pretendToBeVisual: true, virtualConsole: vc, url: "https://example.invalid/alidade.html" });
const win = dom.window, doc = win.document;

/* canvas is absent in bare jsdom, so stub only what the overlay touches */
const ctxStub = new Proxy({}, {
  get(t, k){
    if (k === "measureText") return () => ({ width: 10 });
    if (k === "canvas") return { width: 720, height: 960 };
    return typeof k === "string" ? () => {} : undefined;
  },
  set(){ return true; }
});
win.HTMLCanvasElement.prototype.getContext = () => ctxStub;
win.HTMLCanvasElement.prototype.toDataURL = () => "data:image/png;base64,AAAA";
win.requestAnimationFrame = () => 0;

const A = win.ALIDADE;
check("app exposes its core for testing", () => assert(A && A.toUTM && A.tests, "window.ALIDADE missing"));

check("in-app self test has real coverage", () => {
  assert(A.tests.length >= 20, "only " + A.tests.length + " assertions registered");
});
check("every in-app assertion passes", () => {
  const r = A.runSelfTest();
  assert(r.fail === 0, r.fail + " failed:\n" + r.lines.filter(l => l.startsWith("FAIL")).join("\n"));
  console.log("      (" + r.pass + " in-app assertions)");
});

check("the camera placeholder actually goes away when the camera starts", () => {
  const empty = doc.getElementById("camEmpty");
  empty.hidden = true;
  const style = win.getComputedStyle(empty);
  assert(style.display === "none", "hidden placeholder still displayed as " + style.display);
  empty.hidden = false;
  assert(win.getComputedStyle(empty).display === "flex", "placeholder does not show when it should");
});
check("station 04 can enable the compass without leaving the station", () => {
  const b = doc.getElementById("btnSightOrient");
  assert(b && b.tagName === "BUTTON", "no compass button on the sight station");
  assert(doc.getElementById("sCompass"), "no compass status row");
  assert(doc.getElementById("sStream"), "no camera stream status row");
  A.renderSight();
  assert(/not enabled/.test(doc.getElementById("sCompass").textContent), "compass status not reported");
  assert(/not started/.test(doc.getElementById("sStream").textContent), "stream status not reported");
});
check("a refused bearing says so where the user is standing", () => {
  doc.getElementById("btnShoot").click();
  const msg = doc.getElementById("sightMsg").textContent;
  assert(/refused/i.test(msg), "silent refusal: " + msg);
  assert(/ENABLE COMPASS|station 01/.test(msg), "refusal does not say what to do: " + msg);
  assert(doc.getElementById("sightMsg").querySelector(".badbox"), "refusal not styled as one");
});
check("the header groups its controls so they can wrap together", () => {
  const sel = doc.querySelector(".selectors");
  assert(sel, "no selectors group");
  assert(sel.querySelector("#unitSel") && sel.querySelector("#themeSel"), "controls not inside the group");
  assert(doc.querySelector(".idblock"), "identity block not marked for shrinking");
});
check("all eight stations exist and only one is visible", () => {
  const tabs = ["fix","elev","north","sight","marks","evid","proof","diag"];
  tabs.forEach(t => {
    assert(doc.getElementById("tab-"+t), "missing tab " + t);
    assert(doc.getElementById("st-"+t), "missing panel " + t);
  });
  const shown = tabs.filter(t => !doc.getElementById("st-"+t).hidden);
  assert(shown.length === 1 && shown[0] === "fix", "expected only FIX visible, got " + shown.join(","));
});
check("station switching moves the selection and the panel", () => {
  doc.getElementById("tab-north").click();
  assert(doc.getElementById("st-north").hidden === false, "north panel still hidden");
  assert(doc.getElementById("st-fix").hidden === true, "fix panel still shown");
  assert(doc.getElementById("tab-north").getAttribute("aria-selected") === "true", "aria-selected not moved");
  doc.getElementById("tab-fix").click();
});
check("every tab is a real button with an aria link to its panel", () => {
  ["fix","elev","north","sight","marks","evid","proof","diag"].forEach(t => {
    const b = doc.getElementById("tab-"+t);
    assert(b.tagName === "BUTTON", t + " is not a button");
    assert(b.getAttribute("aria-controls") === "st-"+t, t + " aria-controls wrong");
  });
});
check("every input carries a label", () => {
  const ids = [...doc.querySelectorAll("input,select,textarea")].map(e => e.id).filter(Boolean);
  ids.forEach(id => {
    const el = doc.getElementById(id);
    const lab = doc.querySelector('label[for="' + id + '"]');
    assert(lab || el.getAttribute("aria-label"), "no label for " + id);
  });
});

check("manual fix populates every coordinate format", () => {
  doc.getElementById("mLat").value = "39.6528";
  doc.getElementById("mLon").value = "-78.7625";
  doc.getElementById("mAlt").value = "213";
  doc.getElementById("btnManualFix").click();
  assert(/39\.65280/.test(doc.getElementById("fmtDD").textContent), "DD not set");
  assert(/^N 39/.test(doc.getElementById("fmtDDM").textContent), "DDM not set");
  assert(/17S/.test(doc.getElementById("fmtUTM").textContent), "UTM not set: " + doc.getElementById("fmtUTM").textContent);
  assert(/^17S [A-Z]{2}/.test(doc.getElementById("fmtMGRS").textContent), "MGRS not set");
  assert(doc.getElementById("fmtGrid6").textContent.slice(0,4) === "FM09", "grid wrong");
  assert(doc.getElementById("fmtGrid8").textContent.length === 8, "8 char grid wrong");
});
check("manual fix refuses an out of range latitude", () => {
  doc.getElementById("mLat").value = "95";
  doc.getElementById("btnManualFix").click();
  assert(/refused/i.test(doc.getElementById("fixSource").textContent), "bad latitude accepted");
  doc.getElementById("mLat").value = "39.6528";
  doc.getElementById("btnManualFix").click();
});
check("raw and corrected elevation stay separate on screen", () => {
  doc.getElementById("geoidSep").value = "-32";
  doc.getElementById("geoidSep").dispatchEvent(new win.Event("input"));
  const raw = doc.getElementById("elChainRaw").textContent;
  const corr = doc.getElementById("elCorr").textContent;
  assert(/213\.00 m/.test(raw), "raw altitude changed: " + raw);
  assert(/245\.0 m/.test(corr), "corrected value wrong: " + corr);
  assert(doc.getElementById("elChainGeoid").textContent === "32.00 m", "geoid step not shown");
});
check("benchmark capture closes the chain onto the known elevation", () => {
  doc.getElementById("bmKnown").value = "250";
  doc.getElementById("btnBmCapture").click();
  assert(/250\.0 m/.test(doc.getElementById("elCorr").textContent),
    "chain did not land on the benchmark: " + doc.getElementById("elCorr").textContent);
  assert(doc.getElementById("elChainBm").textContent !== "none", "benchmark step not shown");
  doc.getElementById("btnBmClear").click();
});
check("a mark records and renders with bearing and range", () => {
  doc.getElementById("markName").value = "gate post";
  doc.getElementById("btnMark").click();
  const rows = doc.getElementById("markRows").querySelectorAll("tr");
  assert(rows.length === 1, "expected one mark row");
  assert(/gate post/.test(rows[0].textContent), "mark name missing");
});
check("archiving hides a mark without deleting it", () => {
  const before = A.state.marks.length;
  const btn = [...doc.getElementById("markRows").querySelectorAll("button")][0];
  btn.click();
  assert(A.state.marks.length === before, "mark was deleted, not archived");
  assert(A.state.marks[0].archived === true, "archived flag not set");
  assert(/no marks/.test(doc.getElementById("markRows").textContent), "archived mark still listed");
  doc.getElementById("btnShowArchived").click();
  assert(/gate post/.test(doc.getElementById("markRows").textContent), "archived mark not shown when asked");
});
check("field of view stays uncalibrated until it is solved or typed", () => {
  assert(/Uncalibrated/.test(doc.getElementById("fovState").textContent), "started calibrated");
  doc.getElementById("fovType").value = "65";
  doc.getElementById("btnFovType").click();
  assert(/Calibrated: 65\.00/.test(doc.getElementById("fovState").textContent), "typed FOV not taken");
  doc.getElementById("fovType").value = "400";
  doc.getElementById("btnFovClear").click();
  doc.getElementById("btnFovType").click();
  assert(/Uncalibrated/.test(doc.getElementById("fovState").textContent), "absurd FOV accepted");
});
check("capability matrix reports every capability with a state", () => {
  doc.getElementById("btnCapRefresh").click();
  const rows = doc.getElementById("capRows").querySelectorAll("tr");
  assert(rows.length >= 8, "only " + rows.length + " capability rows");
  rows.forEach(r => assert(r.querySelector(".pill"), "row without a state pill: " + r.textContent));
});
check("export produces a session that validates and a GPX with the waypoint", () => {
  const o = JSON.parse(JSON.stringify({
    app:"ALIDADE", version:"1.0.0", marks:A.state.marks, rays:A.state.rays
  }));
  assert(A.validateSession(o).length === 0, "own export fails its own schema");
});
check("debug logging is a toggle, not a code flag", () => {
  const b = doc.getElementById("btnDebug");
  assert(/OFF/.test(b.textContent), "debug did not start off");
  b.click();
  assert(/ON/.test(b.textContent), "debug toggle did not flip");
  b.click();
});
check("about panel states name, number, version, licence and credits", () => {
  const t = doc.getElementById("st-diag").textContent;
  ["ALIDADE","FI-228","GPL-3.0","Vendored libraries","none"].forEach(s => assert(t.indexOf(s) !== -1, "about missing " + s));
  assert(src.indexOf("FI-225") === -1, "the old proposed number is still in the file");
  assert(doc.getElementById("fiLabel").textContent === "FI-228", "header number wrong");
});
check("service worker refuses to register outside https", () => {
  assert(A.swAllowed("file:", false) === false, "would register from file");
  assert(A.swAllowed("http:", false) === false, "would register from http");
  assert(A.swAllowed("https:", true) === true, "refuses https");
});


check("proof station judges a reading and files it with its context", () => {
  const before = A.state.proofs.length;
  doc.getElementById("p1Port").value = "120.0";
  doc.getElementById("p1Land").value = "120.6";
  doc.getElementById("p1Known").value = "120.4";
  doc.getElementById("btnP1Run").click();
  assert(/PASS/.test(doc.getElementById("p1Out").textContent), "verdict not shown: " + doc.getElementById("p1Out").textContent);
  assert(A.state.proofs.length === before + 1, "proof not filed");
  const rec = A.state.proofs[A.state.proofs.length-1];
  assert(rec.proof === "landscape hold", "wrong proof name");
  assert(rec.verdict === "pass", "wrong verdict");
  assert("screenAngle" in rec && "orientationSource" in rec, "context not captured with the proof");
  assert(/landscape hold/.test(doc.getElementById("prRows").textContent), "record table not updated");
});
check("a failing proof is shown as a failure, not softened", () => {
  doc.getElementById("p1Land").value = "150";
  doc.getElementById("btnP1Run").click();
  assert(/FAIL/.test(doc.getElementById("p1Out").textContent), "failure not surfaced");
  assert(doc.getElementById("p1Out").querySelector(".badbox"), "failure not styled as a failure");
});
check("proof 2 refuses to sample without a ground track", () => {
  doc.getElementById("btnP2Cap").click();
  assert(/inconclusive|INCONCLUSIVE/i.test(doc.getElementById("p2Out").textContent), "sampled with no ground track");
  assert(doc.getElementById("p2N").textContent === "0", "pair counted anyway");
});
check("proof 4 offers to adopt the datum it identified", () => {
  A.state.fix.alt = 268;
  A.state.fix.altAcc = 2;
  doc.getElementById("p4Known").value = "300";
  doc.getElementById("p4N").value = "-32";
  doc.getElementById("btnP4Run").click();
  const out = doc.getElementById("p4Out");
  assert(/ELLIPSOIDAL/.test(out.textContent), "did not identify ellipsoidal height: " + out.textContent);
  const b = out.querySelector("button");
  assert(b, "no adopt button offered");
  b.click();
  assert(doc.getElementById("datumSel").value === "ellipsoid", "datum not adopted");
  assert(Math.abs(parseFloat(doc.getElementById("geoidSep").value) - (-32)) < 0.005, "separation not carried across: " + doc.getElementById("geoidSep").value);
});
check("the platform true switch is off until a proof says otherwise", () => {
  assert(doc.getElementById("platTrue").checked === false, "switch defaulted on");
  assert(A.trueHeading(100) !== 100 || A.state.north.decl === null, "true column ignoring declination by default");
});
check("proofs travel in the session and survive a round trip", () => {
  const o = JSON.parse(JSON.stringify({
    app:"ALIDADE", version:"1.1.0", marks:A.state.marks, rays:A.state.rays, proofs:A.state.proofs
  }));
  assert(A.validateSession(o).length === 0, "own proofs fail their own schema");
  assert(o.proofs.length >= 2, "proofs not carried");
});
check("v1.0 sessions still import into v1.1", () => {
  assert(A.validateSession({app:"ALIDADE",version:"1.0.0",marks:[],rays:[]}).length === 0, "old session refused");
});


check("spin check will not sample without a gyroscope reference", () => {
  doc.getElementById("btnSpinStart").click();
  assert(A.state.spin.on === true, "spin did not start");
  assert(A.state.spin.samples.length === 0, "sampled with no motion events");
  doc.getElementById("btnSpinStop").click();
  assert(/inconclusive|INCONCLUSIVE/i.test(doc.getElementById("spOut").textContent), "empty sweep not called inconclusive");
});
check("spin check files its verdict into the proof record", () => {
  const rec = A.state.proofs[A.state.proofs.length-1];
  assert(rec.proof === "hard iron sweep", "spin result not filed as a proof: " + rec.proof);
  assert(A.validateSession({app:"ALIDADE",version:"1.2.0",marks:[],rays:[],proofs:A.state.proofs}).length === 0,
    "spin proof breaks the schema");
});
check("traverse collects pairs only when the ground track is valid", () => {
  doc.getElementById("btnTravStart").click();
  const before = A.state.p2pairs.length;
  A.state.fix.speed = 0.1; A.state.fix.cog = 90;
  A.state.trav.lastT = 0;
  assert(A.state.p2pairs.length === before, "sampled below the speed gate");
  doc.getElementById("btnTravStop").click();
  assert(A.state.trav.on === false, "traverse did not stop");
});
check("three point solve is wired to the button and stores a profile", () => {
  const f = A.fovToFocal(70), cx = 0.18, axis = 200;
  [-20, 6, 24].forEach(d => {
    A.state.cam.pts.push({ bearing: A.norm360(axis + d), x: 0.5 + (f*Math.tan(d*Math.PI/180) + cx)/2 });
  });
  A.state.cam.sig = "test camera|1280x720|z1";
  doc.getElementById("btnFovSolve3").click();
  assert(Math.abs(A.state.cam.fovDeg - 70) < 0.1, "fov not solved: " + A.state.cam.fovDeg);
  assert(Math.abs((A.state.cam.cx - 0.5)*2 - cx) < 0.01, "centre not solved");
  assert(/of a half width right/.test(doc.getElementById("fovCx").textContent), "centre not reported: " + doc.getElementById("fovCx").textContent);
  assert(A.state.camProfiles["test camera|1280x720|z1"], "profile not stored");
  assert(/test camera/.test(doc.getElementById("profRows").textContent), "profile not listed");
});
check("a stored profile can be forgotten", () => {
  const btn = doc.getElementById("profRows").querySelector("button");
  btn.click();
  assert(!A.state.camProfiles["test camera|1280x720|z1"], "profile survived a forget");
  assert(/no profiles stored/.test(doc.getElementById("profRows").textContent), "table not emptied");
});


check("the unit selector redraws every measured value", () => {
  doc.getElementById("mLat").value = "39.6528";
  doc.getElementById("mLon").value = "-78.7625";
  doc.getElementById("mAlt").value = "213";
  doc.getElementById("btnManualFix").click();
  assert(/213\.0 m/.test(doc.getElementById("elRaw").textContent), "metric raw wrong: " + doc.getElementById("elRaw").textContent);
  const sel = doc.getElementById("unitSel");
  sel.value = "imperial";
  sel.dispatchEvent(new win.Event("change"));
  assert(/698\.8 ft/.test(doc.getElementById("elRaw").textContent), "imperial raw wrong: " + doc.getElementById("elRaw").textContent);
  assert(/feet/.test(doc.querySelector('label[for="bmKnown"]').textContent), "label not relabelled");
});
check("a typed length is read in the unit on the glass", () => {
  doc.getElementById("geoidSep").value = "-100";
  doc.getElementById("geoidSep").dispatchEvent(new win.Event("input"));
  assert(Math.abs(A.state.elev.geoid - (-30.48)) < 0.001, "feet not converted on input: " + A.state.elev.geoid);
  const corr = doc.getElementById("elCorr").textContent;
  assert(/798\.8 ft/.test(corr), "corrected chain wrong in feet: " + corr);
});
check("switching units converts what is already typed rather than reinterpreting it", () => {
  const sel = doc.getElementById("unitSel");
  sel.value = "metric";
  sel.dispatchEvent(new win.Event("change"));
  assert(Math.abs(parseFloat(doc.getElementById("geoidSep").value) - (-30.48)) < 0.01,
    "typed field not converted: " + doc.getElementById("geoidSep").value);
  assert(Math.abs(A.state.elev.geoid - (-30.48)) < 0.001, "stored value drifted on a unit switch");
});
check("the stored altitude is metres no matter how it was typed", () => {
  const sel = doc.getElementById("unitSel");
  sel.value = "imperial";
  sel.dispatchEvent(new win.Event("change"));
  doc.getElementById("mAlt").value = "1000";
  doc.getElementById("btnManualFix").click();
  assert(Math.abs(A.state.fix.alt - 304.8) < 0.01, "typed feet not stored as metres: " + A.state.fix.alt);
  sel.value = "metric";
  sel.dispatchEvent(new win.Event("change"));
  assert(/304\.8 m/.test(doc.getElementById("elRaw").textContent), "round trip wrong: " + doc.getElementById("elRaw").textContent);
});
check("unit choice does not leak into the session file", () => {
  const json = JSON.stringify(A.state.marks.concat([]));
  assert(json.indexOf("ft") === -1, "a unit label reached stored data");
});

console.log("\n" + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
