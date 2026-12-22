"use strict";
const KEY = "bookvault-v1";
const COVERS = ["#7a2e2e","#1d3a2f","#274156","#6b4a1f","#4a2e52","#8a4b1d","#20504f","#5c2e3e","#334d1f","#704214","#2e3a5c","#6e2434"];
const SAMPLE = [
  ["Atomic Habits","James Clear","Self-help",320,"reading",184,5,true],
  ["The Alchemist","Paulo Coelho","Fiction",208,"finished",208,5,true],
  ["Rich Dad Poor Dad","Robert T. Kiyosaki","Finance",336,"finished",336,4,false],
  ["Deep Work","Cal Newport","Self-help",304,"reading",96,0,false],
  ["Sapiens","Yuval Noah Harari","History",443,"want",0,0,false],
  ["The Psychology of Money","Morgan Housel","Finance",256,"reading",201,5,true],
  ["Ikigai","Héctor García & Francesc Miralles","Self-help",208,"finished",208,4,false],
  ["Wings of Fire","A. P. J. Abdul Kalam","Biography",180,"finished",180,5,true],
  ["A Brief History of Time","Stephen Hawking","Science",212,"want",0,0,false],
  ["Clean Code","Robert C. Martin","Tech",464,"want",0,0,false],
  ["Gitanjali","Rabindranath Tagore","Poetry",128,"reading",54,0,false],
  ["The Guide","R. K. Narayan","Fiction",220,"want",0,0,false]
].map((b,i)=>({id:"s"+i,title:b[0],author:b[1],genre:b[2],pages:b[3],shelf:b[4],read:b[5],rating:b[6],fav:b[7],added:Date.now()-i*86400000}));

const QUOTES = [
  ["A reader lives a thousand lives before he dies.","George R. R. Martin"],
  ["Until I feared I would lose it, I never loved to read.","Harper Lee"],
  ["Reading is essential for those who seek to rise above the ordinary.","Jim Rohn"],
  ["Books are a uniquely portable magic.","Stephen King"],
  ["A room without books is like a body without a soul.","Marcus Tullius Cicero"]
];

function freshState(){
  const log = {};
  const sampleWeek = [12,0,18,9,24,15];
  sampleWeek.forEach((n,i)=>{ log[dayKey(-(6-i))] = n; });
  return { books: JSON.parse(JSON.stringify(SAMPLE)), goal: 12, log, sampleLog: true };
}
function dayKey(offset){
  const d = new Date(); d.setDate(d.getDate()+offset);
  return d.toISOString().slice(0,10);
}
let state;
try { state = JSON.parse(localStorage.getItem(KEY)) || freshState(); }
catch(e){ state = freshState(); }
if (!Array.isArray(state.books)) state = freshState();

let shelfFilter = "all";
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const shelfLabel = { reading:"📖 Reading", want:"🔖 Want to read", finished:"✅ Finished" };

function save(){ localStorage.setItem(KEY, JSON.stringify(state)); }
let toastTimer;
function toast(msg){
  const t = $("toast"); t.textContent = msg; t.classList.add("show");
  clearTimeout(toastTimer); toastTimer = setTimeout(()=>t.classList.remove("show"), 2600);
}
function countUp(el, target){
  const start = performance.now(), dur = 900;
  function tick(now){
    const p = Math.min(1,(now-start)/dur);
    el.textContent = Math.round(target * (1-Math.pow(1-p,3))).toLocaleString("en-IN");
    if (p<1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

function renderStats(){
  const books = state.books;
  const pagesRead = books.reduce((s,b)=>s+Math.min(b.read,b.pages),0);
  const finished = books.filter(b=>b.shelf==="finished").length;
  const rated = books.filter(b=>b.rating>0);
  countUp($("statBooks"), books.length);
  countUp($("statPages"), pagesRead);
  countUp($("statFinished"), finished);
  $("statRating").textContent = rated.length ? (rated.reduce((s,b)=>s+b.rating,0)/rated.length).toFixed(1) : "–";
  const pct = state.goal ? Math.min(100, Math.round(finished/state.goal*100)) : 0;
  $("goalFill").style.width = pct + "%";
  $("goalTrack").setAttribute("aria-valuenow", pct);
  $("goalText").textContent = finished + " / " + state.goal + " books finished (" + pct + "%)" +
    (finished >= state.goal ? " — goal poora! 🎉" : " — " + (state.goal-finished) + " aur, ho jayega bhai 💪");
  $("goalInput").value = state.goal;
  const today = state.log[dayKey(0)] || 0;
  $("todayText").textContent = today ? ("Aaj " + today + " page padhe. Shabash! 🔥") : "Aaj abhi 0 page — 5 page se shuru karo.";
  renderWeek();
}
function renderWeek(){
  const days = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
  let max = 10;
  const vals = [];
  for (let i=6;i>=0;i--){
    const k = dayKey(-i), v = state.log[k]||0;
    vals.push({v, label: days[new Date(k+"T12:00:00").getDay()], today:i===0});
    max = Math.max(max,v);
  }
  $("weekChart").innerHTML = vals.map(d =>
    '<div class="week-col'+(d.today?" today":"")+'"><b>'+(d.v||"")+'</b>' +
    '<div class="week-bar" style="height:'+Math.max(4,Math.round(d.v/max*52))+'px"></div><span>'+d.label+'</span></div>'
  ).join("");
}

function visibleBooks(){
  const q = $("searchInput").value.trim().toLowerCase();
  const genre = $("genreSelect").value;
  const sort = $("sortSelect").value;
  let list = state.books.filter(b => {
    if (shelfFilter==="fav" && !b.fav) return false;
    if (shelfFilter!=="all" && shelfFilter!=="fav" && b.shelf!==shelfFilter) return false;
    if (genre!=="all" && b.genre!==genre) return false;
    if (q && !(b.title+" "+b.author).toLowerCase().includes(q)) return false;
    return true;
  });
  const by = {
    recent:(a,b)=>b.added-a.added, title:(a,b)=>a.title.localeCompare(b.title),
    rating:(a,b)=>b.rating-a.rating, pages:(a,b)=>b.pages-a.pages,
    progress:(a,b)=>(b.read/b.pages)-(a.read/a.pages)
  };
  return list.sort(by[sort]||by.recent);
}

function renderBooks(){
  const list = visibleBooks();
  $("showingText").textContent = list.length + " of " + state.books.length + " books dikh rahi hain";
  $("emptyState").hidden = list.length > 0;
  $("bookGrid").innerHTML = list.map((b,i)=>{
    const pct = b.pages ? Math.round(Math.min(b.read,b.pages)/b.pages*100) : 0;
    const color = COVERS[Math.abs([...b.title].reduce((s,c)=>s+c.charCodeAt(0),0)) % COVERS.length];
    const stars = [1,2,3,4,5].map(n =>
      '<button type="button" class="star'+(n<=b.rating?" on":"")+'" data-rate="'+n+'" data-id="'+b.id+'" aria-label="Rate '+n+' stars">★</button>').join("");
    return '<article class="book" style="animation-delay:'+(i*55)+'ms">' +
      '<div class="cover" style="background:linear-gradient(150deg,'+color+','+color+'cc)">' +
        '<button type="button" class="fav-btn" data-fav="'+b.id+'" aria-label="Toggle favourite">'+(b.fav?"❤️":"🤍")+'</button>' +
        '<div><div class="genre">'+esc(b.genre)+'</div><h3>'+esc(b.title)+'</h3></div>' +
        '<div class="author">'+esc(b.author)+'</div></div>' +
      '<div class="meta"><span class="badge '+b.shelf+'">'+shelfLabel[b.shelf]+'</span><span>'+b.pages+' pages</span></div>' +
      '<div><div class="meta"><span>'+Math.min(b.read,b.pages)+' / '+b.pages+' page</span><span>'+pct+'%</span></div>' +
      '<div class="progress-track" role="progressbar" aria-valuenow="'+pct+'" aria-valuemin="0" aria-valuemax="100"><div class="progress-fill" style="width:'+pct+'%"></div></div></div>' +
      '<div class="stars" aria-label="Your rating">'+stars+'</div>' +
      '<div class="book-actions">' +
        (b.shelf!=="finished" ? '<button type="button" class="mini-btn" data-continue="'+b.id+'">+15 page</button>' : '') +
        '<select data-shelf-for="'+b.id+'" aria-label="Move shelf">' +
          ["reading","want","finished"].map(s=>'<option value="'+s+'"'+(b.shelf===s?" selected":"")+'>'+shelfLabel[s]+'</option>').join("") +
        '</select>' +
        '<button type="button" class="mini-btn danger" data-del="'+b.id+'" aria-label="Remove book">Hatao</button>' +
      '</div></article>';
  }).join("");
}

function renderInsights(){
  const genres = {}, shelves = {reading:0,want:0,finished:0};
  state.books.forEach(b=>{ genres[b.genre]=(genres[b.genre]||0)+1; shelves[b.shelf]++; });
  const maxG = Math.max(1,...Object.values(genres));
  $("genreBars").innerHTML = "<h3>Genre mix</h3>" + Object.entries(genres).sort((a,b)=>b[1]-a[1]).map(([g,n]) =>
    '<div class="bar-row"><span>'+esc(g)+'</span><div class="bar-track"><div class="bar-fill" style="width:'+Math.round(n/maxG*100)+'%"></div></div><span>'+n+'</span></div>').join("");
  const maxS = Math.max(1,...Object.values(shelves));
  $("shelfBars").innerHTML = "<h3>Shelves</h3>" + Object.entries(shelves).map(([s,n]) =>
    '<div class="bar-row"><span>'+shelfLabel[s]+'</span><div class="bar-track"><div class="bar-fill" style="width:'+Math.round(n/maxS*100)+'%"></div></div><span>'+n+'</span></div>').join("");
  const sel = $("genreSelect"), cur = sel.value;
  sel.innerHTML = '<option value="all">All genres</option>' +
    [...new Set(state.books.map(b=>b.genre))].sort().map(g=>'<option'+(g===cur?" selected":"")+'>'+esc(g)+'</option>').join("");
}
function renderAll(){ renderStats(); renderBooks(); renderInsights(); }

document.querySelectorAll(".tab").forEach(tab => tab.addEventListener("click", ()=>{
  document.querySelectorAll(".tab").forEach(t=>{t.classList.remove("active");t.setAttribute("aria-selected","false");});
  tab.classList.add("active"); tab.setAttribute("aria-selected","true");
  shelfFilter = tab.dataset.shelf; renderBooks();
}));
["searchInput","genreSelect","sortSelect"].forEach(id => $(id).addEventListener("input", renderBooks));

$("bookGrid").addEventListener("click", e => {
  const rate = e.target.closest("[data-rate]"), fav = e.target.closest("[data-fav]"),
        cont = e.target.closest("[data-continue]"), del = e.target.closest("[data-del]");
  if (rate){
    const b = state.books.find(x=>x.id===rate.dataset.id);
    b.rating = Number(rate.dataset.rate); save(); renderAll();
    toast("★".repeat(b.rating) + " — " + b.title + " ko rating mil gayi");
  } else if (fav){
    const b = state.books.find(x=>x.id===fav.dataset.fav);
    b.fav = !b.fav; save(); renderAll();
    toast(b.fav ? "❤️ Favourites mein gaya: " + b.title : "Favourites se hata: " + b.title);
  } else if (cont){
    const b = state.books.find(x=>x.id===cont.dataset.continue);
    b.read = Math.min(b.pages, b.read + 15);
    if (b.shelf==="want") b.shelf = "reading";
    if (b.read >= b.pages){ b.shelf = "finished"; toast("🎉 Khatm! " + b.title + " finished shelf pe gayi"); }
    else toast("📖 " + b.title + " — ab " + b.read + "/" + b.pages + " page");
    logPages(15, true); save(); renderAll();
  } else if (del){
    const b = state.books.find(x=>x.id===del.dataset.del);
    state.books = state.books.filter(x=>x.id!==b.id); save(); renderAll();
    toast("🗑️ Hata diya: " + b.title);
  }
});
$("bookGrid").addEventListener("change", e => {
  const sel = e.target.closest("[data-shelf-for]"); if (!sel) return;
  const b = state.books.find(x=>x.id===sel.dataset.shelfFor);
  b.shelf = sel.value;
  if (b.shelf==="finished") b.read = b.pages;
  save(); renderAll(); toast(shelfLabel[b.shelf] + " — " + b.title);
});

function logPages(n, silent){
  if (state.sampleLog){ state.log = {}; state.sampleLog = false; }
  const k = dayKey(0);
  state.log[k] = (state.log[k]||0) + n;
  if (!silent) toast("🔥 Aaj ke " + state.log[k] + " page log ho gaye");
}
document.querySelectorAll("[data-pages]").forEach(btn => btn.addEventListener("click", ()=>{
  logPages(Number(btn.dataset.pages)); save(); renderStats();
}));
$("logPagesBtn").addEventListener("click", ()=>{
  const n = Number($("customPages").value);
  if (!n || n < 1){ toast("Pehle page count likho bhai"); return; }
  logPages(Math.min(1000,n)); $("customPages").value = ""; save(); renderStats();
});
$("goalSave").addEventListener("click", ()=>{
  const n = Number($("goalInput").value);
  if (!n || n < 1){ toast("Goal 1 se bada rakho"); return; }
  state.goal = Math.min(200,n); save(); renderStats(); toast("🎯 Goal set: " + state.goal + " books");
});

$("pickBtn").addEventListener("click", ()=>{
  const pool = state.books.filter(b=>b.shelf!=="finished");
  if (!pool.length){ $("pickText").textContent = "Sab khatm! Nayi kitaab jodo, phir chunta hoon."; return; }
  const b = pool[Math.floor(Math.random()*pool.length)];
  const left = b.pages - b.read;
  $("pickText").innerHTML = "🌙 <b>" + esc(b.title) + "</b> — " + esc(b.author) +
    " (" + esc(b.genre) + "). " + (b.shelf==="reading" ? left + " page bache hain, aaj 15 page pakke." : "Nayi shuruaat, pehle 10 page aaj hi.");
});

$("addForm").addEventListener("submit", e => {
  e.preventDefault();
  const title = $("fTitle").value.trim(), author = $("fAuthor").value.trim();
  const pages = Math.max(1, Number($("fPages").value)||250);
  const shelf = $("fShelf").value;
  if (!title || !author){ $("formError").textContent = "Title aur author dono chahiye bhai."; return; }
  if (state.books.some(b=>b.title.toLowerCase()===title.toLowerCase() && b.author.toLowerCase()===author.toLowerCase())){
    $("formError").textContent = "Ye kitaab shelf pe pehle se hai."; return;
  }
  $("formError").textContent = "";
  state.books.unshift({ id:"b"+Date.now(), title, author, genre:$("fGenre").value, pages,
    shelf, read: shelf==="finished" ? pages : 0, rating:0, fav:false, added:Date.now() });
  save(); renderAll(); e.target.reset(); $("fPages").value = 250;
  toast("📚 Shelf pe rakh di: " + title);
});

$("copyBtn").addEventListener("click", async ()=>{
  const finished = state.books.filter(b=>b.shelf==="finished");
  const reading = state.books.filter(b=>b.shelf==="reading");
  const text = "📚 Meri BookVault shelf\nFinished: " + finished.length + "/" + state.goal +
    "\nPadh raha hoon: " + (reading.map(b=>b.title).join(", ")||"—") +
    "\nTotal pages: " + state.books.reduce((s,b)=>s+Math.min(b.read,b.pages),0);
  try { await navigator.clipboard.writeText(text); toast("📋 Summary copy ho gayi"); }
  catch(e){ toast(text); }
});
$("exportBtn").addEventListener("click", ()=>{
  const blob = new Blob([JSON.stringify(state,null,2)],{type:"application/json"});
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = "bookvault-shelf.json"; a.click();
  URL.revokeObjectURL(a.href); toast("⬇️ Shelf export ho gayi");
});
$("resetBtn").addEventListener("click", ()=>{
  state = freshState(); save(); renderAll(); toast("↺ Sample shelf wapas aa gayi");
});

const q = QUOTES[new Date().getDate() % QUOTES.length];
$("quoteBox").innerHTML = "“" + q[0] + "”<cite>— " + q[1] + "</cite>";
renderAll();
