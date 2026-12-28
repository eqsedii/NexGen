'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const S = { token: localStorage.getItem('ngat') || '', email: localStorage.getItem('ngae') || '', cur: 'KES', prods: null, cats: [] };
const fmt = n => S.cur + ' ' + (+n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const f0 = n => S.cur + ' ' + Math.round(+n || 0).toLocaleString('en-US');
const dt = s => s ? new Date(s.length === 10 ? s + 'T00:00' : s).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '';
const src = u => /^https?:|^\//.test(u) ? u : '/' + u;
/* Clean in-app dialogs (replace the browser's confirm / prompt pop-ups). Deleting always needs the word DELETE typed. */
function dlg(html, setup) { return new Promise(res => { const o = document.createElement('div'); o.className = 'ov'; o.style.zIndex = 90; o.innerHTML = `<div class="md" style="max-width:420px">${html}</div>`; document.body.appendChild(o); const kd = e => { if (e.key === 'Escape') done(null); }, done = v => { o.remove(); document.removeEventListener('keydown', kd); res(v); }; document.addEventListener('keydown', kd); o.addEventListener('mousedown', e => { if (e.target === o) done(null); }); setup(o, done); }); }
const askDelete = (msg, btn = 'Delete') => dlg(`<h2>🗑 Confirm delete</h2><p style="margin:8px 0 14px;line-height:1.5">${esc(msg)}</p><label class="f">Type <b>DELETE</b> to confirm<input id="dx" autocomplete="off" autocapitalize="characters" placeholder="DELETE"></label><div class="row"><button class="btn d" id="dy" disabled>${esc(btn)}</button><button class="btn o" id="dn">Cancel</button></div>`, (o, done) => { const inp = $('#dx', o), y = $('#dy', o); inp.oninput = () => { y.disabled = inp.value.trim().toUpperCase() !== 'DELETE'; }; inp.onkeydown = e => { if (e.key === 'Enter' && !y.disabled) done(true); }; y.onclick = () => done(true); $('#dn', o).onclick = () => done(false); setTimeout(() => inp.focus(), 60); }).then(v => v === true);
const askText = (title, label, value = '', btn = 'Send') => dlg(`<h2>${esc(title)}</h2><label class="f" style="margin-top:10px">${esc(label)}<input id="tx" type="email" value="${esc(value)}" autocomplete="off"></label><div class="row"><button class="btn g" id="ty">${esc(btn)}</button><button class="btn o" id="tn">Cancel</button></div>`, (o, done) => { const inp = $('#tx', o), go = () => { const v = inp.value.trim(); if (!v) return inp.focus(); done(v); }; inp.onkeydown = e => { if (e.key === 'Enter') go(); }; $('#ty', o).onclick = go; $('#tn', o).onclick = () => done(null); setTimeout(() => inp.focus(), 60); });
const wipe = what => askDelete(`This permanently deletes ${what}. It cannot be undone.`, 'Delete everything');
const DB_ = (cls, attr, v, label = '🗑') => `<button class="btn s d ${cls}" ${attr}="${esc(v)}" aria-label="Delete" title="Delete">${label}</button>`;
const _st = document.createElement('style'); _st.textContent = `.pk{border:1.5px solid var(--ln);border-radius:14px;padding:10px;background:#f8faff;margin-bottom:12px}.pkb{display:flex;align-items:center;gap:8px;background:#fff;border:1.5px solid var(--blue);border-radius:12px;padding:2px 10px}.pkb input{border:0!important;outline:0!important;flex:1;font-size:15px;padding:11px 4px;background:transparent;min-width:0;box-shadow:none!important}.pkb .x{border:0;background:#e8eefb;border-radius:50%;width:26px;height:26px;cursor:pointer}.pkc{display:flex;gap:6px;overflow-x:auto;padding:8px 0 4px}.pkc button{flex:none;border:1px solid var(--ln);background:#fff;border-radius:99px;padding:5px 12px;font-size:12px;font-weight:600;color:var(--navy);cursor:pointer}.pkc button.on{background:var(--navy);color:#fff;border-color:var(--navy)}.pkr{max-height:340px;overflow:auto;margin-top:6px}.pkr .pr{display:flex;align-items:center;gap:10px;padding:8px;border-radius:10px;cursor:pointer;background:#fff;border:1px solid var(--ln);margin-bottom:6px}.pkr .pr:hover{border-color:var(--blue)}.pkr .th{flex:0 0 42px;height:42px;border-radius:8px;background:#eef2fa center/cover;display:grid;place-items:center}.pkr .pm{flex:1;min-width:0}.pkr .pm b{display:block;font-size:13px;word-break:break-word}.pkr .pm span{font-size:12px;color:var(--mu)}.pkr .ad{flex:none;background:var(--green);color:#fff;border-radius:99px;padding:6px 12px;font-weight:700;font-size:12px}.pkr .cu{border-style:dashed;background:#fffdf3}.pkr mark{background:#fff3b0;border-radius:3px;padding:0}.it{grid-template-columns:24px 44px 1fr auto!important}.ith{width:44px;height:44px;border-radius:10px;background:#eef2fa center/cover;display:grid;place-items:center;font-size:18px}.itn input{width:100%;box-sizing:border-box}.it.np{box-shadow:inset 3px 0 0 var(--amber);padding-left:6px}.it.flash{animation:flsh 1.4s}@keyframes flsh{0%{background:#d9f7d2}100%{background:transparent}}.qs{display:flex;align-items:center;gap:4px}.qs button{width:34px;height:34px;border-radius:50%;border:1.5px solid var(--navy);background:#fff;font-size:18px;font-weight:700;cursor:pointer;color:var(--navy);padding:0}.qs input{width:64px;text-align:center}.qbar{position:sticky;bottom:0;z-index:20;display:flex;align-items:center;gap:10px;flex-wrap:wrap;background:#fff;border:1px solid var(--ln);border-radius:16px;padding:12px 16px;box-shadow:0 -6px 20px rgba(8,31,92,.14);margin-top:8px}.qbar small{display:block;color:var(--mu);font-size:11px}.qbar b{font-size:20px;color:var(--navy)}.stp{display:inline-grid;place-items:center;width:26px;height:26px;border-radius:50%;background:var(--navy);color:#fff;font-size:13px;margin-right:8px}.rv{border:1px solid var(--ln);border-radius:12px;padding:10px;margin-bottom:8px}.rv.warn{border-color:var(--amber);background:#fffaf0}.rv .rq{width:70px}.sg{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}`; document.head.appendChild(_st);
const SRC = { website: '🌐 Website', admin: '🧑‍💼 Admin', upload: '📎 Upload' };
const lazy = u => new Promise((ok, no) => { if (document.querySelector(`script[src="${u}"]`)) return ok(); const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = () => no(new Error('Could not load the file reader. Check your internet connection.')); document.head.appendChild(s); });
const CDN = 'https://cdnjs.cloudflare.com/ajax/libs/';
async function fileText(file) {
  const ext = (file.name.split('.').pop() || '').toLowerCase(), buf = await file.arrayBuffer();
  if (ext === 'docx') { await lazy(CDN + 'mammoth/1.6.0/mammoth.browser.min.js'); return (await mammoth.extractRawText({ arrayBuffer: buf })).value; }
  if (ext === 'pdf') {
    await lazy(CDN + 'pdf.js/3.11.174/pdf.min.js'); pdfjsLib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob([`importScripts("${CDN}pdf.js/3.11.174/pdf.worker.min.js")`], { type: 'text/javascript' }));
    const pdf = await pdfjsLib.getDocument({ data: buf }).promise; let out = '';
    for (let n = 1; n <= pdf.numPages && n <= 30; n++) { const tc = await (await pdf.getPage(n)).getTextContent(), rows = new Map(); for (const it of tc.items) { const y = Math.round(it.transform[5] / 3); (rows.get(y) || rows.set(y, []).get(y)).push(it); } out += [...rows.entries()].sort((x, y) => y[0] - x[0]).map(([, r]) => r.sort((x, y) => x.transform[4] - y.transform[4]).map(i => i.str).join(' ').replace(/\s+/g, ' ').trim()).join('\n') + '\n'; }
    return out;
  }
  if (ext === 'doc') throw new Error('Old .doc files cannot be read. Save the file as .docx or PDF, or paste the list instead.');
  return new TextDecoder().decode(buf);
}
const b64 = file => new Promise(ok => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.readAsDataURL(file); });
const norm = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\bbp\b/g, 'blood pressure').replace(/\bwheel chair/g, 'wheelchair').replace(/\s+/g, ' ').trim();
const STOP = new Set(['the', 'and', 'for', 'with', 'of', 'a', 'an', 'to', 'in', 'pcs', 'pc', 'set', 'size']);
const stem = w => w.length > 3 && w.endsWith('s') ? w.slice(0, -1) : w;
const toks = s => norm(s).split(' ').filter(w => w.length > 1 && !STOP.has(w)).map(stem);
let PXI, PXS;
const pidx = () => { const ps = S.prods || []; if (!PXI || PXS !== ps) { PXI = ps.map(p => ({ p, n: norm(p.name), c: norm(p.category), s: norm(p.summary || ''), w: toks(p.name) })); PXS = ps; } return PXI; };
function searchProds(q, cat, lim = 40) {
  const t = norm(q).split(' ').filter(Boolean).map(stem), L = pidx().filter(x => !cat || x.p.category === cat);
  if (!t.length) return L.map(x => x.p).sort((a, b) => a.name.localeCompare(b.name)).slice(0, lim);
  const full = norm(q), R = [];
  for (const x of L) { const hay = x.n + ' ' + x.c + ' ' + x.s; let sc = 0, ok = true;
    for (const w of t) { if (!hay.includes(w)) { ok = false; break; } sc += x.n.split(' ').some(v => v.startsWith(w)) ? 3 : x.n.includes(w) ? 2 : x.c.includes(w) ? 1 : .5; }
    if (!ok) continue; if (x.n.startsWith(full)) sc += 3; else if (x.n.includes(full)) sc += 2; R.push([sc, x]); }
  if (!R.length && full.length > 3) { const bg = s => { const a = new Set(); for (let i = 0; i < s.length - 1; i++) a.add(s.slice(i, i + 2)); return a; }, B = bg(full.replace(/ /g, '')); for (const x of L) { let d = 0; for (const wd of x.n.split(' ')) { if (wd.length < 3) continue; const A = bg(wd); let k = 0; B.forEach(g => A.has(g) && k++); d = Math.max(d, 2 * k / (A.size + B.size || 1)); } if (d >= .55) R.push([d, x]); } }
  return R.sort((a, b) => b[0] - a[0] || a[1].p.name.localeCompare(b[1].p.name)).slice(0, lim).map(r => r[1].p);
}
function rank(name) {
  const A = new Set(toks(name)); if (!A.size) return [];
  const nA = [...A].filter(w => /\d/.test(w)), out = [];
  for (const x of pidx()) { const B = new Set(x.w); if (!B.size) continue; let k = 0;
    A.forEach(w => { if (B.has(w)) k++; else for (const b of B) if (b.length > 3 && w.length > 3 && (b.startsWith(w) || w.startsWith(b))) { k += .7; break; } });
    let sc = .65 * (k / A.size) + .35 * (k / B.size); if (nA.length) sc += nA.every(w => B.has(w)) ? .1 : -.25;
    if (sc > 0) out.push({ p: x.p, score: Math.max(0, Math.min(1, sc)) }); }
  return out.sort((a, b) => b.score - a.score).slice(0, 5);
}
function parseLines(text) {
  const out = [];
  for (const raw of String(text).split(/\r?\n/)) {
    let l = raw.replace(/\t/g, ' ').trim(); if (l.length < 3) continue; const orig = l;
    l = l.replace(/^\s*(?:\d{1,3}\s*[.)]\s+|[-•*·▪●]\s*)/, '');
    if (/^(item|description|qty|quantity|s\/?n|no\b|total|sub\s*total|vat|date|page|tel|phone|email|address|dear|regards|thank|kind|yours|please|quotation|request|ref|from|to)\b/i.test(l)) continue;
    l = l.replace(/(?:ksh|kes)\.?\s*[\d,.]+/gi, ' ').replace(/\d{1,3}(?:,\d{3})+(?:\.\d+)?/g, ' ').replace(/@\s*[\d.]*/g, ' ');
    let qty = 0, m;
    const idx = () => { l = l.replace(/^\d{1,3}\s+(?=[A-Za-z])/, ''); };
    if ((m = l.match(/(?:^|\s)(\d{1,4})\s*(?:x|×|pcs|pc|pieces|units|unit|nos|boxes|box|packs|pack|pairs|pair|rolls|roll|sets|set|cartons|carton)\b\.?/i))) { qty = +m[1]; l = l.replace(m[0], ' '); idx(); }
    else if ((m = l.match(/(?:^|\s)(?:x\s+|×\s*|x(?=\d{1,2}\b)|qty:?\s*|quantity:?\s*)(\d{1,4})\b/i))) { qty = +m[1]; l = l.replace(m[0], ' '); idx(); }
    else { const lead = l.match(/^(\d{1,4})\s+(?=[A-Za-z])/), trail = l.match(/\s(\d{1,4})\s*$/); if (trail) { qty = +trail[1]; l = l.replace(/\s\d{1,4}\s*$/, ''); if (lead) l = l.replace(/^\d{1,4}\s+/, ''); } else if (lead) { qty = +lead[1]; l = l.replace(/^\d{1,4}\s+/, ''); } }
    const name = l.replace(/\s+/g, ' ').replace(/^[\s\-–:,;|.]+|[\s\-–:,;|.]+$/g, '');
    if ((name.match(/[A-Za-z]/g) || []).length < 3) continue;
    out.push({ raw: orig, name, qty: Math.max(1, qty || 1) }); if (out.length >= 80) break;
  }
  return out;
}
const pkUse = () => { try { return JSON.parse(localStorage.getItem('ngpu') || '{}'); } catch { return {}; } };
const pkBump = id => { try { const u = pkUse(); u[id] = (u[id] || 0) + 1; localStorage.setItem('ngpu', JSON.stringify(u)); } catch { } };
const hl = (t, q) => { let h = esc(t); for (const w of norm(q).split(' ').filter(x => x.length > 1 && !['amp', 'quot', 'lt', 'gt'].includes(x))) h = h.replace(new RegExp('(' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig'), '<mark>$1</mark>'); return h; };
function picker(host, onPick, o = {}) {
  const prods = S.prods || [], cats = [...new Set(prods.map(p => p.category))].sort(); let cat = '', q = '';
  host.innerHTML = `<div class="pk"><div class="pkb"><span>🔍</span><input type="search" placeholder="Search ${prods.length} products: name, model, category…" autocomplete="off" enterkeyhint="search"><button type="button" class="x hide" aria-label="Clear">✕</button></div><div class="pkc"><button type="button" data-c="" class="on">All</button>${cats.map(c => `<button type="button" data-c="${esc(c)}">${esc(c)}</button>`).join('')}</div><div class="pkr"></div></div>`;
  const inp = $('input', host), res = $('.pkr', host), clr = $('.x', host);
  const row = p => `<div class="pr" data-p="${esc(p.id)}"><div class="th" style="${p.images[0] ? `background-image:url('${esc(src(p.images[0]))}')` : ''}">${p.images[0] ? '' : '📦'}</div><div class="pm"><b>${hl(p.name, q)}</b><span>${esc(p.category)} · ${p.price ? f0(p.price) : 'No price'}${p.stock === 'out_of_stock' ? ' · ❌ out of stock' : ''}</span></div><span class="ad">＋ Add</span></div>`;
  let hits = [];
  const draw = () => {
    hits = q || cat ? searchProds(q, cat, 40) : []; let h = '';
    if (!q && !cat) { const u = pkUse(), fr = prods.filter(p => u[p.id]).sort((a, b) => u[b.id] - u[a.id]).slice(0, 6); h = fr.length ? `<div class="sm mu" style="margin:6px 2px">⭐ Frequently used</div>` + fr.map(row).join('') : `<div class="sm mu" style="padding:8px 2px">Type a name or model, or pick a category above.</div>`; hits = fr; }
    else h = (hits.length ? hits.map(row).join('') : `<div class="sm mu" style="padding:8px 2px">No product found${q ? ' for “' + esc(q) + '”' : ''}.</div>`) + (hits.length >= 40 ? '<div class="sm mu" style="padding:4px 2px">Showing the first 40. Type more to narrow.</div>' : '');
    if (q.trim().length > 1 && !o.nocustom) h += `<div class="pr cu" data-x="1"><div class="th">➕</div><div class="pm"><b>Add “${esc(q.trim())}” as a custom item</b><span>Not in your products. Set the price after adding.</span></div><span class="ad">＋ Add</span></div>`;
    res.innerHTML = h; clr.classList.toggle('hide', !q);
  };
  const pick = r => { if (r.dataset.x) onPick(null, q.trim()); else { const p = prods.find(x => x.id === r.dataset.p); if (!p) return; pkBump(p.id); onPick(p); } const a = $('.ad', r); a.textContent = '✓ Added'; setTimeout(() => { if (a.isConnected) a.textContent = '＋ Add'; }, 900); };
  inp.oninput = () => { q = inp.value; draw(); };
  inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); const r = $('.pr', res); if (r && (hits.length || r.dataset.x)) pick(r); } };
  clr.onclick = () => { inp.value = q = ''; draw(); inp.focus(); };
  $('.pkc', host).onclick = e => { const b = e.target.closest('button'); if (!b) return; cat = b.dataset.c; $$('.pkc button', host).forEach(x => x.classList.toggle('on', x === b)); draw(); };
  res.onclick = e => { const r = e.target.closest('.pr'); if (r) pick(r); };
  draw(); if (o.focus) inp.focus();
}
let touch = () => { };
async function newQ() {
  let cu = []; try { cu = (await api('/admin/customers')).customers; } catch { }
  const m = modal(`<h2>➕ New quotation</h2><p class="mu sm">Start typing a name: existing customers are suggested and filled in for you. Next you add products by searching.</p><div class="grid2"><label class="f">Customer name *<input id="nq_n" list="nq_dl" autocomplete="off"><datalist id="nq_dl">${cu.map(c => `<option value="${esc(c.name)}">${esc(c.org || c.phone || '')}</option>`).join('')}</datalist></label><label class="f">Phone / WhatsApp<input id="nq_p"></label><label class="f">Email<input id="nq_e" type="email"></label><label class="f">Organisation<input id="nq_o"></label><label class="f">Location<input id="nq_l"></label></div><label class="f">Notes<textarea id="nq_m" rows="2"></textarea></label><div class="row"><button class="btn g" id="nq_go">Create &amp; add items</button><button class="btn o" data-close>Cancel</button></div>`);
  m.$('#nq_n').onchange = e => { const c = cu.find(x => x.name.toLowerCase() === e.target.value.trim().toLowerCase()); if (c) { if (!m.$('#nq_p').value) m.$('#nq_p').value = c.phone || ''; if (!m.$('#nq_e').value) m.$('#nq_e').value = c.email || ''; if (!m.$('#nq_o').value) m.$('#nq_o').value = c.org || ''; if (!m.$('#nq_l').value) m.$('#nq_l').value = c.location || ''; } };
  m.$('#nq_go').onclick = async e => { e.target.disabled = true; try { const r = await api('/admin/quotations', { body: { name: m.$('#nq_n').value, phone: m.$('#nq_p').value, email: m.$('#nq_e').value, org: m.$('#nq_o').value, location: m.$('#nq_l').value, notes: m.$('#nq_m').value, source: 'admin' } }); m.close(); location.hash = '#/quotations/' + r.id; } catch (x) { toast(x.message, 1); e.target.disabled = false; } };
}
async function importList(o = {}) {
  if (!S.prods) S.prods = (await api('/admin/products')).products;
  let file = o.file || null, rows = [], cu = []; if (o.mode === 'new') { try { cu = (await api('/admin/customers')).customers; } catch { } }
  const m = modal('<div id="imb"></div>', true), box = m.$('#imb');
  const step1 = txt => {
    box.innerHTML = `<h2>📋 Add items from a list</h2><p class="mu sm">Upload a PDF or Word file (max 1.4 MB) or paste the list. You review every line before anything is added.</p><label class="drop"><input type="file" id="lf" accept=".pdf,.docx,.txt,.csv" class="hide">📄 Tap to choose a PDF or Word file</label><div id="lnote" class="sm mu" style="margin:6px 0"></div><label class="f">…or paste the list (one item per line, e.g. 5 x Hospital bed)<textarea id="lt" rows="6">${esc(txt || '')}</textarea></label><div class="row"><button class="btn g" id="lrd">Read list</button><button class="btn o" data-close>Cancel</button></div>`;
    m.$('#lf').onchange = async e => { const f = e.target.files[0]; if (!f) return; if (f.size > 1.4e6) { e.target.value = ''; return toast('File is too big (max 1.4 MB).', 1); } m.$('#lnote').textContent = 'Reading ' + f.name + '…';
      try { const tx = await fileText(f); file = /\.(pdf|docx)$/i.test(f.name) ? f : null; m.$('#lt').value = tx.trim(); m.$('#lnote').textContent = tx.trim() ? '✅ File read. Press “Read list”.' : 'No text found (scanned file?). It will still be attached; type the items below.'; } catch (x) { m.$('#lnote').textContent = ''; toast(x.message, 1); } };
    m.$('#lrd').onclick = () => { const L = parseLines(m.$('#lt').value); if (!L.length) return toast('No item lines found. Put one item per line.', 1); rows = L.map(l => { const c = rank(l.name), b = c[0], s = c[1], auto = b && b.score >= .78 && (!s || b.score - s.score >= .1); return { raw: l.raw, name: l.name, qty: l.qty, cands: c.filter(x => x.score >= .3).slice(0, 3), pick: auto ? b.p : null, custom: false }; }); step2(); };
  };
  const rowH = (r, i) => `<div class="rv ${r.pick || r.custom ? '' : 'warn'}" data-i="${i}"><div class="row" style="gap:8px"><input class="rq" type="number" min="1" value="${r.qty}" data-rq aria-label="Quantity"><span style="flex:1;font-size:13px">“${esc(r.raw)}”</span><button class="btn s d" data-rx aria-label="Remove line">✕</button></div><div style="margin-top:8px;font-size:13px">${r.pick ? `✅ <b>${esc(r.pick.name)}</b> <span class="mu">· ${r.pick.price ? f0(r.pick.price) : 'no price'}</span> <button class="btn s o" data-rc>Change</button>` : r.custom ? `📝 Custom item: <b>${esc(r.name)}</b> <button class="btn s o" data-rc>Change</button>` : '⚠ No sure match. Pick the right product:'}</div>${r.pick || r.custom ? '' : `<div class="sg">${r.cands.map(c => `<button class="btn s o" data-rs="${esc(c.p.id)}">${esc(c.p.name)}</button>`).join('')}<button class="btn s" data-rc>🔍 Search</button><button class="btn s o" data-rk>Keep as typed</button></div>`}<div class="rvp"></div></div>`;
  const step2 = () => {
    const ok = rows.filter(r => r.pick).length, bad = rows.filter(r => !r.pick && !r.custom).length;
    const top = o.mode === 'new' ? `<div class="grid2"><label class="f">Customer name *<input id="l_n" list="l_dl" autocomplete="off"><datalist id="l_dl">${cu.map(c => `<option value="${esc(c.name)}">`).join('')}</datalist></label><label class="f">Phone<input id="l_p"></label><label class="f">Email<input id="l_e" type="email"></label><label class="f">Organisation<input id="l_o"></label></div>` : '';
    const keep = o.mode === 'new' && box.querySelector('#l_n') ? ['l_n', 'l_p', 'l_e', 'l_o'].map(k => m.$('#' + k).value) : [];
    box.innerHTML = `<div class="row" style="margin-bottom:6px"><h2>Review the list</h2><span class="sp"></span><button class="btn s o" id="lbk">← Back</button></div><p class="sm" style="margin:0 0 10px">${rows.length} lines · ✅ ${ok} matched · ⚠ ${bad} need a look <span class="mu">(unresolved lines are added as custom items)</span></p>${top}<div id="rvl">${rows.map(rowH).join('')}</div><div class="row" style="margin-top:10px"><button class="btn g" id="lgo" ${rows.length ? '' : 'disabled'}>${o.mode === 'new' ? 'Create quotation' : 'Add ' + rows.length + ' item' + (rows.length === 1 ? '' : 's')}</button><button class="btn o" data-close>Cancel</button></div>`;
    keep.forEach((v, k) => m.$('#' + ['l_n', 'l_p', 'l_e', 'l_o'][k]).value = v);
    const ln = m.$('#l_n'); if (ln) ln.onchange = e => { const c = cu.find(x => x.name.toLowerCase() === e.target.value.trim().toLowerCase()); if (c) { if (!m.$('#l_p').value) m.$('#l_p').value = c.phone || ''; if (!m.$('#l_e').value) m.$('#l_e').value = c.email || ''; if (!m.$('#l_o').value) m.$('#l_o').value = c.org || ''; } };
    m.$('#lbk').onclick = () => step1(m.$('#lt') ? m.$('#lt').value : rows.map(r => r.qty + ' x ' + r.name).join('\n'));
  };
  box.onclick = async e => {
    const rv = e.target.closest('.rv'), r = rv && rows[+rv.dataset.i], t = e.target.closest('button'); if (!t) return;
    if (t.dataset.rx !== undefined) { rows.splice(+rv.dataset.i, 1); step2(); }
    else if (t.dataset.rs) { r.pick = S.prods.find(p => p.id === t.dataset.rs); step2(); }
    else if (t.dataset.rk !== undefined) { r.custom = true; step2(); }
    else if (t.dataset.rc !== undefined) { const h = $('.rvp', rv); picker(h, (p, tx) => { if (p) { r.pick = p; r.custom = false; } else { r.pick = null; r.custom = true; r.name = tx; } step2(); }, { focus: 1 }); }
    else if (t.id === 'lgo') {
      const items = rows.map(r => r.pick ? { pid: r.pick.id, name: r.pick.name, qty: r.qty, price: r.pick.price || 0, bought: true } : { pid: '', name: r.name, qty: r.qty, price: 0, bought: true });
      if (o.mode !== 'new') { Q.items.push(...items); drawItems(); touch(); m.close(); return toast(items.length + ' item(s) added. Check the prices.'); }
      const name = m.$('#l_n').value.trim(); if (!name) return toast('Enter the customer name.', 1); t.disabled = true;
      try { const body = { name, phone: m.$('#l_p').value, email: m.$('#l_e').value, org: m.$('#l_o').value, source: 'upload', items }; if (file) body.file = { name: file.name, data: await b64(file) };
        const x = await api('/admin/quotations', { body }); m.close(); toast('Quotation created. Check the prices.'); location.hash = '#/quotations/' + x.id; } catch (x) { toast(x.message, 1); t.disabled = false; }
    }
  };
  box.oninput = e => { const rv = e.target.closest('.rv'); if (rv && e.target.dataset.rq !== undefined) rows[+rv.dataset.i].qty = Math.max(1, parseInt(e.target.value) || 1); };
  if (o.text) { rows = parseLines(o.text).map(l => { const c = rank(l.name), b = c[0], s = c[1], auto = b && b.score >= .78 && (!s || b.score - s.score >= .1); return { raw: l.raw, name: l.name, qty: l.qty, cands: c.filter(x => x.score >= .3).slice(0, 3), pick: auto ? b.p : null, custom: false }; }); if (rows.length) step2(); else { step1(o.text); toast('No clear item lines found. Edit the text.', 1); } } else step1();
}
let FM;
async function qDoc() { try { await saveQ(true); const h = await api(`/admin/quotations/${Q.id}/html`); const m = modal(`<div class="row" style="margin-bottom:10px"><h2>${esc(Q.no)}</h2><span class="sp"></span><button class="btn s o" id="ip">⬇️ PDF</button><button class="btn s o" data-close>Close</button></div><iframe id="if" title="Quotation"></iframe>`, true); m.$('#if').srcdoc = h.html; m.$('#ip').onclick = () => dlPdf(`/admin/quotations/${Q.id}/pdf`, Q.no); } catch (x) { toast(x.message, 1); } }
async function qMail() { try { await saveQ(true); const to = await askText('✉️ Email quotation', 'Send to this email address', Q.email || ''); if (!to) return; const x = await api(`/admin/quotations/${Q.id}/send`, { body: { email: to } }); x.mail.ok ? toast(x.mail.dev ? 'Test mode: logged, not sent' : 'Quotation emailed to ' + to) : toast('Email failed: ' + x.mail.error, 1); } catch (x) { toast(x.message, 1); } }
async function qWa() { try { await saveQ(true); const h = await api(`/admin/quotations/${Q.id}/html`), sub = Q.items.reduce((s, i) => s + i.qty * i.price, 0), dc = Math.min(+$('#disc').value || 0, sub), tot = sub - dc + Math.round((sub - dc) * (+$('#vat').value || 0)) / 100; waPdf({ kind: 'quotation', no: Q.no, name: Q.name, phone: Q.phone, total: tot, link: h.link, path: `/admin/quotations/${Q.id}/pdf` }); } catch (x) { toast(x.message, 1); } }
async function qDup() { try { const r = await api(`/admin/quotations/${Q.id}/duplicate`, { body: {} }); toast('Duplicated'); location.hash = '#/quotations/' + r.id; } catch (x) { toast(x.message, 1); } }
async function qFile(read) {
  try { const f = await api(`/admin/quotations/${Q.id}/file`), blob = new Blob([Uint8Array.from(atob(f.data), c => c.charCodeAt(0))], { type: f.type });
    if (!read) { const l = document.createElement('a'); l.href = URL.createObjectURL(blob); l.download = f.name; l.click(); return; }
    toast('Reading the file…'); await importList({ mode: 'append', text: await fileText(new File([blob], f.name, { type: f.type })) });
  } catch (x) { toast(x.message, 1); }
}
const ST = { new: 'New', in_progress: 'In progress', paid: 'Paid', cancelled: 'Cancelled' };
async function getPdf(path) { const r = await fetch('/api' + path, { headers: { Authorization: 'Bearer ' + S.token } }); if (!r.ok) { let d = {}; try { d = await r.json(); } catch { } throw new Error(d.error || 'Could not make the PDF (' + r.status + ')'); } return r.blob(); }
const savePdf = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 8000); };
async function dlPdf(path, no) { try { toast('Preparing PDF…'); savePdf(await getPdf(path), 'NexGen-' + no + '.pdf'); } catch (x) { toast(x.message, 1); } }
/* WhatsApp: customer gets the PDF (as a link that opens the PDF) or you share the PDF file itself */
function waPdf(o) {
  const m = modal(`<h2>🟢 Send ${o.kind} on WhatsApp</h2><p class="mu sm" style="margin:6px 0 12px">${esc(o.no)} · ${esc(o.name)}${o.total ? ' · ' + fmt(o.total) : ''}</p><label class="f">WhatsApp number<input id="wn" value="${esc(o.phone || '')}" inputmode="tel" placeholder="0712 345 678"></label><div class="row" style="flex-direction:column;align-items:stretch;gap:8px"><button class="btn wa" id="wl">🟢 Send PDF link to this number</button><button class="btn o hide" id="wf">📎 Share the PDF file itself</button><button class="btn o" id="wd">⬇️ Download PDF</button><button class="btn o" data-close>Close</button></div><p class="mu sm" style="margin:10px 0 0">The link opens the PDF on the customer's phone. “Share the PDF file” attaches the PDF itself: choose WhatsApp, then the customer's chat.</p>`);
  let file = null; getPdf(o.path).then(b => { file = new File([b], 'NexGen-' + o.no + '.pdf', { type: 'application/pdf' }); if (navigator.canShare && navigator.canShare({ files: [file] })) m.$('#wf').classList.remove('hide'); }).catch(() => { });
  m.$('#wl').onclick = () => { const n = waNum(m.$('#wn').value); if (n.length < 9) return toast('That number does not look right.', 1); const msg = `Hello ${o.name}, here is your ${o.kind} ${o.no} from ${S.set.settings.company}${o.total ? ' (Total: ' + fmt(o.total) + ')' : ''}.\n\nOpen or download the PDF here:\n${o.link}\n\n${o.kind === 'quotation' ? 'Reply here to confirm your order. Thank you!' : 'Thank you for your payment. 🙏'}`; window.open(`https://wa.me/${n}?text=${encodeURIComponent(msg)}`, '_blank'); };
  m.$('#wf').onclick = async () => { try { await navigator.share({ files: [file], title: o.kind + ' ' + o.no, text: `${o.kind} ${o.no} from ${S.set.settings.company}` }); } catch (x) { if (x.name !== 'AbortError') toast('Could not share the file. Use the link or download instead.', 1); } };
  m.$('#wd').onclick = async () => { try { savePdf(file || await getPdf(o.path), 'NexGen-' + o.no + '.pdf'); } catch (x) { toast(x.message, 1); } };
}
const waNum = p => { let d = String(p).replace(/\D/g, ''); if (d.startsWith('0')) d = '254' + d.slice(1); else if (d.length === 9) d = '254' + d; return d; };
function burst(e = ['🎉', '✨', '💚', '🩺', '✅']) { if (matchMedia('(prefers-reduced-motion:reduce)').matches) return; for (let i = 0; i < 18; i++) { const x = document.createElement('span'); x.className = 'bst'; x.textContent = e[i % e.length]; x.style.left = (38 + Math.random() * 24) + 'vw'; x.style.top = '58vh'; x.style.setProperty('--dx', (Math.random() * 260 - 130) + 'px'); x.style.setProperty('--dy', -(120 + Math.random() * 240) + 'px'); document.body.appendChild(x); setTimeout(() => x.remove(), 1300); } }
function addEyes() { $$('input[type=password]:not([data-eye])').forEach(i => { i.dataset.eye = 1; const w = document.createElement('span'); w.className = 'pw'; i.parentNode.insertBefore(w, i); w.appendChild(i); const b = document.createElement('button'); b.type = 'button'; b.className = 'eye'; b.textContent = '👁️'; b.setAttribute('aria-label', 'Show password'); b.onclick = () => { const on = i.type === 'password'; i.type = on ? 'text' : 'password'; b.textContent = on ? '🙈' : '👁️'; b.setAttribute('aria-label', on ? 'Hide password' : 'Show password'); }; w.appendChild(b); }); }
new MutationObserver(addEyes).observe(document.documentElement, { childList: true, subtree: true });
let toastT; const toast = (m, bad) => { const t = $('#toast'); t.textContent = (bad ? '⚠️ ' : '✅ ') + m; t.className = 'on' + (bad ? ' bad' : ''); clearTimeout(toastT); toastT = setTimeout(() => t.className = '', bad ? 5000 : 2400); };
async function api(p, o = {}) {
  const r = await fetch('/api' + p, { method: o.method || (o.body ? 'POST' : 'GET'), headers: { 'Content-Type': 'application/json', ...(S.token ? { Authorization: 'Bearer ' + S.token } : {}) }, body: o.body ? JSON.stringify(o.body) : undefined });
  let d; try { d = await r.json(); } catch { d = {}; }
  if (!r.ok) { if (r.status === 401 && S.token && !o.quiet) signOut(true); throw new Error(d.error || 'Something went wrong (' + r.status + ')'); }
  return d;
}
function modal(html, wide) {
  const o = document.createElement('div'); o.className = 'ov'; o.innerHTML = `<div class="md${wide ? ' wide' : ''}">${html}</div>`; document.body.appendChild(o);
  o.addEventListener('mousedown', e => { if (e.target === o) o.remove(); }); o.addEventListener('click', e => { if (e.target.closest('[data-close]')) o.remove(); });
  return { el: o, close: () => o.remove(), $: s => $(s, o) };
}

/* ---------------- sign in / sign up / reset ---------------- */
const setAuth = (t, e) => { S.token = t; S.email = e; localStorage.setItem('ngat', t); localStorage.setItem('ngae', e); };
function signOut(expired) { api('/auth/logout', { body: {}, quiet: true }).catch(() => {}); S.token = ''; localStorage.removeItem('ngat'); authView('login', expired ? 'Your session expired. Please sign in again.' : ''); }
function authView(mode, note, kind) {
  const L = { login: ['Sign in', 'Sign in to manage quotations, invoices and products.'], signup: ['Create admin account', S.hasAdmin ? 'Create another administrator account.' : 'Set up the first administrator for this system.'], forgot: ['Forgot password', 'Enter your admin email and we will send you a 6-digit code.'], reset: ['Reset password', 'Enter the code from your email and choose a new password.'] }[mode];
  const em = esc(S.rs || '');
  const fields = {
    login: `<label class="f">Email<input type="email" name="email" autocomplete="username" required></label><label class="f">Password<input type="password" name="password" autocomplete="current-password" required></label>`,
    signup: `<label class="f">Email<input type="email" name="email" autocomplete="username" required></label><label class="f">Password (min 8 characters)<input type="password" name="password" minlength="8" autocomplete="new-password" required></label><label class="f">Confirm password<input type="password" name="confirm" minlength="8" autocomplete="new-password" required></label>`,
    forgot: `<label class="f">Admin email<input type="email" name="email" value="${em}" autocomplete="username" required></label>`,
    reset: `<label class="f">Email<input type="email" name="email" value="${em}" autocomplete="username" required></label><label class="f">6-digit code<input name="code" inputmode="numeric" maxlength="6" pattern="[0-9]{6}" autocomplete="one-time-code" required style="letter-spacing:6px;font-size:18px;text-align:center"></label><label class="f">New password (min 8 characters)<input type="password" name="password" minlength="8" autocomplete="new-password" required></label><label class="f">Confirm new password<input type="password" name="confirm" minlength="8" autocomplete="new-password" required></label>`
  }[mode];
  const btn = { login: 'Sign in', signup: 'Create account', forgot: 'Send code', reset: 'Set new password' }[mode];
  const links = { login: `<a class="lnk" href="#" data-m="forgot">Forgot password?</a>${S.signup ? '<a class="lnk" href="#" data-m="signup">Create an admin account</a>' : ''}`, signup: S.hasAdmin ? '<a class="lnk" href="#" data-m="login">Back to sign in</a>' : '', forgot: '<a class="lnk" href="#" data-m="login">Back to sign in</a>', reset: '<a class="lnk" href="#" data-m="forgot">Send a new code</a><a class="lnk" href="#" data-m="login">Back to sign in</a>' }[mode];
  $('#app').innerHTML = `<div class="auth"><div class="box"><div class="brand"><img src="/media/logo-round.png" alt=""><div><b>NexGen</b><small>MEDICAL SUPPLIES LIMITED</small></div></div><h1>${L[0]}</h1><p class="mu sm" style="margin:0 0 14px">${L[1]}</p><div id="am">${note ? `<div class="msg ${kind || ''}">${esc(note)}</div>` : ''}${!S.mail && mode !== 'login' && mode !== 'signup' ? '<div class="msg">Email is not switched on yet, so the code cannot be emailed. Please contact your website administrator.</div>' : ''}</div><form id="af">${fields}<button class="btn" style="width:100%">${btn}</button></form>${links}</div></div>`;
  $('#af').onsubmit = async e => {
    e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)), b = e.target.querySelector('button'), say = (m, k) => $('#am').innerHTML = `<div class="msg ${k || ''}">${esc(m)}</div>`;
    if (f.confirm !== undefined && f.confirm !== f.password) return say('The two passwords do not match.', 'bad');
    b.disabled = true;
    try {
      if (mode === 'forgot') { await api('/auth/forgot', { body: f }); S.rs = f.email; return authView('reset', 'If that email belongs to an admin, a code has been sent. It expires in 15 minutes.', 'ok'); }
      const r = await api('/auth/' + (mode === 'reset' ? 'reset' : mode), { body: f }); setAuth(r.token, r.email); S.rs = '';
      if (mode === 'reset') toast('Password changed. You are signed in.'); await enter(); burst(['👋', '✨', '🩺', '💚']);
    } catch (x) { say(x.message, 'bad'); b.disabled = false; }
  };
  $$('[data-m]').forEach(a => a.onclick = e => { e.preventDefault(); authView(a.dataset.m); });
}

/* ---------------- shell & router ---------------- */
const NAV = [['#/', 'Dashboard', '📊'], ['#/quotations', 'Quotations', '📝'], ['#/invoices', 'Invoices', '🧾'], ['#/products', 'Products', '📦'], ['#/quoteproducts', 'Quote products', '🧩'], ['#/inventory', 'Inventory', '🏷️'], ['#/customers', 'Customers', '👥'], ['#/emails', 'Email log', '✉️'], ['#/settings', 'Settings', '⚙️']];
function shell() {
  $('#app').innerHTML = `<div class="top"><button class="burger" id="bg" aria-label="Menu">☰</button><div class="brand"><img src="/media/logo-round.png" alt=""><div><b>NexGen</b><small>ADMIN MANAGEMENT SYSTEM</small></div></div><span class="sp"></span><span class="who">${esc(S.email)}</span><button class="btn s o" id="lo">Sign out</button></div><div class="shell"><nav class="side" id="sd">${NAV.map(n => `<a href="${n[0]}" data-n="${n[0]}">${n[2]} ${n[1]}</a>`).join('')}<a href="/" target="_blank" rel="noopener" style="margin-top:14px;color:var(--mu)">🌐 View website</a></nav><main id="mn"></main></div><div class="scrim hide" id="sc"></div>`;
  const side = (on) => { $('#sd').classList.toggle('on', on); $('#sc').classList.toggle('hide', !on); };
  $('#bg').onclick = () => side(!$('#sd').classList.contains('on')); $('#sc').onclick = () => side(false); $('#sd').onclick = e => { if (e.target.closest('a')) side(false); };
  $('#lo').onclick = () => signOut();
}
const routes = [[/^#\/?$/, dash], [/^#\/quotations$/, quotes], [/^#\/quotations\/(\d+)$/, quote], [/^#\/invoices$/, invoices], [/^#\/products$/, products], [/^#\/products\/([\w-]+)$/, product], [/^#\/quoteproducts$/, quoteProducts], [/^#\/inventory$/, inventory], [/^#\/customers$/, customers], [/^#\/emails$/, emails], [/^#\/settings$/, settings]];
async function route() {
  if (!S.token || !$('#mn')) return; const full = location.hash || '#/', h = full.split('?')[0], mn = $('#mn'); S.open = new URLSearchParams(full.split('?')[1] || '').get('open');
  for (const [re, fn] of routes) {
    const m = re.exec(h); if (!m) continue;
    $$('#sd a[data-n]').forEach(a => a.classList.toggle('on', a.dataset.n === '#/' ? h === '#/' || h === '#' : h.startsWith(a.dataset.n)));
    mn.oninput = mn.onclick = mn.onchange = null; mn.innerHTML = '<div class="spin">Loading…</div>'; scrollTo(0, 0);
    try { await fn(...m.slice(1)); } catch (e) { mn.innerHTML = `<div class="card empty">${esc(e.message)}</div>`; } return;
  }
  location.hash = '#/';
}
addEventListener('hashchange', route);
document.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (g && !e.target.closest('a,button')) location.hash = g.dataset.go; });
async function enter() { const s = await api('/admin/settings'); S.cur = s.settings.currency; S.set = s; shell(); if (!location.hash) location.hash = '#/'; route(); }
const EMO = { Dashboard: '📊', Quotations: '📝', Invoices: '🧾', Products: '📦', 'Quote products': '🧩', Inventory: '🏷️', Customers: '👥', 'Email log': '✉️', Settings: '⚙️' };
const head = (t, extra = '') => `<div class="ph"><h1>${EMO[t] ? EMO[t] + ' ' : ''}${t}</h1><span class="sp"></span>${extra}</div>`;

/* ---------------- dashboard ---------------- */
async function dash() {
  const d = await api('/admin/dashboard'); S.cur = d.currency; const mx = Math.max(...d.months.map(m => m.t), 1);
  $('#mn').innerHTML = `<div class="welcome"><h1><span class="wave">👋</span> Hi, WELCOME TO NEXGEN ADMIN MANAGEMENT SYSTEM.</h1><p class="mu sm">Signed in as ${esc(S.email)} · ${new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p></div>
<div class="gs card"><div class="gsb"><span>🔎</span><input id="gq" type="search" placeholder="Click here to search across…" autocomplete="off" enterkeyhint="search"></div><div id="gr"></div></div>
<div class="grid" style="margin-bottom:16px"><div class="card stat" data-go="#/quotations"><span>New quotations</span><b>${d.newQ}</b></div><div class="card stat"><span>Open requests</span><b>${d.openQ}</b></div><div class="card stat"><span>Revenue this month</span><b>${f0(d.revMonth)}</b><span>${d.invMonth} invoice${d.invMonth === 1 ? '' : 's'}</span></div><div class="card stat"><span>Total revenue</span><b>${f0(d.revTotal)}</b></div><div class="card stat" data-go="#/products"><span>Products</span><b>${d.products}</b></div></div>
<div class="grid2" style="gap:16px"><div class="card"><h2>Revenue, last 6 months</h2><div class="bars">${d.months.map(m => `<div title="${f0(m.t)}"><span>${m.t ? Math.round(m.t / 1000) + 'k' : ''}</span><i style="height:${Math.max(2, m.t / mx * 100)}%"></i>${new Date(m.m + '-01').toLocaleDateString('en-GB', { month: 'short' })}</div>`).join('')}</div></div>
<div class="card"><h2 style="margin-bottom:6px">Most requested equipment</h2>${d.top.map(t => `<div class="li" style="cursor:default"><div class="main">${esc(t[0])}</div><b>${t[1]}×</b></div>`).join('') || '<div class="empty">No requests yet</div>'}</div></div>
<div class="card"><div class="row" style="margin-bottom:6px"><h2>Recent quotation requests</h2><span class="sp"></span><a href="#/quotations">View all</a></div>${d.recent.map(qItem).join('') || '<div class="empty">No quotation requests yet. They appear here when customers submit the checkout form.</div>'}</div>`;
  gsearch();
}
function gsearch() {
  const inp = $('#gq'), box = $('#gr'); let t, n = 0;
  const sec = (ic, title, rows) => rows ? `<div class="gh">${ic} ${title}</div>${rows}` : '';
  const row = (go, a, b, end) => `<div class="li" data-go="${go}"><div class="main"><b>${a}</b><span class="mu sm">${b}</span></div>${end ? `<div class="end">${end}</div>` : ''}</div>`;
  const draw = r => {
    const pages = NAV.filter(x => x[1].toLowerCase().includes(inp.value.trim().toLowerCase()));
    const html = [
      sec('📄', 'Pages', pages.map(x => row(x[0], `${x[2]} ${x[1]}`, 'Open this section')).join('')),
      sec('📝', 'Quotations', r.quotes.map(x => row('#/quotations/' + x.id, esc(x.name) + (x.org ? ' · ' + esc(x.org) : ''), `${esc(x.no)} · ${dt(x.created)}`, `<span class="chip ${x.status}">${ST[x.status]}</span>`)).join('')),
      sec('🧾', 'Invoices', r.invoices.map(x => row('#/invoices?open=' + x.id, `${esc(x.no)} · ${esc(x.name)}`, `${dt(x.pay_date)}${x.org ? ' · ' + esc(x.org) : ''}`, `<b>${f0(x.total)}</b>`)).join('')),
      sec('📦', 'Products', r.products.map(x => row('#/products/' + x.id, esc(x.name), esc(x.category), x.price ? `<b>${f0(x.price)}</b>` : '<span class="mu sm">No price</span>')).join('')),
      sec('👥', 'Customers', r.customers.map(x => `<div class="li" style="cursor:default"><div class="main"><b>${esc(x.name)}${x.org ? ' · ' + esc(x.org) : ''}</b><span class="mu sm">${esc(x.email)} · ${esc(x.phone)}</span>${acts(x)}</div><div class="end sm mu">${x.n} request${x.n === 1 ? '' : 's'}</div></div>`).join('')),
      sec('✉️', 'Emails', r.emails.map(x => row('#/emails?open=' + x.id, esc(x.subject), `To ${esc(x.to_addr)} · ${dt(x.created)}`)).join(''))
    ].join('');
    box.innerHTML = html || '<div class="empty">😕 Nothing found. Try another word, a name, a phone number or an invoice number.</div>';
  };
  inp.oninput = () => { clearTimeout(t); const v = inp.value.trim(); if (v.length < 2) { box.innerHTML = ''; return; } const my = ++n; box.innerHTML = '<div class="empty">Searching…</div>'; t = setTimeout(async () => { try { const r = await api('/admin/search?q=' + encodeURIComponent(v)); if (my === n) draw(r); } catch (e) { if (my === n) box.innerHTML = `<div class="empty">${esc(e.message)}</div>`; } }, 250); };
  inp.onkeydown = e => { if (e.key === 'Escape') { inp.value = ''; box.innerHTML = ''; } };
}
const qItem = (r, del) => `<div class="li" data-go="#/quotations/${r.id}"><div class="main"><b>${esc(r.name)}${r.org ? ' · ' + esc(r.org) : ''}</b><span class="mu sm">${esc(r.no)} · ${dt(r.created)} · ${r.items.length} item${r.items.length === 1 ? '' : 's'}${SRC[r.source] ? ' · ' + SRC[r.source] : ''}</span></div><div class="end"><span class="chip ${r.status}">${ST[r.status]}</span>${r.est ? `<div class="sm mu">${f0(r.est)}</div>` : ''}${del ? `<div style="margin-top:6px">${DB_('', 'data-qd', r.id)}</div>` : ''}</div></div>`;

/* ---------------- quotations ---------------- */
async function quotes() {
  const d = await api('/admin/quotations'); let st = '', q = '';
  $('#mn').innerHTML = head('Quotations', '<button class="btn s" id="qnew">➕ New quotation</button><button class="btn s o" id="qup">📎 Upload client list</button><button class="btn s d" id="qall">🗑 Delete all</button>') + `<div class="tabs" id="tb">${[['', 'All'], ...Object.entries(ST)].map(([k, v]) => `<button data-s="${k}" class="${k ? '' : 'on'}">${v}</button>`).join('')}</div><input id="qs" placeholder="Search name, company, phone, equipment…" style="margin-bottom:14px"><div class="card" id="ql"></div>`;
  const draw = () => { const l = d.quotations.filter(r => (!st || r.status === st) && (!q || (r.no + r.name + r.org + r.email + r.phone + r.items.map(i => i.name).join(' ')).toLowerCase().includes(q))); $('#ql').innerHTML = l.map(r => qItem(r, 1)).join('') || '<div class="empty">Nothing here yet.</div>'; };
  $('#mn').onclick = async e => {
    const x = e.target.closest('[data-qd]'), all = e.target.closest('#qall');
    if (e.target.closest('#qnew')) return newQ();
    if (e.target.closest('#qup')) return importList({ mode: 'new' }).catch(er => toast(er.message, 1));
    try {
      if (x && await askDelete('Delete this quotation request permanently? Any invoice for it is kept (delete it under Invoices).')) { await api('/admin/quotations/' + x.dataset.qd, { method: 'DELETE' }); d.quotations = d.quotations.filter(r => r.id != x.dataset.qd); draw(); toast('Deleted'); }
      else if (all && await wipe('ALL ' + d.quotations.length + ' quotation requests (invoices are kept)')) { await api('/admin/quotations', { method: 'DELETE' }); d.quotations = []; draw(); toast('All quotations deleted'); }
    } catch (er) { toast(er.message, 1); }
    const b = e.target.closest('#tb button'); if (b) { st = b.dataset.s; $$('#tb button').forEach(x => x.classList.toggle('on', x === b)); draw(); } };
  $('#mn').oninput = e => { if (e.target.id === 'qs') { q = e.target.value.toLowerCase(); draw(); } }; draw();
}
let Q, INV;
async function quote(id) {
  const d = await api('/admin/quotations/' + id); S.cur = d.currency; Q = d.quotation; INV = d.invoice; FM = d.file; const lock = !!INV;
  if (!S.prods) S.prods = (await api('/admin/products')).products;
  const v = k => esc(Q[k] || ''), dis = lock ? 'disabled' : '', sp = n => `<span class="stp">${n}</span>`;
  $('#mn').innerHTML = `<div class="ph"><a href="#/quotations">← Back</a><h1>${esc(Q.no)}</h1><span class="chip ${Q.status}">${ST[Q.status]}</span>${SRC[Q.source] ? `<span class="chip">${SRC[Q.source]}</span>` : ''}<span class="sp"></span><span class="mu sm">${dt(Q.created)}</span></div>
${INV ? `<div class="msg ok">Paid and invoiced: <b>${esc(INV.no)}</b> · ${fmt(INV.total)} · ${INV.sent_at ? 'emailed ' + dt(INV.sent_at) : 'not emailed yet'} · <a href="#/invoices">Open invoices</a></div>` : ''}
<div class="card"><div class="row" style="margin-bottom:12px"><h2>${sp(1)}Customer</h2><span class="sp"></span><a class="btn s o" target="_blank" rel="noopener" href="https://wa.me/${waNum(Q.phone)}">WhatsApp</a><a class="btn s o" href="tel:${esc(Q.phone)}">Call</a><a class="btn s o" href="mailto:${esc(Q.email)}">Email</a></div>
<div class="grid2"><label class="f">Name<input id="c_name" value="${v('name')}"></label><label class="f">Phone / WhatsApp<input id="c_phone" value="${v('phone')}"></label><label class="f">Email (quotation and invoice go here)<input id="c_email" type="email" value="${v('email')}"></label><label class="f">Organisation<input id="c_org" value="${v('org')}"></label><label class="f">Location<input id="c_location" value="${v('location')}"></label></div>
${Q.type || Q.delivery ? `<p class="sm mu" style="margin:0">${esc(Q.type || '')} · ${esc(Q.delivery || '')} · Installation: ${esc(Q.install || '-')}</p>` : ''}${Q.notes ? `<p style="background:var(--bg);border-radius:10px;padding:10px 12px;margin:10px 0 0"><b class="sm mu">Customer notes</b><br>${esc(Q.notes)}</p>` : ''}</div>
<div class="card"><div class="row" style="margin-bottom:10px"><h2>${sp(2)}Items <span class="chip" id="icn">0</span></h2><span class="sp"></span>${lock ? '' : '<button class="btn s o" id="qimp">📋 Paste / upload list</button>'}</div>
${lock ? '<p class="sm mu">These items were invoiced.</p>' : '<div id="pkh"></div><button class="btn g" id="cprod" style="width:100%;margin-bottom:12px">➕ Add custom product</button>'}
<div class="row" style="margin:4px 0"><span class="sm mu" style="flex:1">${lock ? '' : 'Tick = included. The quotation and invoice only contain ticked items.'}</span>${lock ? '' : '<button class="btn s o" id="tall">Tick all</button><button class="btn s o" id="tnone">Untick all</button>'}</div>
<div id="items"></div></div>
<div class="card"><h2 style="margin-bottom:12px">${sp(3)}Price &amp; notes</h2><div class="grid2"><label class="f">Discount (${S.cur})<input id="disc" type="number" min="0" step="any" value="${Q.discount || ''}" placeholder="0" ${dis}></label><label class="f">VAT %<input id="vat" type="number" min="0" max="100" step="any" value="${Q.vat_rate}" ${dis}></label>${lock ? '' : `<label class="f">Status<select id="c_status"><option value="new">New</option><option value="in_progress">In progress</option><option value="cancelled">Cancelled</option></select></label>`}</div><div class="tt" id="tt"></div><label class="f" style="margin-top:12px">Internal note (not shown to the customer)<textarea id="c_note" rows="2">${v('admin_note')}</textarea></label></div>
<div class="card"><h2 style="margin-bottom:10px">${sp(4)}Send to the client</h2><div class="row"><button class="btn s o" id="qv">📄 View / Print</button><button class="btn s g" id="qe">✉️ Email</button><button class="btn s o" id="qpdf">⬇️ PDF</button><button class="btn s wa" id="qw">🟢 WhatsApp</button><button class="btn s o" id="qdup">📑 Duplicate</button></div>${FM ? `<p class="sm" style="margin:12px 0 0">📎 Client file: <b>${esc(FM.name)}</b> <button class="btn s o" id="qfd">Download</button> ${lock ? '' : '<button class="btn s" id="qfr">🔍 Read items from file</button>'}</p>` : ''}
${lock ? '' : '<hr style="border:0;border-top:1px solid var(--ln);margin:16px 0"><p class="sm mu" style="margin:0 0 8px">When the client has paid, turn this quotation into an invoice. It is emailed to them.</p><button class="btn g" id="pay2">🧾 Make invoice (client has paid)</button>'}
<p class="sm mu" style="margin:14px 0 0"><button class="btn s d" id="del">Delete quotation</button></p></div>
<div class="qbar"><div><small>Total</small><b id="qtot">-</b></div><span id="sstat" class="sm mu"></span><span class="sp"></span>${lock ? '' : '<button class="btn o" id="sv">💾 Save</button><button class="btn g" id="pay">🧾 Make invoice</button>'}</div>`;
  if (!lock) $('#c_status').value = Q.status;
  let st;
  touch = () => { if (lock) return; $('#sstat').textContent = 'Saving…'; clearTimeout(st); st = setTimeout(async () => { try { await saveQ(true); const s = $('#sstat'); if (s) s.textContent = 'Saved ✓'; } catch (x) { const s = $('#sstat'); if (s) s.textContent = '⚠ ' + x.message; } }, 900); };
  drawItems();
  const add = async (p, txt) => {
    if (p && p.variants && p.variants.length) { const k = await dlg(`<h2>${esc(p.name)}</h2><p class="mu sm">Choose ${esc(p.optlabel || 'Size')}</p>${p.variants.map((o, i) => `<button class="btn o" data-i="${i}" style="width:100%;margin-top:8px">${esc(o.n)}${o.p ? ' · ' + fmt(o.p) : ''}</button>`).join('')}`, (o, done) => o.querySelectorAll('[data-i]').forEach(b => b.onclick = () => done(+b.dataset.i))); if (k == null) return; const o = p.variants[k]; Q.items.push({ pid: p.id, name: `${p.name} (${o.n})`, qty: 1, price: o.p || 0, bought: true }); drawItems(); touch(); return; }
    let n; if (p) { n = Q.items.findIndex(i => i.pid === p.id); if (n >= 0) Q.items[n].qty++; else { Q.items.push({ pid: p.id, name: p.name, qty: 1, price: p.price || 0, bought: true }); n = Q.items.length - 1; } } else { Q.items.push({ pid: '', name: txt, qty: 1, price: 0, bought: true }); n = Q.items.length - 1; }
    drawItems(); const el = $(`.it[data-n="${n}"]`); if (el) { el.classList.add('flash'); if (!p) $('[data-f=price]', el).focus(); } toast((p ? 'Added: ' + p.name : 'Custom item added') + ' (' + Q.items.length + ' items)'); touch();
  };
  if (!lock) picker($('#pkh'), add);
  const mn = $('#mn');
  mn.oninput = e => {
    if (e.target.closest('.pk')) return;
    const it = e.target.closest('.it');
    if (it) { const i = Q.items[+it.dataset.n], f = e.target.dataset.f; if (f === 'bought') i.bought = e.target.checked; else if (f === 'name') i.name = e.target.value; else if (f === 'qty') i.qty = Math.max(1, parseInt(e.target.value) || 1); else if (f === 'price') i.price = Math.max(0, +e.target.value || 0); it.classList.toggle('off', !i.bought); it.classList.toggle('np', !(i.price > 0)); $('.lt', it).textContent = fmt(i.qty * i.price); }
    totalsUI(); touch();
  };
  mn.onchange = e => { if (e.target.id === 'c_status') touch(); };
  mn.onclick = async e => {
    const t = e.target, b = t.closest('button'); if (!b) return;
    const it = b.closest('.it');
    if (b.dataset.del !== undefined) { Q.items.splice(+it.dataset.n, 1); drawItems(); touch(); }
    else if (b.dataset.qm !== undefined || b.dataset.qp !== undefined) { const i = Q.items[+it.dataset.n]; i.qty = Math.max(1, i.qty + (b.dataset.qp !== undefined ? 1 : -1)); drawItems(); touch(); }
    else if (b.id === 'tall' || b.id === 'tnone') { Q.items.forEach(i => i.bought = b.id === 'tall'); drawItems(); touch(); }
    else if (b.id === 'cprod') customProduct();
    else if (b.dataset.edit !== undefined) customProduct(+it.dataset.n);
    else if (b.id === 'qimp') importList({ mode: 'append' }).catch(x => toast(x.message, 1));
    else if (b.id === 'sv') saveQ().catch(x => toast(x.message, 1));
    else if (b.id === 'pay' || b.id === 'pay2') payModal();
    else if (b.id === 'qpdf') saveQ(true).then(() => dlPdf(`/admin/quotations/${Q.id}/pdf`, Q.no)).catch(x => toast(x.message, 1)); else if (b.id === 'qv') qDoc(); else if (b.id === 'qe') qMail(); else if (b.id === 'qw') qWa(); else if (b.id === 'qdup') qDup(); else if (b.id === 'qfd') qFile(false); else if (b.id === 'qfr') qFile(true);
    else if (b.id === 'del' && await askDelete('Delete this quotation request permanently?' + (INV ? ' Its invoice is kept (delete it under Invoices).' : ''))) api('/admin/quotations/' + Q.id, { method: 'DELETE' }).then(() => { toast('Deleted'); location.hash = '#/quotations'; }).catch(x => toast(x.message, 1));
  };
}
function drawItems() {
  const lock = !!INV, dis = lock ? 'disabled' : '', PM = new Map((S.prods || []).map(p => [p.id, p]));
  $('#items').innerHTML = Q.items.map((i, n) => { const p = PM.get(i.pid), im = p && p.images[0]; return `<div class="it ${i.bought ? '' : 'off'} ${i.price > 0 ? '' : 'np'}" data-n="${n}"><input type="checkbox" data-f="bought" ${i.bought ? 'checked' : ''} ${dis} aria-label="Include"><div class="ith" style="${im ? `background-image:url('${esc(src(im))}')` : ''}">${im ? '' : (i.pid ? '📦' : '✏️')}</div><div class="itn"><input data-f="name" value="${esc(i.name)}" ${dis}><div class="sm mu">${i.pid ? esc(p ? p.category : 'Product') : 'Custom item'}</div>${!lock && p ? `<button type="button" class="btn s o" data-edit>✏️ Photos &amp; details</button>${p.published ? '' : ' <span class="chip">Hidden from website</span>'}` : ''}</div><b class="lt">${fmt(i.qty * i.price)}</b><div class="nums"><div class="qs">${lock ? '' : '<button type="button" data-qm aria-label="Less">−</button>'}<input type="number" min="1" data-f="qty" value="${i.qty}" ${dis} aria-label="Quantity">${lock ? '' : '<button type="button" data-qp aria-label="More">＋</button>'}</div><label>Unit price (${S.cur})<input type="number" min="0" step="any" data-f="price" value="${i.price || ''}" placeholder="⚠ add price" ${dis}></label>${lock ? '' : '<button class="x" data-del aria-label="Remove item">×</button>'}</div></div>`; }).join('') || '<div class="empty">No items yet. Search above to add products.</div>';
  const c = $('#icn'); if (c) c.textContent = Q.items.length;
  totalsUI();
}
/* Full product form inside a quotation. Saved as a product; the toggle controls website visibility. */
function customProduct(n) {
  const item = n === undefined ? null : Q.items[n];
  const p = item ? S.prods.find(x => x.id === item.pid) : { name: '', category: '', summary: '', description: '', specs: [], uses: [], price: '', stock: 'in_stock', images: [], published: 0 };
  const imgs = [...p.images], cats = [...new Set(S.prods.map(x => x.category))].sort();
  const o = document.createElement('div'); o.className = 'ov';
  o.innerHTML = `<div class="md wide" style="max-height:90vh;overflow:auto"><h2>${item ? 'Edit product' : 'Add custom product'}</h2>
<h3 style="margin:12px 0 4px">Photos</h3><div class="ph2" data-ph></div><label class="drop"><input type="file" accept="image/*" multiple class="hide">📷 Tap to add photos</label>
<h3 style="margin:14px 0 8px">Details</h3><label class="f">Product name *<input data-k="name" maxlength="160" value="${esc(p.name)}"></label>
<div class="grid2"><label class="f">Category<input data-k="category" list="cpl" value="${esc(p.category)}"><datalist id="cpl">${cats.map(c => `<option value="${esc(c)}">`).join('')}</datalist></label><label class="f">Unit price (${S.cur})<input data-k="price" type="number" min="0" step="any" value="${(item ? item.price : p.price) || ''}"></label>${item ? '' : '<label class="f">Quantity<input data-k="qty" type="number" min="1" value="1"></label>'}<label class="f">Stock<select data-k="stock"><option value="in_stock">In stock</option><option value="on_order">On order</option><option value="out_of_stock">Out of stock</option></select></label></div>
<label class="f">Short summary<textarea data-k="summary" rows="2" maxlength="300">${esc(p.summary)}</textarea></label><label class="f">Full description<textarea data-k="description" rows="4">${esc(p.description)}</textarea></label><label class="f">Features &amp; specifications (one per line)<textarea data-k="specs" rows="4">${esc(p.specs.join('\n'))}</textarea></label><label class="f">Ideal for (one per line)<textarea data-k="uses" rows="2">${esc(p.uses.join('\n'))}</textarea></label>
<label style="display:flex;gap:10px;align-items:center;justify-content:space-between;padding:12px;border:1.5px solid var(--ln);border-radius:12px;margin-bottom:12px"><span><b>Show on website</b><br><span class="sm mu">On: customers see it in the shop. Off: only you see it.</span></span><input type="checkbox" role="switch" data-k="pub" style="width:24px;height:24px" ${p.published ? 'checked' : ''}></label>
<div class="row"><button class="btn g" data-save>${item ? 'Save product' : 'Add to quotation'}</button><button class="btn o" data-x>Cancel</button></div></div>`;
  document.body.appendChild(o);
  const f = k => o.querySelector(`[data-k="${k}"]`);
  f('stock').value = p.stock || 'in_stock';
  const opts = optsEditor(f('summary').closest('label'), p);
  const show = () => { o.querySelector('[data-ph]').innerHTML = imgs.map((u, i) => `<div class="${i ? '' : 'main'}"><img src="${esc(u.startsWith('data:') ? u : src(u))}" alt="">${i ? '' : '<em>Main</em>'}<span>${i ? `<button type="button" data-main="${i}" aria-label="Make main">★</button>` : ''}<button type="button" data-rm="${i}" aria-label="Remove">✕</button></span></div>`).join(''); };
  show();
  o.querySelector('input[type=file]').onchange = async e => { const fs = [...e.target.files]; e.target.value = ''; for (const file of fs) { if (imgs.length >= 12) { toast('Maximum 12 photos', 1); break; } try { imgs.push(await shrink(file)); show(); } catch (x) { toast(x.message, 1); } } };
  o.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.x !== undefined) o.remove();
    else if (b.dataset.rm) { imgs.splice(+b.dataset.rm, 1); show(); }
    else if (b.dataset.main) { imgs.unshift(...imgs.splice(+b.dataset.main, 1)); show(); }
    else if (b.dataset.save !== undefined) {
      const name = f('name').value.trim(); if (!name) { toast('Product name is required', 1); return f('name').focus(); }
      b.disabled = true;
      try {
        for (let i = 0; i < imgs.length; i++) if (imgs[i].startsWith('data:')) imgs[i] = (await api('/admin/upload', { body: { data: imgs[i] } })).url;
        const lines = k => f(k).value.split('\n').map(s => s.trim()).filter(Boolean), price = f('price').value;
        const body = { name, category: f('category').value, price: item && !price ? p.price : price, stock: f('stock').value, summary: f('summary').value, description: f('description').value, specs: lines('specs'), uses: lines('uses'), images: imgs, published: f('pub').checked, custom: true, ...opts() };
        const r = await api('/admin/products' + (item ? '/' + p.id : ''), { method: item ? 'PUT' : 'POST', body });
        S.prods = (await api('/admin/products')).products;
        if (item) { if (!body.variants.length) { item.name = name.slice(0, 200); item.price = +price || 0; } }
        else { const x = body.variants[0]; Q.items.push({ pid: r.id, name: x ? `${name} (${x.n})` : name, qty: Math.max(1, parseInt(f('qty').value) || 1), price: +(x ? x.p : price) || 0, bought: true }); }
        o.remove(); drawItems(); await saveQ(true); toast(body.published ? 'Saved and visible on website' : 'Saved, hidden from website');
      } catch (x) { toast(x.message, 1); b.disabled = false; }
    }
  };
}
function calc() {
  const b = Q.items.some(i => i.bought) ? Q.items.filter(i => i.bought) : Q.items, sub = b.reduce((a, i) => a + i.qty * i.price, 0), disc = Math.min(Math.max(+$('#disc').value || 0, 0), sub), rate = Math.max(0, +$('#vat').value || 0), vat = Math.round((sub - disc) * rate) / 100;
  return { n: b.length, sub, disc, rate, vat, total: sub - disc + vat };
}
function totalsUI() { const t = calc(); $('#tt').innerHTML = `<p><span class="mu">Ticked items</span><b>${t.n}</b></p><p><span class="mu">Subtotal</span><span>${fmt(t.sub)}</span></p>${t.disc ? `<p><span class="mu">Discount</span><span>- ${fmt(t.disc)}</span></p>` : ''}${t.rate ? `<p><span class="mu">VAT (${t.rate}%)</span><span>${fmt(t.vat)}</span></p>` : ''}<p class="big"><span>Total</span><span>${fmt(t.total)}</span></p>`; const qt = $('#qtot'); if (qt) qt.textContent = fmt(t.total); }
async function saveQ(quiet) {
  const g = id => $('#' + id).value;
  await api('/admin/quotations/' + Q.id, { method: 'PUT', body: { name: g('c_name'), phone: g('c_phone'), email: g('c_email'), org: g('c_org'), location: g('c_location'), admin_note: g('c_note'), status: INV ? undefined : g('c_status'), items: INV ? undefined : Q.items, discount: +g('disc') || 0, vat_rate: +g('vat') || 0 } });
  if (!quiet) toast('Saved');
}
async function payModal() {
  if (!Q.items.some(i => i.bought)) { Q.items.forEach(i => i.bought = true); drawItems(); }
  try { await saveQ(true); } catch (x) { return toast(x.message, 1); }
  const t = calc(), email = $('#c_email').value;
  if (!t.n) return toast('Tick at least one purchased item first.', 1);
  if (Q.items.some(i => i.bought && !(i.price > 0))) return toast('Enter a price for every ticked item.', 1);
  const m = modal(`<h2>Make invoice</h2><p class="mu" style="margin:6px 0 14px">${t.n} item${t.n === 1 ? '' : 's'} · total <b>${fmt(t.total)}</b><br>Invoice goes to <b>${esc(email) || 'no email!'}</b></p><label class="f">Payment method<select id="pm"><option>M-Pesa</option><option>Bank transfer</option><option>Cash</option><option>Cheque</option><option>Card</option><option>Other</option></select></label><label class="f">Reference (M-Pesa code, cheque no…)<input id="pr" maxlength="80"></label><label class="f">Payment date<input type="date" id="pd" value="${new Date().toISOString().slice(0, 10)}"></label><label class="f" style="display:flex;gap:8px;align-items:center;font-size:13px"><input type="checkbox" id="ps" checked> Email the invoice to the customer now</label><div class="row"><button class="btn g" id="pgo">Confirm payment</button><button class="btn o" data-close>Cancel</button></div>`);
  m.$('#pgo').onclick = async e => {
    e.target.disabled = true;
    try {
      const r = await api(`/admin/quotations/${Q.id}/pay`, { body: { method: m.$('#pm').value, ref: m.$('#pr').value, date: m.$('#pd').value, send: m.$('#ps').checked } });
      m.close(); const ml = r.mail; burst();
      if (ml.skipped) toast(`Invoice ${r.invoice.no} created (not emailed)`); else if (ml.ok && ml.dev) toast(`Invoice ${r.invoice.no} created. Test mode: email logged, not sent.`); else if (ml.ok) toast(`Invoice ${r.invoice.no} emailed to ${email}`); else toast(`Invoice ${r.invoice.no} created but email failed: ${ml.error}`, 1);
      route();
    } catch (x) { toast(x.message, 1); e.target.disabled = false; }
  };
}

/* ---------------- invoices ---------------- */
async function invoices() {
  const d = await api('/admin/invoices'); S.cur = d.currency;
  $('#mn').innerHTML = head('Invoices', '<button class="btn s d" id="iall">🗑 Delete all</button>') + `<div class="card">${d.invoices.map(i => `<div class="li" data-inv="${i.id}"><div class="main"><b>${esc(i.no)} · ${esc(i.name)}</b><span class="mu sm">${dt(i.pay_date)} · ${esc(i.method)}${i.org ? ' · ' + esc(i.org) : ''}</span></div><div class="end"><b>${f0(i.total)}</b><span class="chip ${i.sent_at ? 'sent' : 'failed'}">${i.sent_at ? 'Emailed' : 'Not emailed'}</span><div style="margin-top:6px">${DB_('', 'data-idel', i.id)}</div></div></div>`).join('') || '<div class="empty">No invoices yet. They are created when you mark a quotation as paid.</div>'}</div>`;
  $('#mn').onclick = async e => {
    const xd = e.target.closest('[data-idel]'), xa = e.target.closest('#iall');
    if (xd || xa) { try {
      if (xd && await askDelete('Delete this invoice permanently? The quotation goes back to In progress.')) { await api('/admin/invoices/' + xd.dataset.idel, { method: 'DELETE' }); toast('Invoice deleted'); invoices(); }
      else if (xa && await wipe('ALL ' + d.invoices.length + ' invoices and sales records')) { await api('/admin/invoices', { method: 'DELETE' }); toast('All invoices deleted'); invoices(); }
    } catch (er) { toast(er.message, 1); } return; }
    const r = e.target.closest('[data-inv]'); if (!r) return; const row = d.invoices.find(x => x.id == r.dataset.inv), h = await api(`/admin/invoices/${row.id}/html`).catch(x => toast(x.message, 1)); if (!h) return;
    const m = modal(`<div class="row" style="margin-bottom:10px"><h2>${esc(row.no)}</h2><span class="sp"></span><button class="btn s o" id="ip">⬇️ PDF</button><button class="btn s g" id="ir">✉️ Email</button><button class="btn s d" id="id">🗑 Delete</button><button class="btn s wa" id="iw">🟢 WhatsApp</button><button class="btn s o" data-close>Close</button></div><iframe id="if" title="Invoice"></iframe>`, true);
    m.$('#if').srcdoc = h.html; m.$('#ip').onclick = () => dlPdf(`/admin/invoices/${row.id}/pdf`, row.no);
    m.$('#iw').onclick = () => waPdf({ kind: 'invoice', no: row.no, name: row.name, phone: row.phone, total: row.total, link: h.link, path: `/admin/invoices/${row.id}/pdf` });
    m.$('#id').onclick = async () => { if (!await askDelete('Delete invoice ' + row.no + ' permanently? The quotation goes back to In progress.')) return; try { await api('/admin/invoices/' + row.id, { method: 'DELETE' }); m.close(); toast('Invoice deleted'); invoices(); } catch (er) { toast(er.message, 1); } };
    m.$('#ir').onclick = async () => { const to = await askText('✉️ Email invoice', 'Send to this email address', row.email || ''); if (!to) return; try { const x = await api(`/admin/invoices/${row.id}/resend`, { body: { email: to } }); x.mail.ok ? toast(x.mail.dev ? 'Test mode: logged, not sent' : 'Invoice emailed to ' + to) : toast('Email failed: ' + x.mail.error, 1); } catch (er) { toast(er.message, 1); } };
  };
  if (S.open) { const el = $(`[data-inv="${S.open}"]`); S.open = null; if (el) el.click(); }
}

/* ---------------- products ---------------- */
async function products() {
  const d = await api('/admin/products'); S.prods = d.products; const main = d.products.filter(p => !p.custom || p.published), live = d.products.filter(p => p.published).length; S.cats = d.categories; let q = '', c = '', f = '', so = 'name';
  const ph = p => p.images.length > 0, pr = p => p.price > 0;
  const FL = [['', 'All products', () => true], ['nophoto', '📷 No photo', p => !ph(p)], ['noprice', '💰 No price', p => !pr(p)], ['photo_noprice', '🖼️ Has photo, no price', p => ph(p) && !pr(p)], ['price_nophoto', '🏷️ Has price, no photo', p => pr(p) && !ph(p)], ['none', '⚠️ No photo and no price', p => !ph(p) && !pr(p)], ['complete', '✅ Has photo and price', p => ph(p) && pr(p)], ['nodesc', '📝 No description', p => !(p.description || p.summary || '').trim()], ['hidden', '🙈 Hidden from website', p => !p.published], ['live', '🌐 Live on website', p => !!p.published], ['out', '❌ Out of stock', p => p.stock === 'out_of_stock'], ['order', '🚚 On order', p => p.stock === 'on_order']];
  [...new Set(S.prods.map(p => p.sub).filter(Boolean))].sort().forEach(x => FL.push(['s:' + x, '🗂️ ' + x, p => p.sub === x]));
  const SO = [['name', 'Sort: A to Z'], ['name_d', 'Sort: Z to A'], ['price_a', 'Sort: price low to high'], ['price_d', 'Sort: price high to low'], ['new', 'Sort: newest first'], ['photos', 'Sort: most photos first']];
  const cmp = { name: (a, b) => a.name.localeCompare(b.name), name_d: (a, b) => b.name.localeCompare(a.name), price_a: (a, b) => (a.price > 0 ? a.price : 1e12) - (b.price > 0 ? b.price : 1e12), price_d: (a, b) => (b.price || 0) - (a.price || 0), new: (a, b) => String(b.created || '').localeCompare(String(a.created || '')), photos: (a, b) => b.images.length - a.images.length };
  $('#mn').innerHTML = head('Products', '<button class="btn s d" id="pall">🗑 Delete all</button><a class="btn" href="#/products/new">➕ Add product</a>') + `<div class="row" style="margin-bottom:10px"><input id="ps" placeholder="🔍 Search products…" style="flex:2;min-width:160px"><select id="pc" style="flex:1;min-width:140px"><option value="">All categories</option>${S.cats.map(x => `<option>${esc(x)}</option>`).join('')}</select></div><div class="row" style="margin-bottom:14px"><select id="pf" style="flex:1;min-width:170px">${FL.map(([k, l, fn]) => `<option value="${k}">${l} (${S.prods.filter(fn).length})</option>`).join('')}</select><select id="po" style="flex:1;min-width:160px">${SO.map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></div><p class="sm mu" id="pn"></p><div class="pg" id="pg"></div>`;
  const draw = () => { const fn = FL.find(x => x[0] === f)[2], l = main.filter(p => (!c || p.category === c) && (!q || (p.name + p.category + (p.sub || '')).toLowerCase().includes(q)) && fn(p)).sort(cmp[so]); $('#pn').textContent = live + ' live on website'; $('#pg').innerHTML = l.map(p => `<div class="pc" data-go="#/products/${p.id}" style="cursor:pointer"><div class="im" style="${p.images[0] ? `background-image:url('${esc(src(p.images[0]))}')` : ''}">${p.images[0] ? '' : '📷 No photo yet'}</div><div class="bd"><b>${esc(p.name)}</b><span class="mu sm">${esc(p.category)}${p.sub ? ' › ' + esc(p.sub) : ''}${p.variants.length ? ` · ${p.variants.length} options` : ''}</span><span><b style="color:var(--green)">${p.price ? f0(p.price).replace(S.cur, 'KSh') : '<span class="mu">No price</span>'}</b></span><span><span class="chip ${p.published ? 'live' : 'hidden'}">${p.published ? 'Live' : 'Hidden'}</span> <span class="chip">${p.images.length} photo${p.images.length === 1 ? '' : 's'}</span>${p.stock === 'out_of_stock' ? ' <span class="chip failed">Out of stock</span>' : ''}</span><span style="margin-top:6px">${DB_('', 'data-pd', p.id, '🗑 Delete')}</span></div></div>`).join('') || '<div class="empty">No products match.</div>'; };
  $('#mn').onclick = async e => {
    const x = e.target.closest('[data-pd]'), all = e.target.closest('#pall');
    try {
      if (x && await askDelete('Delete this product and its photos?')) { await api('/admin/products/' + x.dataset.pd, { method: 'DELETE' }); S.prods = S.prods.filter(p => p.id !== x.dataset.pd); toast('Product deleted'); draw(); }
      else if (all && await wipe('ALL ' + S.prods.length + ' products, their photos and stock counts')) { await api('/admin/products', { method: 'DELETE' }); S.prods = []; toast('All products deleted'); draw(); }
    } catch (er) { toast(er.message, 1); }
  };
  $('#mn').oninput = e => { if (e.target.id === 'ps') { q = e.target.value.toLowerCase(); draw(); } };
  $('#mn').onchange = e => { const t = e.target; if (t.id === 'pc') c = t.value; else if (t.id === 'pf') f = t.value; else if (t.id === 'po') so = t.value; else return; draw(); }; draw();
}

/* ---------------- inventory ---------------- */
async function inventory() {
  const d = await api('/admin/inventory'); let L = d.items, q = '', f = '';
  const st = i => !i.tracked ? 'untracked' : i.qty <= 0 ? 'out' : i.qty <= i.low ? 'low' : 'ok', LB = { ok: 'In stock', low: 'Low stock', out: 'Out of stock', untracked: 'Not tracked' };
  const FL = [['', 'All'], ['low', '⚠️ Low stock'], ['out', '❌ Out of stock'], ['ok', '✅ In stock'], ['untracked', '➖ Not tracked yet']];
  const cnt = k => L.filter(i => st(i) === k).length;
  const draw = () => { const l = L.filter(i => (!f || st(i) === f) && (!q || (i.name + i.category).toLowerCase().includes(q)));
    $('#iv').innerHTML = `<div class="grid" style="margin-bottom:16px"><div class="card stat"><span>✅ In stock</span><b>${cnt('ok')}</b></div><div class="card stat"><span>⚠️ Low stock</span><b>${cnt('low')}</b></div><div class="card stat"><span>❌ Out of stock</span><b>${cnt('out')}</b></div><div class="card stat"><span>➖ Not tracked</span><b>${cnt('untracked')}</b></div></div><p class="sm mu">${l.length} product${l.length === 1 ? '' : 's'}</p><div class="card">${l.map(i => `<div class="li iv" style="cursor:default"><div class="th" style="${i.img ? `background-image:url('${esc(src(i.img))}')` : ''}">${i.img ? '' : '📦'}</div><div class="main"><b>${esc(i.name)}</b><span class="mu sm">${esc(i.category)}${i.tracked ? ' · alert at ' + i.low : ''}</span></div><div class="end"><span class="qty ${st(i)}">${i.tracked ? i.qty : '—'}</span><span class="chip ${st(i)}">${LB[st(i)]}</span><div class="row" style="gap:6px;justify-content:flex-end;margin-top:6px">${i.tracked ? `<button class="btn s o" data-d="${i.id}:-1">−1</button><button class="btn s o" data-d="${i.id}:1">+1</button>` : ''}<button class="btn s" data-e="${i.id}">${i.tracked ? '✏️ Update' : '▶️ Start tracking'}</button>${i.tracked ? DB_('', 'data-x', i.id, '🗑') : ''}</div></div></div>`).join('') || '<div class="empty">Nothing matches.</div>'}</div>`; };
  $('#mn').innerHTML = head('Inventory', '<button class="btn s d" id="vall">🗑 Reset all stock</button>') + `<p class="mu sm" style="margin:-6px 0 12px">Count what you hold in stock. Quantities drop automatically when a quotation is marked as paid, and products at 0 show as out of stock on the website.</p><div class="row" style="margin-bottom:14px"><input id="is" placeholder="🔍 Search products…" style="flex:2;min-width:160px"><select id="if2" style="flex:1;min-width:150px">${FL.map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></div><div id="iv"></div>`;
  const save = async (id, body) => { const r = await api('/admin/inventory/' + id, { body }), it = L.find(x => x.id === id); Object.assign(it, { tracked: true, qty: r.qty, low: r.low }); draw(); S.prods = null; };
  $('#mn').oninput = e => { if (e.target.id === 'is') { q = e.target.value.toLowerCase(); draw(); } };
  $('#mn').onchange = e => { if (e.target.id === 'if2') { f = e.target.value; draw(); } };
  $('#mn').onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'vall') { if (!await wipe('ALL stock counts and stock history')) return; try { await api('/admin/inventory', { method: 'DELETE' }); L.forEach(i => Object.assign(i, { tracked: false, qty: 0, low: 5 })); draw(); toast('All stock counts removed'); } catch (x) { toast(x.message, 1); } return; }
    if (b.dataset.x) { if (!await askDelete('Remove the stock count and history for this product?')) return; try { await api('/admin/inventory/' + b.dataset.x, { method: 'DELETE' }); Object.assign(L.find(i => i.id === b.dataset.x), { tracked: false, qty: 0, low: 5 }); draw(); toast('Stock count removed'); } catch (x) { toast(x.message, 1); } return; }
    if (b.dataset.d) { const [id, dl] = b.dataset.d.split(':'); try { await save(id, { delta: +dl, note: dl > 0 ? 'Added 1' : 'Removed 1' }); } catch (x) { toast(x.message, 1); } return; }
    if (b.dataset.e) { const it = L.find(x => x.id === b.dataset.e);
      const m = modal(`<h2>🏷️ ${esc(it.name)}</h2><div class="grid2" style="margin-top:12px"><label class="f">Quantity in stock<input id="v_q" type="number" min="0" inputmode="numeric" value="${it.qty}"></label><label class="f">Warn me when it falls to<input id="v_l" type="number" min="0" inputmode="numeric" value="${it.low}"></label></div><label class="f">Note (optional, e.g. New delivery)<input id="v_n" maxlength="120"></label><div class="row"><button class="btn" id="v_s">💾 Save</button><button class="btn o" data-close>Cancel</button></div><h3 style="margin:18px 0 6px">History</h3><div id="v_h" class="sm mu">Loading…</div>`);
      api(`/admin/inventory/${it.id}/log`).then(r => m.$('#v_h').innerHTML = r.log.length ? r.log.map(g => `<div class="row" style="padding:4px 0;border-bottom:1px solid var(--ln)"><span>${dt(g.created)}</span><span class="sp">${esc(g.note || '')}</span><b style="color:${g.delta < 0 ? 'var(--red)' : 'var(--green)'}">${g.delta > 0 ? '+' : ''}${g.delta}</b><span>= ${g.qty}</span></div>`).join('') : 'No changes recorded yet.').catch(() => m.$('#v_h').textContent = '');
      m.$('#v_s').onclick = async () => { try { await save(it.id, { qty: m.$('#v_q').value, low: m.$('#v_l').value, note: m.$('#v_n').value }); m.close(); toast('Stock updated'); } catch (x) { toast(x.message, 1); } };
    }
  };
  draw();
}
/* sub-category + sizes/types editor, shared by the product page and the quotation pop-up */
function optsEditor(before, p) {
  const d = document.createElement('div'), subs = [...new Set((S.prods || []).map(x => x.sub).filter(Boolean))];
  d.innerHTML = `<label class="f">Sub-category<input class="os" list="osl" value="${esc(p.sub || '')}" placeholder="e.g. Centrifuges"><datalist id="osl">${subs.map(x => `<option value="${esc(x)}">`).join('')}</datalist></label><label style="display:flex;gap:10px;align-items:center;margin:8px 0 12px"><input type="checkbox" class="on" style="width:22px;height:22px" ${p.variants && p.variants.length ? 'checked' : ''}> <b>Has sizes / types</b></label><div class="box"><label class="f">Option name<input class="ol" value="${esc(p.optlabel || 'Size')}" placeholder="Size, Type, Measurement"></label><div class="rows"></div><button type="button" class="btn s o more" style="margin-bottom:12px">＋ Add another</button><p class="sm mu">The prices here replace the single price.</p></div>`;
  before.before(d);
  const q = s => d.querySelector(s), row = (o = {}) => { const r = document.createElement('div'); r.style.cssText = 'display:flex;gap:6px;margin-bottom:6px'; r.innerHTML = `<input aria-label="Size or type" placeholder="e.g. Medium" style="flex:1;min-width:0" value="${esc(o.n || '')}"><input aria-label="Price" type="number" min="0" placeholder="Price" style="width:100px" value="${o.p ?? ''}"><button type="button" class="btn s o">✕</button>`; r.lastChild.onclick = () => r.remove(); q('.rows').appendChild(r); };
  (p.variants && p.variants.length ? p.variants : [{}]).forEach(row);
  const show = () => q('.box').style.display = q('.on').checked ? '' : 'none'; show();
  q('.on').onchange = show; q('.more').onclick = () => row();
  return () => ({ sub: q('.os').value, optlabel: q('.ol').value, variants: q('.on').checked ? [...q('.rows').children].map(r => ({ n: r.children[0].value.trim(), p: r.children[1].value })).filter(x => x.n) : [] });
}
function shrink(file, max = 1600) {
  return new Promise((ok, no) => { const u = URL.createObjectURL(file), i = new Image(); i.onload = () => { const k = Math.min(1, max / Math.max(i.width, i.height)), cv = document.createElement('canvas'); cv.width = Math.round(i.width * k); cv.height = Math.round(i.height * k); const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.drawImage(i, 0, 0, cv.width, cv.height); URL.revokeObjectURL(u); ok(cv.toDataURL('image/jpeg', .85)); }; i.onerror = () => no(new Error('That file is not a usable image.')); i.src = u; });
}
/* ---------------- products added inside quotations ---------------- */
async function quoteProducts() {
  const d = await api('/admin/products'); S.prods = d.products; S.cur = S.cur || 'KES';
  const list = () => S.prods.filter(p => p.custom), price = p => p.price ? 'KSh ' + Number(p.price).toLocaleString('en-US') : 'No price';
  $('#mn').innerHTML = head('Quote products') + '<p class="mu sm" style="margin:-6px 0 12px">Products you added inside quotations. Switch one on to show it on the website.</p><div class="card" id="qpl"></div>';
  const draw = () => { $('#qpl').innerHTML = list().map(p => `<div class="li" style="cursor:default;flex-wrap:wrap" data-id="${esc(p.id)}"><div style="width:56px;height:56px;border-radius:10px;background:#eef2f9 center/cover;${p.images[0] ? `background-image:url('${esc(src(p.images[0]))}')` : ''}"></div><div class="main"><b>${esc(p.name)}</b><span class="mu sm">${price(p)}</span></div><div class="row" style="width:100%"><button class="btn s o" data-a="view">👁 Preview</button><a class="btn s o" href="#/products/${esc(p.id)}">✏️ Edit</a><span class="sp"></span><label class="sm" style="display:flex;gap:6px;align-items:center">On website <input type="checkbox" role="switch" style="width:22px;height:22px" ${p.published ? 'checked' : ''}></label></div></div>`).join('') || '<div class="empty">None yet. Use “Add custom product” inside a quotation.</div>'; };
  draw();
  const find = el => S.prods.find(p => p.id === el.closest('[data-id]').dataset.id);
  $('#qpl').onchange = async e => { const p = find(e.target), on = e.target.checked; try { await api(`/admin/products/${p.id}/live`, { body: { published: on } }); p.published = on ? 1 : 0; toast(on ? 'Now on the website' : 'Removed from the website'); } catch (x) { e.target.checked = !on; toast(x.message, 1); } };
  $('#qpl').onclick = e => { if (!e.target.closest('[data-a=view]')) return; const p = find(e.target); modal(`<div class="row"><h2>${esc(p.name)}</h2><span class="sp"></span><button class="btn s o" data-close>Close</button></div><p class="mu sm">${esc(p.category)}${p.sub ? ' › ' + esc(p.sub) : ''}</p><div class="ph2">${p.images.map(u => `<div><img src="${esc(src(u))}" alt=""></div>`).join('') || '<p class="mu sm">No photos</p>'}</div><p><b>${price(p)}</b></p>${p.variants.map(o => `<p class="sm">${esc(p.optlabel || 'Size')}: ${esc(o.n)}${o.p ? ' · KSh ' + Number(o.p).toLocaleString('en-US') : ''}</p>`).join('')}<p>${esc(p.summary)}</p><p style="white-space:pre-line">${esc(p.description)}</p><ul>${p.specs.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`); };
}
async function product(id) {
  const d = await api('/admin/products'); S.prods = d.products; S.cats = d.categories; const isNew = id === 'new';
  const p = isNew ? { name: '', category: '', summary: '', description: '', specs: [], uses: [], price: '', stock: 'in_stock', images: [], published: 1 } : S.prods.find(x => x.id === id);
  if (!p) throw new Error('Product not found.'); const imgs = [...p.images];
  $('#mn').innerHTML = `<div class="ph"><a href="#/products">← Back</a><h1>${isNew ? 'Add product' : 'Edit product'}</h1></div><div class="card"><h2 style="margin-bottom:12px">Photos</h2><p class="sm mu" style="margin:0">Add as many photos as you like. The first photo is the main one shown in the shop.</p><div class="ph2" id="phs"></div><label class="drop"><input type="file" id="files" accept="image/*" multiple class="hide">📷 Tap to add photos (they are resized automatically)</label></div>
<div class="card"><h2 style="margin-bottom:12px">Details</h2><label class="f">Product name *<input id="p_name" value="${esc(p.name)}" maxlength="160"></label><div class="grid2"><label class="f">Category *<input id="p_cat" list="cl" value="${esc(p.category)}" placeholder="Choose or type a new one"><datalist id="cl">${S.cats.map(x => `<option value="${esc(x)}">`).join('')}</datalist></label><label class="f">Price (KSh)<input id="p_price" type="number" min="0" step="any" value="${p.price ?? ''}" placeholder="Leave empty for 'Price on request'"></label><label class="f">Stock<select id="p_stock"><option value="in_stock">In stock</option><option value="on_order">On order</option><option value="out_of_stock">Out of stock</option></select></label></div>
<label class="f">Short summary (shown on product cards)<textarea id="p_sum" rows="2" maxlength="300">${esc(p.summary)}</textarea></label><label class="f">Full description (shown on the product page)<textarea id="p_desc" rows="5">${esc(p.description)}</textarea></label><label class="f">Key features &amp; specifications (one per line)<textarea id="p_specs" rows="6">${esc(p.specs.join('\n'))}</textarea></label><label class="f">Ideal for (one per line)<textarea id="p_uses" rows="3">${esc(p.uses.join('\n'))}</textarea></label>
<label class="f" style="display:flex;gap:8px;align-items:center;font-size:14px;color:var(--tx)"><input type="checkbox" id="p_pub" ${p.published ? 'checked' : ''}> Show this product on the website</label>
<div class="row"><button class="btn g" id="psv">${isNew ? 'Add product' : 'Save changes'}</button><a class="btn o" href="#/products">Cancel</a><span class="sp"></span>${isNew ? '' : '<button class="btn d s" id="pdel">Delete</button>'}</div></div>`;
  $('#p_stock').value = p.stock || 'in_stock';
  const opts = optsEditor($('#p_sum').closest('label'), p);
  const draw = () => { $('#phs').innerHTML = imgs.map((u, n) => `<div class="${n ? '' : 'main'}"><img src="${esc(src(u))}" alt="">${n ? '' : '<em>Main</em>'}<span><button data-mv="${n}:-1" ${n ? '' : 'disabled'} aria-label="Move earlier">◀</button><button data-rm="${n}" aria-label="Remove">✕</button><button data-mv="${n}:1" ${n < imgs.length - 1 ? '' : 'disabled'} aria-label="Move later">▶</button></span></div>`).join('') || '<p class="mu sm" style="grid-column:1/-1">No photos yet.</p>'; };
  draw();
  $('#mn').onchange = async e => {
    if (e.target.id !== 'files') return; const fs = [...e.target.files]; e.target.value = ''; let n = 0;
    for (const f of fs) { try { toast(`Uploading ${f.name}…`); const data = await shrink(f), r = await api('/admin/upload', { body: { data } }); imgs.push(r.url); n++; draw(); } catch (x) { toast(x.message, 1); } }
    if (n) toast(n + ' photo' + (n === 1 ? '' : 's') + ' added. Press Save to keep them.');
  };
  $('#mn').onclick = async e => {
    const t = e.target, lines = id => $('#' + id).value.split('\n').map(s => s.trim()).filter(Boolean);
    if (t.dataset.mv) { const [n, dir] = t.dataset.mv.split(':').map(Number); [imgs[n], imgs[n + dir]] = [imgs[n + dir], imgs[n]]; draw(); }
    else if (t.dataset.rm) { imgs.splice(+t.dataset.rm, 1); draw(); }
    else if (t.id === 'pdel') { if (await askDelete('Delete this product and its photos?')) { await api('/admin/products/' + p.id, { method: 'DELETE' }); toast('Product deleted'); location.hash = '#/products'; } }
    else if (t.id === 'psv') {
      t.disabled = true;
      try { const body = { name: $('#p_name').value, category: $('#p_cat').value, price: $('#p_price').value, stock: $('#p_stock').value, summary: $('#p_sum').value, description: $('#p_desc').value, specs: lines('p_specs'), uses: lines('p_uses'), images: imgs, published: $('#p_pub').checked, ...opts() }; await api('/admin/products' + (isNew ? '' : '/' + p.id), { method: isNew ? 'POST' : 'PUT', body }); toast(isNew ? 'Product added' : 'Product saved'); location.hash = p.custom ? '#/quoteproducts' : '#/products'; }
      catch (x) { toast(x.message, 1); t.disabled = false; }
    }
  };
}

/* ---------------- customers, emails ---------------- */
const acts = c => { const n = waNum(c.phone || ''), ok = n.length >= 9; return `<div class="acts">${ok ? `<a class="ab" href="tel:+${n}">📞 Call</a><a class="ab" href="sms:+${n}">💬 SMS</a><a class="ab wa" target="_blank" rel="noopener" href="https://wa.me/${n}">🟢 WhatsApp</a>` : ''}${c.email ? `<a class="ab" href="mailto:${esc(c.email)}">✉️ Email</a>` : ''}</div>`; };
function custModal(c, done) {
  const isNew = !c, v = k => esc(c ? c[k] || '' : '');
  const m = modal(`<h2>${isNew ? '➕ Add customer' : '✏️ Edit customer'}</h2><p class="mu sm" style="margin:6px 0 12px">${isNew ? 'Save a customer so you can pick them when making a quotation.' : 'Changes are also applied to this customer’s quotations. Issued invoices keep their original name.'}</p><div class="grid2"><label class="f">Name *<input id="cu_n" value="${v('name')}"></label><label class="f">Phone / WhatsApp<input id="cu_p" value="${v('phone')}" inputmode="tel"></label><label class="f">Email<input id="cu_e" type="email" value="${v('email')}"></label><label class="f">Organisation<input id="cu_o" value="${v('org')}"></label><label class="f">Location<input id="cu_l" value="${v('location')}"></label></div><label class="f">Notes (internal)<textarea id="cu_m" rows="2">${v('notes')}</textarea></label><div class="row"><button class="btn g" id="cu_s">Save customer</button><button class="btn o" data-close>Cancel</button></div>`);
  m.$('#cu_s').onclick = async e => {
    const body = { name: m.$('#cu_n').value, phone: m.$('#cu_p').value, email: m.$('#cu_e').value, org: m.$('#cu_o').value, location: m.$('#cu_l').value, notes: m.$('#cu_m').value };
    if (!body.name.trim()) return toast('Enter the customer name.', 1);
    e.target.disabled = true;
    try { if (c && c.id) await api('/admin/customers/' + c.id, { method: 'PUT', body }); else { if (c) body.match = { email: c.email, phone: c.phone }; await api('/admin/customers', { body }); } m.close(); toast(isNew ? 'Customer added' : 'Customer saved'); done(); }
    catch (x) { toast(x.message, 1); e.target.disabled = false; }
  };
}
async function customers() {
  const d = await api('/admin/customers'); S.cur = d.currency; let q = '';
  $('#mn').innerHTML = head('Customers', '<button class="btn s" id="cnew">➕ Add customer</button><button class="btn s d" id="call">🗑 Delete all</button>') + '<input id="cs" placeholder="Search name, company, phone, email…" style="margin-bottom:14px"><div class="card" id="cl"></div>';
  const draw = () => { const l = d.customers.map((c, n) => ({ c, n })).filter(({ c }) => !q || [c.name, c.org, c.email, c.phone, c.location].join(' ').toLowerCase().includes(q));
    $('#cl').innerHTML = l.map(({ c, n }) => `<div class="li" style="cursor:default"><div class="main"><b>${esc(c.name)}${c.org ? ' · ' + esc(c.org) : ''}</b><span class="mu sm">${esc(c.email)}${c.email && c.phone ? ' · ' : ''}${esc(c.phone)}${c.location ? ' · ' + esc(c.location) : ''}</span>${c.notes ? `<span class="mu sm">📝 ${esc(c.notes)}</span>` : ''}${acts(c)}</div><div class="end"><b>${f0(c.paid)}</b><div class="sm mu">${c.quotes} request${c.quotes === 1 ? '' : 's'}</div><div style="margin-top:6px"><button class="btn s o" data-ce="${n}">✏️ Edit</button> ${DB_('', 'data-cd', n)}</div></div></div>`).join('') || '<div class="empty">No customers yet. Tap “Add customer”, or they appear after their first quotation request.</div>'; };
  draw(); $('#cs').oninput = e => { q = e.target.value.trim().toLowerCase(); draw(); };
  $('#mn').onclick = async e => {
    const x = e.target.closest('[data-cd]'), ed = e.target.closest('[data-ce]'), all = e.target.closest('#call'), nw = e.target.closest('#cnew');
    try {
      if (nw) custModal(null, customers);
      else if (ed) custModal(d.customers[+ed.dataset.ce], customers);
      else if (x) { const c = d.customers[+x.dataset.cd]; if (!await askDelete('Delete ' + c.name + ' with all their quotation requests and invoices? This cannot be undone.')) return; await api('/admin/customers?id=' + (c.id || '') + '&email=' + encodeURIComponent(c.email || '') + '&phone=' + encodeURIComponent(c.phone || ''), { method: 'DELETE' }); toast('Customer deleted'); customers(); }
      else if (all && await wipe('ALL ' + d.customers.length + ' customers with every quotation request and invoice')) { await api('/admin/customers?all=1', { method: 'DELETE' }); toast('All customers deleted'); customers(); }
    } catch (er) { toast(er.message, 1); }
  };
}
async function emails() {
  const d = await api('/admin/emails');
  $('#mn').innerHTML = head('Email log', '<button class="btn s d" id="eall">🗑 Delete all</button>') + (S.set.mail.configured ? '' : '<div class="msg">Email sending is switched off, so messages are recorded here but not delivered.</div>') + `<div class="card">${d.emails.map(m => `<div class="li" data-em="${m.id}"><div class="main"><b>${esc(m.subject)}</b><span class="mu sm">To ${esc(m.to_addr)} · ${dt(m.created)}${m.error ? ' · ' + esc(m.error) : ''}</span></div><div class="end"><span class="chip ${m.status}">${m.status === 'dev' ? 'Test' : m.status}</span><div style="margin-top:6px">${DB_('', 'data-ed', m.id)}</div></div></div>`).join('') || '<div class="empty">No emails yet.</div>'}</div>`;
  $('#mn').onclick = async e => {
    const x = e.target.closest('[data-ed]'), all = e.target.closest('#eall');
    if (x || all) { try {
      if (x && await askDelete('Delete this email from the log?')) { await api('/admin/emails/' + x.dataset.ed, { method: 'DELETE' }); toast('Email deleted'); emails(); }
      else if (all && await wipe('ALL ' + d.emails.length + ' emails in the log')) { await api('/admin/emails', { method: 'DELETE' }); toast('Email log cleared'); emails(); }
    } catch (er) { toast(er.message, 1); } return; }
    const r = e.target.closest('[data-em]'); if (!r) return; const h = await api('/admin/emails/' + r.dataset.em); const m = modal('<div class="row" style="margin-bottom:10px"><h2>Email preview</h2><span class="sp"></span><button class="btn s o" data-close>Close</button></div><iframe id="if" title="Email"></iframe>', true); m.$('#if').srcdoc = h.html.replace('cid:nexgen-logo', '/media/logo-round.png'); };
  if (S.open) { const el = $(`[data-em="${S.open}"]`); S.open = null; if (el) el.click(); }
}

/* ---------------- settings ---------------- */
const SF = [['company', 'Company name'], ['address', 'Address'], ['phone', 'Phone / WhatsApp'], ['email', 'Business email (reply-to)'], ['kra_pin', 'KRA PIN (shown on invoices)'], ['website', 'Website (shown on documents)'], ['quote_terms', 'Quotation terms (delivery, payment, warranty)'], ['currency', 'Currency code (e.g. KES)'], ['vat_rate', 'Default VAT %'], ['notify_email', 'Email me when a new quotation arrives']];
async function settings() {
  const d = await api('/admin/settings'); S.set = d; const s = d.settings;
  $('#mn').innerHTML = head('Settings') + `<div class="card"><h2 style="margin-bottom:12px">Business &amp; invoice details</h2><div class="grid2">${SF.map(([k, l]) => `<label class="f">${l}<input data-k="${k}" value="${esc(s[k])}"${k === 'email' ? ' readonly title="Fixed business email"' : ''}></label>`).join('')}</div><label class="f">Payment details on invoices (M-Pesa Paybill / bank account)<textarea data-k="payment_info" rows="3">${esc(s.payment_info)}</textarea></label><label class="f">Closing note on invoices<textarea data-k="invoice_note" rows="2">${esc(s.invoice_note)}</textarea></label><button class="btn" id="ss">Save settings</button></div>
<div class="card"><h2 style="margin-bottom:8px">Email delivery</h2>${d.mail.configured ? `<div class="msg ok">✅ Email is connected. Emails are sent from <b>${esc(d.mail.from)}</b>.</div>` : '<div class="msg">Email sending is switched off, so messages are only recorded in the Email log and not delivered. Please contact your website administrator.</div>'}</div>
<div class="card"><h2 style="margin-bottom:8px">Administrators</h2>${d.team.map(a => `<div class="li" style="cursor:default"><div class="main"><b>${esc(a.email)}</b><span class="mu sm">Added ${dt(a.created)}</span></div>${a.email === S.email ? '<span class="chip">You</span>' : `<button class="btn s d" data-rt="${a.id}">Remove</button>`}</div>`).join('')}<h3 style="margin:16px 0 8px">Add an administrator</h3><div class="grid2"><label class="f">Email<input id="t_e" type="email"></label><label class="f">Temporary password (min 8)<input id="t_p" type="password" minlength="8" autocomplete="new-password"></label></div><button class="btn o" id="ta">Add administrator</button></div>
<div class="card"><h2 style="margin-bottom:12px">Change my password</h2><div class="grid2"><label class="f">Current password<input id="w_c" type="password" autocomplete="current-password"></label><label class="f">New password (min 8)<input id="w_n" type="password" autocomplete="new-password"></label></div><button class="btn o" id="wp">Change password</button></div>`;
  $('#mn').onclick = async e => {
    const t = e.target; const go = async (fn, ok) => { try { await fn(); if (ok) toast(ok); } catch (x) { toast(x.message, 1); } };
    if (t.id === 'ss') go(async () => { const body = {}; $$('[data-k]').forEach(i => body[i.dataset.k] = i.value); await api('/admin/settings', { method: 'PUT', body }); S.cur = body.currency || 'KES'; S.prods = null; }, 'Settings saved');
    else if (t.id === 'ta') go(async () => { await api('/admin/team', { body: { email: $('#t_e').value, password: $('#t_p').value } }); settings(); }, 'Administrator added');
    else if (t.dataset.rt && await askDelete('Remove this administrator?')) go(async () => { await api('/admin/team/' + t.dataset.rt, { method: 'DELETE' }); settings(); }, 'Removed');
    else if (t.id === 'wp') go(async () => { await api('/admin/password', { body: { current: $('#w_c').value, password: $('#w_n').value } }); $('#w_c').value = $('#w_n').value = ''; }, 'Password changed');
  };
}

/* ---------------- start ---------------- */
(async function init() {
  try { const st = await api('/auth/state', { quiet: true }); Object.assign(S, { hasAdmin: st.hasAdmin, signup: st.signup, mail: st.mail }); }
  catch { $('#app').innerHTML = '<div class="auth"><div class="box"><h1>Cannot reach the server</h1><p class="mu">The Admin Management System could not be reached. Check your internet connection and refresh this page. If this keeps happening, please contact your website administrator.</p></div></div>'; return; }
  if (S.token) { try { await enter(); return; } catch { S.token = ''; localStorage.removeItem('ngat'); } }
  authView(S.hasAdmin ? 'login' : 'signup');
})();
