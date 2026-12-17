// ===== Storage setup (SETUP.md dekhein) =====
// Supabase project banane ke baad ye do values yahan lagayein:
const SUPABASE_URL = "https://rxxhxnlnjpavssvoffmu.supabase.co";       // masalan https://abcdefgh.supabase.co
const SUPABASE_ANON_KEY = "sb_publishable_MIbB73lMqvXBJCOy7sByJw_HrLgherd";  // Project Settings > API > anon public key
const BUCKET = "uploads";
const TABLE = "shared_files";
// ============================================

const $ = id => document.getElementById(id);
const configured = SUPABASE_URL && SUPABASE_ANON_KEY;
let items = [], filter = "all";

const headers = () => ({
  apikey: SUPABASE_ANON_KEY,
  Authorization: "Bearer " + SUPABASE_ANON_KEY
});

function kindOf(name, type) {
  if ((type || "").startsWith("image/")) return "image";
  if ((type || "").startsWith("video/")) return "video";
  if (/\.pdf$/i.test(name)) return "pdf";
  return "doc";
}
const icons = { image: "🖼️", video: "🎬", pdf: "📕", doc: "📄" };
const fmtSize = b => !b ? "" : b > 1048576 ? (b / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(b / 1024)) + " KB";

async function load() {
  if (!configured) { $("setupNotice").hidden = false; render(); return; }
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/${TABLE}?select=*&order=created_at.desc`, { headers: headers() });
    items = r.ok ? await r.json() : [];
  } catch (e) { items = []; }
  render();
}

function render() {
  const q = $("search").value.trim().toLowerCase();
  const list = items.filter(it =>
    (filter === "all" || kindOf(it.name, it.type) === filter) &&
    (!q || (it.name + " " + (it.uploader || "")).toLowerCase().includes(q)));
  $("empty").hidden = list.length > 0;
  $("gallery").innerHTML = list.map(it => {
    const k = kindOf(it.name, it.type);
    const thumb = k === "image" ? `<img src="${it.url}" alt="" loading="lazy">`
      : k === "video" ? `<video src="${it.url}" controls preload="metadata"></video>`
      : icons[k];
    const when = it.created_at ? new Date(it.created_at).toLocaleDateString("ur-PK") : "";
    return `<article class="item"><div class="thumb">${thumb}</div>
      <div class="meta"><div class="fname">${escapeHtml(it.name)}</div>
      <div class="who">👤 ${escapeHtml(it.uploader || "Dost")} ${when ? "• " + when : ""} ${it.size ? "• " + fmtSize(it.size) : ""}</div></div>
      <a class="dl" href="${it.url}" download target="_blank" rel="noopener">⬇ Download</a></article>`;
  }).join("");
}
const escapeHtml = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

async function upload(file) {
  const uploader = $("uploader").value.trim() || "Dost";
  localStorage.setItem("uploader", uploader);
  const safe = file.name.replace(/[^\w.\-]+/g, "_");
  const path = Date.now() + "-" + Math.random().toString(36).slice(2, 8) + "-" + safe;
  const up = await fetch(`${SUPABASE_URL}/storage/v1/object/${BUCKET}/${path}`, {
    method: "POST",
    headers: { ...headers(), "Content-Type": file.type || "application/octet-stream", "x-upsert": "false" },
    body: file
  });
  if (!up.ok) throw new Error("Upload fail: " + up.status);
  const url = `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${path}`;
  const ins = await fetch(`${SUPABASE_URL}/rest/v1/${TABLE}`, {
    method: "POST",
    headers: { ...headers(), "Content-Type": "application/json", Prefer: "return=minimal" },
    body: JSON.stringify({ name: file.name, uploader, url, type: file.type, size: file.size })
  });
  if (!ins.ok) throw new Error("List save fail: " + ins.status);
}

async function handleFiles(files) {
  if (!configured) { $("status").textContent = "⚙️ Pehle storage setup karein (SETUP.md)."; return; }
  const arr = [...files];
  if (!arr.length) return;
  $("progress").hidden = false;
  let done = 0;
  for (const f of arr) {
    $("status").textContent = `⏳ Upload ho raha hai: ${f.name} (${done + 1}/${arr.length})`;
    try { await upload(f); } catch (e) { $("status").textContent = "❌ " + f.name + " — " + e.message; }
    done++;
    $("bar").style.width = Math.round(done / arr.length * 100) + "%";
  }
  $("status").textContent = "✅ Upload ho gaya! Ab sab doston ko nazar aayega.";
  setTimeout(() => { $("progress").hidden = true; $("bar").style.width = "0"; }, 1200);
  load();
}

const drop = $("drop");
drop.onclick = () => $("fileInput").click();
$("fileInput").onchange = e => handleFiles(e.target.files);
["dragover", "dragenter"].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add("over"); }));
["dragleave", "drop"].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove("over"); }));
drop.addEventListener("drop", e => handleFiles(e.dataTransfer.files));
$("search").oninput = render;
document.querySelectorAll(".filters button").forEach(b => b.onclick = () => {
  document.querySelectorAll(".filters button").forEach(x => x.classList.remove("active"));
  b.classList.add("active"); filter = b.dataset.f; render();
});
$("uploader").value = localStorage.getItem("uploader") || "";
load();
