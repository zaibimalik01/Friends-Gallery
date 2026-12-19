// ===== Storage setup =====
const SUPABASE_URL = "https://rxxhxnlnjpavssvoffmu.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_MIbB73lMqvXBJCOy7sByJw_HrLgherd";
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
  if (/\.(jpe?g|png|gif|webp|bmp|svg|avif|heic)$/i.test(name)) return "image";
  if (/\.(mp4|webm|mov|m4v|ogv)$/i.test(name)) return "video";
  return "doc";
}
const displayName = u => (!u || u.trim()==="Friend") ? "Malik Zada" : u;
function avatarInitials(name){
  const parts = (name || "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "MZ";
  const letters = parts.map(part => Array.from(part).find(ch => /\p{L}|\p{N}/u.test(ch)) || "");
  if (parts.length > 1) return (letters[0] + letters[1]).toUpperCase();
  return Array.from(parts[0]).filter(ch => /\p{L}|\p{N}/u.test(ch)).slice(0, 2).join("").toUpperCase() || "F";
}
function avatarHtml(name){
  const clean = (name || "Malik Zada").trim() || "Malik Zada";
  const initials = avatarInitials(clean);
  let hash = 0; for (const ch of clean.toLowerCase()) hash = (hash*31 + ch.codePointAt(0)) % 360;
  const isMalik = clean.toLowerCase() === "malik zada";
  const style = isMalik ? "" : ` style="--av-h:${hash}"`;
  return `<span class="avatar${isMalik ? " avatar-malik" : ""}"${style} aria-hidden="true"><span class="avatar-initials">${escapeHtml(initials)}</span><span class="avatar-cheek avatar-cheek-l"></span><span class="avatar-cheek avatar-cheek-r"></span><span class="avatar-sparkle">✦</span></span>`;
}
function updateAvatarPreview(){
  const preview = $("avatarPreview");
  if (preview) preview.innerHTML = avatarHtml($("uploader").value.trim() || "Malik Zada");
}
const icons = { image: "🖼️", video: "🎬", pdf: "📕", doc: "📄" };
const fmtSize = b => !b ? "" : b > 1048576 ? (b / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(b / 1024)) + " KB";

let loadFailed = false;
async function load() {
  if (!configured) { $("setupNotice").hidden = false; render(); return; }
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/${TABLE}?select=*&order=created_at.desc`, { headers: headers() });
    if (!r.ok) throw new Error(r.status);
    items = await r.json(); loadFailed = false;
  } catch (e) { loadFailed = true; }
  render();
}


const docStyles={
 pdf:{icon:"📕",label:"PDF BOOK",cls:"cover-pdf"},
 doc:{icon:"📘",label:"WORD",cls:"cover-word"},docx:{icon:"📘",label:"WORD",cls:"cover-word"},
 xls:{icon:"📗",label:"EXCEL",cls:"cover-excel"},xlsx:{icon:"📗",label:"EXCEL",cls:"cover-excel"},csv:{icon:"📗",label:"CSV",cls:"cover-excel"},
 ppt:{icon:"📙",label:"POWERPOINT",cls:"cover-ppt"},pptx:{icon:"📙",label:"POWERPOINT",cls:"cover-ppt"},
 txt:{icon:"📄",label:"TEXT",cls:"cover-text"},md:{icon:"📄",label:"TEXT",cls:"cover-text"},
 zip:{icon:"🗜️",label:"ZIP",cls:"cover-zip"},rar:{icon:"🗜️",label:"RAR",cls:"cover-zip"},
 mp3:{icon:"🎵",label:"AUDIO",cls:"cover-audio"},wav:{icon:"🎵",label:"AUDIO",cls:"cover-audio"},
 epub:{icon:"📚",label:"E-BOOK",cls:"cover-pdf"}
};
const extOf=n=>(n.split(".").pop()||"").toLowerCase();
const prettyTitle=n=>n.replace(/\.[^.]+$/,"").replace(/[-_]+/g," ").trim();

function coverHtml(it,k){
  const ext=extOf(it.name), st=docStyles[ext]||{icon:"📄",label:(ext||"FILE").toUpperCase(),cls:"cover-text"};
  if(k==="image") return `<img src="${escapeHtml(it.url)}" alt="" loading="lazy"><span class="badge-type">PHOTO</span>`;
  if(k==="video") return `<video src="${escapeHtml(it.url)}#t=0.5" preload="metadata" muted playsinline></video><span class="play-btn">▶</span><span class="badge-type">VIDEO</span>`;
  if(k==="pdf") return `<div class="book-cover ${st.cls}"><div class="book-spine"></div><canvas class="pdf-thumb" data-url="${escapeHtml(it.url)}"></canvas>
    <div class="book-fallback"><div class="book-icon">${st.icon}</div><div class="book-title">${escapeHtml(prettyTitle(it.name))}</div><div class="book-label">${st.label}</div></div></div><span class="badge-type">PDF</span>`;
  return `<div class="doc-cover ${st.cls}"><div class="doc-icon">${st.icon}</div><div class="doc-title">${escapeHtml(prettyTitle(it.name))}</div><div class="doc-label">${st.label}</div></div><span class="badge-type">${st.label}</span>`;
}

function render() {
  const q = $("search").value.trim().toLowerCase();
  const list = items.filter(it =>
    (filter === "all" || kindOf(it.name, it.type) === filter) &&
    (!q || (it.name + " " + displayName(it.uploader)).toLowerCase().includes(q)));
  $("empty").hidden = list.length > 0;
  $("empty").textContent = loadFailed ? "Could not load the gallery. Please check your internet and refresh the page."
    : items.length ? "No files match your search or filter."
    : "No files yet. Be the first to upload something! 🌙";
  $("gallery").innerHTML = list.map((it,i) => {
    const k = kindOf(it.name, it.type);
    const when = it.created_at ? new Date(it.created_at).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"}) : "";
    const readLabel = k==="pdf" ? "📖 Read" : k==="video" ? "▶ Play" : k==="image" ? "🖼️ View" : "👁️ Preview";
    return `<article class="item"><div class="thumb" data-open="${items.indexOf(it)}">${coverHtml(it,k)}</div>
      <div class="meta"><div class="fname">${escapeHtml(it.name)}</div>
      <div class="who">${avatarHtml(displayName(it.uploader))}<span class="who-text"><span class="who-name">${escapeHtml(displayName(it.uploader))}</span>${when || it.size ? `<span class="who-meta">${when}${when && it.size ? " • " : ""}${it.size ? fmtSize(it.size) : ""}</span>` : ""}</span></div></div>
      <div class="actions"><button class="read" data-open="${items.indexOf(it)}">${readLabel}</button>
      <a class="dl" href="${escapeHtml(it.url)}" download target="_blank" rel="noopener">⬇ Download</a></div></article>`;
  }).join("");
  document.querySelectorAll("[data-open]").forEach(el=>el.onclick=()=>openViewer(items[+el.dataset.open]));
  observePdfThumbs();
}

// ===== PDF cover thumbnails (first page) =====
if(window.pdfjsLib) pdfjsLib.GlobalWorkerOptions.workerSrc="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
const thumbObserver = ("IntersectionObserver" in window) ? new IntersectionObserver(es=>{
  es.forEach(e=>{ if(e.isIntersecting){ thumbObserver.unobserve(e.target); renderPdfThumb(e.target); }});
},{rootMargin:"200px"}) : null;
function observePdfThumbs(){
  document.querySelectorAll("canvas.pdf-thumb").forEach(c=> thumbObserver ? thumbObserver.observe(c) : renderPdfThumb(c));
}
async function renderPdfThumb(canvas){
  if(!window.pdfjsLib || canvas.dataset.done) return;
  canvas.dataset.done="1";
  try{
    const pdf=await pdfjsLib.getDocument(canvas.dataset.url).promise;
    const page=await pdf.getPage(1);
    const vp=page.getViewport({scale:1});
    const scale=340/vp.width;
    const view=page.getViewport({scale});
    canvas.width=view.width; canvas.height=view.height;
    await page.render({canvasContext:canvas.getContext("2d"),viewport:view}).promise;
    canvas.classList.add("ready");
    const fb=canvas.parentElement.querySelector(".book-fallback"); if(fb) fb.style.display="none";
  }catch(e){ /* keep professional fallback cover */ }
}

// ===== Viewer / Reader =====
let pdfDoc=null, pdfPage=1, pdfScale=1.15, pdfRendering=false;
function openViewer(it){
  if(!it) return;
  const k=kindOf(it.name,it.type), ext=extOf(it.name);
  $("viewer").hidden=false; document.body.style.overflow="hidden";
  $("viewerTitle").textContent=it.name;
  $("viewerDownload").href=it.url;
  $("pdfBar").hidden = k!=="pdf";
  const body=$("viewerBody"); body.innerHTML="";
  if(k==="image"){ body.innerHTML=`<img class="view-img" src="${escapeHtml(it.url)}" alt="">`; }
  else if(k==="video"){ body.innerHTML=`<video class="view-video" src="${escapeHtml(it.url)}" controls autoplay playsinline></video>`; }
  else if(k==="pdf"){ body.innerHTML=`<div class="pdf-wrap"><canvas id="pdfCanvas"></canvas><p class="view-note" id="pdfNote">Loading book…</p></div>`; loadPdf(it.url); }
  else if(["txt","md","csv","log"].includes(ext)){
    body.innerHTML=`<p class="view-note">Loading…</p>`;
    fetch(it.url).then(r=>r.text()).then(t=>{body.innerHTML=`<pre class="view-text">${escapeHtml(t.slice(0,200000))}</pre>`;})
      .catch(()=>{body.innerHTML=`<p class="view-note">Preview is not available. Please download the file.</p>`;});
  }
  else if(["doc","docx","xls","xlsx","ppt","pptx"].includes(ext)){
    body.innerHTML=`<iframe class="view-frame" src="https://view.officeapps.live.com/op/view.aspx?src=${encodeURIComponent(it.url)}"></iframe>`;
  }
  else if((it.type||"").startsWith("audio/")){ body.innerHTML=`<div class="view-audio">🎵<audio src="${escapeHtml(it.url)}" controls autoplay></audio></div>`; }
  else { body.innerHTML=`<div class="view-none"><div class="doc-icon">📄</div><p>Preview is not available for this file type.<br>Please use the Download button.</p></div>`; }
}
function closeViewer(){
  $("viewer").hidden=true; document.body.style.overflow="";
  $("viewerBody").innerHTML=""; pdfDoc=null;
}
$("viewerClose").onclick=closeViewer;
document.querySelector("[data-close]").onclick=closeViewer;
document.addEventListener("keydown",e=>{ if(e.key==="Escape" && !$("viewer").hidden) closeViewer(); });

async function loadPdf(url){
  pdfPage=1; pdfScale=1.15;
  try{
    pdfDoc=await pdfjsLib.getDocument(url).promise;
    showPdfPage();
  }catch(e){
    $("viewerBody").innerHTML=`<iframe class="view-frame" src="${escapeHtml(url)}"></iframe>`;
    $("pdfBar").hidden=true;
  }
}
async function showPdfPage(){
  if(!pdfDoc || pdfRendering) return; pdfRendering=true;
  try{
    const page=await pdfDoc.getPage(pdfPage);
    const wrap=document.querySelector(".pdf-wrap");
    const base=page.getViewport({scale:1});
    const fit=Math.min((wrap?wrap.clientWidth-16:800)/base.width, 1.6);
    const view=page.getViewport({scale:fit*pdfScale});
    const canvas=$("pdfCanvas"); if(!canvas){pdfRendering=false;return;}
    canvas.width=view.width; canvas.height=view.height;
    await page.render({canvasContext:canvas.getContext("2d"),viewport:view}).promise;
    const note=$("pdfNote"); if(note) note.remove();
    $("pdfPageInfo").textContent=`Page ${pdfPage} of ${pdfDoc.numPages}`;
  }catch(e){}
  pdfRendering=false;
}
$("pdfPrev").onclick=()=>{ if(pdfDoc && pdfPage>1){pdfPage--; showPdfPage();} };
$("pdfNext").onclick=()=>{ if(pdfDoc && pdfPage<pdfDoc.numPages){pdfPage++; showPdfPage();} };
$("pdfZoomIn").onclick=()=>{ pdfScale=Math.min(2.5,pdfScale+0.2); showPdfPage(); };
$("pdfZoomOut").onclick=()=>{ pdfScale=Math.max(0.6,pdfScale-0.2); showPdfPage(); };

const escapeHtml = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

async function upload(file) {
  const uploader = $("uploader").value.trim() || "Malik Zada";
  localStorage.setItem("uploader", uploader);
  const safe = file.name.replace(/[^\w.\-]+/g, "_");
  const path = Date.now() + "-" + Math.random().toString(36).slice(2, 8) + "-" + safe;
  const up = await fetch(`${SUPABASE_URL}/storage/v1/object/${BUCKET}/${path}`, {
    method: "POST",
    headers: { ...headers(), "Content-Type": file.type || "application/octet-stream", "x-upsert": "false" },
    body: file
  });
  if (!up.ok) throw new Error("Upload failed: " + up.status);
  const url = `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${path}`;
  const ins = await fetch(`${SUPABASE_URL}/rest/v1/${TABLE}`, {
    method: "POST",
    headers: { ...headers(), "Content-Type": "application/json", Prefer: "return=minimal" },
    body: JSON.stringify({ name: file.name, uploader, url, type: file.type, size: file.size })
  });
  if (!ins.ok) throw new Error("Could not save to the list: " + ins.status);
}

async function handleFiles(files) {
  if (!configured) { $("status").textContent = "⚙️ Storage setup is pending. Uploads are paused."; return; }
  const arr = [...files];
  if (!arr.length) return;
  $("progress").hidden = false;
  let done = 0, failed = 0;
  for (const f of arr) {
    $("status").textContent = `⏳ Uploading: ${f.name} (${done + 1}/${arr.length})`;
    try { await upload(f); } catch (e) { failed++; $("status").textContent = "❌ " + f.name + " — " + e.message; }
    done++;
    $("bar").style.width = Math.round(done / arr.length * 100) + "%";
  }
  $("status").textContent = failed === arr.length ? "❌ Upload failed. Please check your internet and try again."
    : failed ? `⚠️ ${arr.length - failed} of ${arr.length} files uploaded. ${failed} failed — please try those again.`
    : "✅ Upload complete! Your friends can see it now.";
  setTimeout(() => { $("progress").hidden = true; $("bar").style.width = "0"; }, 1200);
  load();
}

const drop = $("drop");
drop.onclick = () => $("fileInput").click();
$("fileInput").onchange = e => { handleFiles(e.target.files); e.target.value = ""; };
drop.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); $("fileInput").click(); } });
["dragover", "dragenter"].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add("over"); }));
["dragleave", "drop"].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove("over"); }));
drop.addEventListener("drop", e => handleFiles(e.dataTransfer.files));
$("search").oninput = render;
document.querySelectorAll(".filters button").forEach(b => b.onclick = () => {
  document.querySelectorAll(".filters button").forEach(x => x.classList.remove("active"));
  b.classList.add("active"); filter = b.dataset.f; render();
});
const savedName = localStorage.getItem("uploader"); $("uploader").value = (!savedName || savedName.trim()==="Friend") ? "Malik Zada" : savedName;
$("uploader").addEventListener("input", updateAvatarPreview);
updateAvatarPreview();
load();
