const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
const DATA_FILE = path.join(__dirname, "data.json");
const PUBLIC_DIR = path.join(__dirname, "public");

if (!ADMIN_PASSWORD) {
  console.error("Set ADMIN_PASSWORD before starting the app.");
  process.exit(1);
}

function loadData() {
  try { return JSON.parse(fs.readFileSync(DATA_FILE, "utf8")); }
  catch { return { draw: null }; }
}
function saveData(data) {
  const tmp = DATA_FILE + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), { mode: 0o600 });
  fs.renameSync(tmp, DATA_FILE);
}
function send(res, status, body, type="application/json; charset=utf-8") {
  res.writeHead(status, {"Content-Type": type, "Cache-Control":"no-store", "X-Content-Type-Options":"nosniff"});
  res.end(type.startsWith("application/json") ? JSON.stringify(body) : body);
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", c => { raw += c; if (raw.length > 20000) reject(new Error("Request too large")); });
    req.on("end", () => {
      try { resolve(JSON.parse(raw || "{}")); } catch { reject(new Error("Invalid JSON")); }
    });
    req.on("error", reject);
  });
}
function safeEqual(a, b) {
  const aa = Buffer.from(String(a || ""));
  const bb = Buffer.from(String(b || ""));
  return aa.length === bb.length && crypto.timingSafeEqual(aa, bb);
}
function shuffle(a) {
  for (let i=a.length-1; i>0; i--) {
    const j = crypto.randomInt(i+1);
    [a[i],a[j]]=[a[j],a[i]];
  }
  return a;
}
function assign(names) {
  // Uniform random permutation conditioned on no one receiving themselves:
  // shuffle until a derangement is found.
  let targets, tries = 0;
  do {
    targets = shuffle([...names]);
    tries++;
    if (tries > 100000) throw new Error("Could not create draw; please try again.");
  } while (targets.some((n,i) => n === names[i]));
  return targets;
}
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);

  if (req.method === "GET" && url.pathname === "/") {
    return send(res, 200, fs.readFileSync(path.join(PUBLIC_DIR, "index.html"), "utf8"), "text/html; charset=utf-8");
  }
  if (req.method === "GET" && url.pathname === "/health") return send(res, 200, {ok:true});

  if (req.method === "POST" && url.pathname === "/api/create") {
    let body;
    try { body = await readBody(req); } catch(e) { return send(res, 400, {error:e.message}); }
    if (!safeEqual(body.password, ADMIN_PASSWORD)) return send(res, 401, {error:"Incorrect organizer password."});
    const names = Array.isArray(body.names) ? body.names.map(n => String(n).trim()).filter(Boolean) : [];
    if (names.length !== 14) return send(res, 400, {error:"Please enter exactly 14 names."});
    if (new Set(names.map(n=>n.toLowerCase())).size !== names.length) return send(res, 400, {error:"Names must be unique. Add a distinguishing surname or nickname."});

    const targets = assign(names);
    const entries = names.map((name, i) => ({
      name,
      assigned: targets[i],
      token: crypto.randomBytes(24).toString("base64url")
    }));
    const origin = `${req.headers["x-forwarded-proto"] || "https"}://${req.headers.host}`;
    const links = entries.map(e => ({name:e.name, link:`${origin}/reveal/${e.token}`}));
    const data = loadData();
    data.draw = {createdAt:new Date().toISOString(), entries};
    saveData(data);
    // Deliberately return only each person's own token link, never the assigned names.
    return send(res, 200, {message:"Draw created. Share each link privately.", links});
  }

  if (req.method === "GET" && url.pathname.startsWith("/reveal/")) {
    const token = url.pathname.slice("/reveal/".length);
    const data = loadData();
    const entry = data.draw?.entries?.find(e => e.token === token);
    if (!entry) return send(res, 404, "<h1>Link not found</h1><p>Ask the organizer for a valid Secret Santa link.</p>", "text/html; charset=utf-8");
    const page = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Your Secret Santa</title><style>
      body{margin:0;min-height:100vh;display:grid;place-items:center;background:#101827;color:#fff;font-family:system-ui;padding:20px}
      main{max-width:460px;text-align:center;background:#1d2b40;border:1px solid #3b4b63;border-radius:22px;padding:32px;box-shadow:0 18px 55px #0006}
      .hat{font-size:52px}h1{font-size:28px;margin:8px 0}p{color:#c7d2e2}.name{font-size:34px;font-weight:800;color:#f9d78a;margin:24px 0;overflow-wrap:anywhere}
      small{color:#a9b8ca}
    </style><main><div class="hat">🎅</div><h1>Secret Santa 2026</h1><p>Hello, ${escapeHtml(entry.name)}!</p><p>Your Secret Santa person is:</p><div class="name">${escapeHtml(entry.assigned)}</div><small>Keep it secret. Don't forward this link.</small></main></html>`;
    return send(res, 200, page, "text/html; charset=utf-8");
  }

  return send(res, 404, {error:"Not found"});
});
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
server.listen(PORT, () => console.log(`Secret Santa app listening on ${PORT}`));