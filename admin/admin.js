'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const S = { token: localStorage.getItem('ngat') || '', email: localStorage.getItem('ngae') || '', cur: 'KES', prods: null, cats: [] };
const fmt = n => S.cur + ' ' + (+n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const f0 = n => S.cur + ' ' + Math.round(+n || 0).toLocaleString('en-US');
const dt = s => s ? new Date(s.length === 10 ? s + 'T00:00' : s).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '';
const src = u => /^https?:|^\//.test(u) ? u : '/' + u;
const wipe = what => { const t = prompt(`This permanently deletes ${what}. It cannot be undone.\n\nType DELETE to confirm:`); if (t === null) return false; if (t.trim().toUpperCase() !== 'DELETE') { toast('Nothing was deleted. You must type DELETE.', 1); return false; } return true; };
const DB_ = (cls, attr, v, label = '🗑') => `<button class="btn s d ${cls}" ${attr}="${esc(v)}" aria-label="Delete" title="Delete">${label}</button>`;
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
const STOP = new Set(['the', 'and', 'for', 'with', 'of', 'a', 'an', 'to', 'in', 'pcs', 'pc', 'set']);
const toks = s => String(s).toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(w => w.length > 1 && !STOP.has(w));
function parseList(text) {
  const prods = (S.prods || []).map(p => ({ p, t: new Set(toks(p.name + ' ' + p.category)) })), out = [];
  for (const raw of String(text).split(/\r?\n/)) {
    let l = raw.replace(/\t/g, ' ').trim(); if (l.length < 3) continue;
    l = l.replace(/^\s*(?:\d{1,3}\s*[.)]\s+|[-•*·▪●]\s*)/, '');
    if (/^(item|description|qty|quantity|s\/?n|no\b|total|sub\s*total|vat|date|page|tel|phone|email|address|dear|regards|thank|kind|yours|please|quotation|request|ref|from|to)\b/i.test(l)) continue;
    l = l.replace(/(?:ksh|kes)\.?\s*[\d,.]+/gi, ' ').replace(/\d{1,3}(?:,\d{3})+(?:\.\d+)?/g, ' ').replace(/@\s*[\d.]*/g, ' ');
    let qty = 0, m;
    if ((m = l.match(/(?:^|\s)(\d{1,4})\s*(?:x|×|pcs|pc|pieces|units|unit|nos|boxes|box|packs|pack|pairs|pair|rolls|roll|sets|set|cartons|carton)\b\.?/i))) { qty = +m[1]; l = l.replace(m[0], ' '); }
    else if ((m = l.match(/\b(?:x|×|qty:?|quantity:?)\s*(\d{1,4})\b/i))) { qty = +m[1]; l = l.replace(m[0], ' '); }
    else { const lead = l.match(/^(\d{1,4})\s+(?=[A-Za-z])/), trail = l.match(/\s(\d{1,4})\s*$/); if (trail) { qty = +trail[1]; l = l.replace(/\s\d{1,4}\s*$/, ''); if (lead) l = l.replace(/^\d{1,4}\s+/, ''); } else if (lead) { qty = +lead[1]; l = l.replace(/^\d{1,4}\s+/, ''); } }
    const name = l.replace(/\s+/g, ' ').replace(/^[\s\-–:,;|.]+|[\s\-–:,;|.]+$/g, '');
    if ((name.match(/[A-Za-z]/g) || []).length < 3) continue;
    const t = new Set(toks(name)); let best = null, bs = 0;
    for (const x of prods) { let k = 0; t.forEach(w => { if (x.t.has(w)) k++; }); const sc = t.size && x.t.size ? 2 * k / (t.size + x.t.size) : 0; if (sc > bs) { bs = sc; best = x.p; } }
    out.push(bs >= 0.5 ? { pid: best.id, name: best.name, qty: qty || 1, price: best.price || 0, bought: true, matched: 1 } : { pid: '', name, qty: qty || 1, price: 0, bought: true });
    if (out.length >= 60) break;
  }
  return out;
}
async function newQ() {
  const m = modal(`<h2>➕ New quotation</h2><p class="mu sm">Enter the customer, then add products from your shop or your own items on the next page.</p><div class="grid2"><label class="f">Customer name *<input id="nq_n"></label><label class="f">Phone / WhatsApp<input id="nq_p"></label><label class="f">Email<input id="nq_e" type="email"></label><label class="f">Organisation<input id="nq_o"></label><label class="f">Location<input id="nq_l"></label></div><label class="f">Notes<textarea id="nq_m" rows="2"></textarea></label><div class="row"><button class="btn g" id="nq_go">Create &amp; add items</button><button class="btn o" data-close>Cancel</button></div>`);
  m.$('#nq_go').onclick = async e => { e.target.disabled = true; try { const r = await api('/admin/quotations', { body: { name: m.$('#nq_n').value, phone: m.$('#nq_p').value, email: m.$('#nq_e').value, org: m.$('#nq_o').value, location: m.$('#nq_l').value, notes: m.$('#nq_m').value, source: 'admin' } }); m.close(); location.hash = '#/quotations/' + r.id; } catch (x) { toast(x.message, 1); e.target.disabled = false; } };
}
async function listModal() {
  if (!S.prods) S.prods = (await api('/admin/products')).products; let file = null;
  const m = modal(`<h2>📎 Client list → quotation</h2><p class="mu sm">Upload the client's PDF or Word list (max 1.4 MB), or paste it. Items are read and matched to your products. You can edit everything afterwards.</p><label class="drop"><input type="file" id="lf" accept=".pdf,.docx,.txt,.csv" class="hide">📄 Tap to choose a PDF / Word file</label><div id="lnote" class="sm mu" style="margin:6px 0"></div><label class="f">Items (one per line, e.g. 5 x Hospital bed)<textarea id="lt" rows="7"></textarea></label><div class="grid2"><label class="f">Customer name *<input id="l_n"></label><label class="f">Phone<input id="l_p"></label><label class="f">Email<input id="l_e" type="email"></label><label class="f">Organisation<input id="l_o"></label></div><div class="row"><button class="btn g" id="lgo">Create quotation</button><button class="btn o" data-close>Cancel</button></div>`);
  m.$('#lf').onchange = async e => {
    const f = e.target.files[0]; if (!f) return; if (f.size > 1.4e6) { e.target.value = ''; return toast('File is too big (max 1.4 MB).', 1); }
    m.$('#lnote').textContent = 'Reading ' + f.name + '…';
    try { const tx = await fileText(f), it = parseList(tx); file = /\.(pdf|docx)$/i.test(f.name) ? f : null;
      if (it.length) { m.$('#lt').value = it.map(i => i.qty + ' x ' + i.name).join('\n'); m.$('#lnote').textContent = `✅ ${it.length} line(s) read, ${it.filter(i => i.matched).length} matched to your products. Check them below.`; }
      else { m.$('#lt').value = tx.trim().slice(0, 3000); m.$('#lnote').textContent = tx.trim() ? 'No clear items found. Edit the text below into one item per line.' : 'No text found (scanned file?). The file will still be attached; type the items below.'; }
    } catch (x) { m.$('#lnote').textContent = ''; toast(x.message, 1); }
  };
  m.$('#lgo').onclick = async e => {
    const name = m.$('#l_n').value.trim(); if (!name) return toast('Enter the customer name.', 1); e.target.disabled = true;
    try { const body = { name, phone: m.$('#l_p').value, email: m.$('#l_e').value, org: m.$('#l_o').value, source: 'upload', items: parseList(m.$('#lt').value) }; if (file) body.file = { name: file.name, data: await b64(file) };
      const r = await api('/admin/quotations', { body }); m.close(); toast('Quotation created. Check the items.'); location.hash = '#/quotations/' + r.id; } catch (x) { toast(x.message, 1); e.target.disabled = false; }
  };
}
let FM;
async function qDoc() { try { await saveQ(true); const h = await api(`/admin/quotations/${Q.id}/html`); const m = modal(`<div class="row" style="margin-bottom:10px"><h2>${esc(Q.no)}</h2><span class="sp"></span><button class="btn s o" id="ip">🖨️ Print / PDF</button><button class="btn s o" data-close>Close</button></div><iframe id="if" title="Quotation"></iframe>`, true); m.$('#if').srcdoc = h.html; m.$('#ip').onclick = () => { const w = m.$('#if').contentWindow; w.focus(); w.print(); }; } catch (x) { toast(x.message, 1); } }
async function qMail() { try { await saveQ(true); const to = prompt('Send quotation to this email:', Q.email || ''); if (!to) return; const x = await api(`/admin/quotations/${Q.id}/send`, { body: { email: to } }); x.mail.ok ? toast(x.mail.dev ? 'Test mode: logged, not sent' : 'Quotation emailed to ' + to) : toast('Email failed: ' + x.mail.error, 1); } catch (x) { toast(x.message, 1); } }
async function qWa() { try { await saveQ(true); } catch (x) { return toast(x.message, 1); } let n = waNum(Q.phone || ''); if (n.length < 9) { n = waNum(prompt('WhatsApp number:', '') || ''); if (n.length < 9) return toast('That number does not look right.', 1); }
  const sub = Q.items.reduce((s, i) => s + i.qty * i.price, 0), dc = Math.min(+$('#disc').value || 0, sub), tot = sub - dc + Math.round((sub - dc) * (+$('#vat').value || 0)) / 100;
  const msg = `Hello ${Q.name}, here is your quotation ${Q.no} from ${S.set.settings.company}:\n\n` + Q.items.map((i, k) => `${k + 1}. ${i.name} x ${i.qty}${i.price ? ' @ ' + fmt(i.price) : ''}`).join('\n') + `\n\nTotal: ${fmt(tot)}\nReply here to confirm your order. Thank you!`; window.open(`https://wa.me/${n}?text=${encodeURIComponent(msg)}`, '_blank'); }
async function qDup() { try { const r = await api(`/admin/quotations/${Q.id}/duplicate`, { body: {} }); toast('Duplicated'); location.hash = '#/quotations/' + r.id; } catch (x) { toast(x.message, 1); } }
async function qFile(read) {
  try { const f = await api(`/admin/quotations/${Q.id}/file`), blob = new Blob([Uint8Array.from(atob(f.data), c => c.charCodeAt(0))], { type: f.type });
    if (!read) { const l = document.createElement('a'); l.href = URL.createObjectURL(blob); l.download = f.name; l.click(); return; }
    toast('Reading the file…'); const it = parseList(await fileText(new File([blob], f.name, { type: f.type })));
    if (!it.length) return toast('No clear item lines found. Open the file and add the items yourself.', 1);
    Q.items.push(...it); drawItems(); toast(it.length + ' item(s) added (' + it.filter(i => i.matched).length + ' matched). Check them, then Save.');
  } catch (x) { toast(x.message, 1); }
}
const ST = { new: 'New', in_progress: 'In progress', paid: 'Paid', cancelled: 'Cancelled' };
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
const NAV = [['#/', 'Dashboard', '📊'], ['#/quotations', 'Quotations', '📝'], ['#/invoices', 'Invoices', '🧾'], ['#/products', 'Products', '📦'], ['#/inventory', 'Inventory', '🏷️'], ['#/customers', 'Customers', '👥'], ['#/emails', 'Email log', '✉️'], ['#/settings', 'Settings', '⚙️']];
function shell() {
  $('#app').innerHTML = `<div class="top"><button class="burger" id="bg" aria-label="Menu">☰</button><div class="brand"><img src="/media/logo-round.png" alt=""><div><b>NexGen</b><small>ADMIN MANAGEMENT SYSTEM</small></div></div><span class="sp"></span><span class="who">${esc(S.email)}</span><button class="btn s o" id="lo">Sign out</button></div><div class="shell"><nav class="side" id="sd">${NAV.map(n => `<a href="${n[0]}" data-n="${n[0]}">${n[2]} ${n[1]}</a>`).join('')}<a href="/" target="_blank" rel="noopener" style="margin-top:14px;color:var(--mu)">🌐 View website</a></nav><main id="mn"></main></div><div class="scrim hide" id="sc"></div>`;
  const side = (on) => { $('#sd').classList.toggle('on', on); $('#sc').classList.toggle('hide', !on); };
  $('#bg').onclick = () => side(!$('#sd').classList.contains('on')); $('#sc').onclick = () => side(false); $('#sd').onclick = e => { if (e.target.closest('a')) side(false); };
  $('#lo').onclick = () => signOut();
}
const routes = [[/^#\/?$/, dash], [/^#\/quotations$/, quotes], [/^#\/quotations\/(\d+)$/, quote], [/^#\/invoices$/, invoices], [/^#\/products$/, products], [/^#\/products\/([\w-]+)$/, product], [/^#\/inventory$/, inventory], [/^#\/customers$/, customers], [/^#\/emails$/, emails], [/^#\/settings$/, settings]];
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
const EMO = { Dashboard: '📊', Quotations: '📝', Invoices: '🧾', Products: '📦', Inventory: '🏷️', Customers: '👥', 'Email log': '✉️', Settings: '⚙️' };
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
    if (e.target.closest('#qup')) return listModal().catch(er => toast(er.message, 1));
    try {
      if (x && confirm('Delete this quotation request permanently? Any invoice for it is kept (delete it under Invoices).')) { await api('/admin/quotations/' + x.dataset.qd, { method: 'DELETE' }); d.quotations = d.quotations.filter(r => r.id != x.dataset.qd); draw(); toast('Deleted'); }
      else if (all && wipe('ALL ' + d.quotations.length + ' quotation requests (invoices are kept)')) { await api('/admin/quotations', { method: 'DELETE' }); d.quotations = []; draw(); toast('All quotations deleted'); }
    } catch (er) { toast(er.message, 1); }
    const b = e.target.closest('#tb button'); if (b) { st = b.dataset.s; $$('#tb button').forEach(x => x.classList.toggle('on', x === b)); draw(); } };
  $('#mn').oninput = e => { if (e.target.id === 'qs') { q = e.target.value.toLowerCase(); draw(); } }; draw();
}
let Q, INV;
async function quote(id) {
  const d = await api('/admin/quotations/' + id); S.cur = d.currency; Q = d.quotation; INV = d.invoice; FM = d.file; const lock = !!INV;
  if (!S.prods) S.prods = (await api('/admin/products')).products;
  const v = k => esc(Q[k] || ''), dis = lock ? 'disabled' : '';
  $('#mn').innerHTML = `<div class="ph"><a href="#/quotations">← Back</a><h1>${esc(Q.no)}</h1><span class="chip ${Q.status}">${ST[Q.status]}</span><span class="sp"></span><span class="mu sm">${dt(Q.created)}</span></div>
${INV ? `<div class="msg ok">Paid and invoiced: <b>${esc(INV.no)}</b> · ${fmt(INV.total)} · ${INV.sent_at ? 'emailed ' + dt(INV.sent_at) : 'not emailed yet'} · <a href="#/invoices">Open invoices</a></div>` : ''}
<div class="card"><div class="row" style="margin-bottom:12px"><h2>Customer</h2><span class="sp"></span><a class="btn s o" target="_blank" rel="noopener" href="https://wa.me/${waNum(Q.phone)}">WhatsApp</a><a class="btn s o" href="tel:${esc(Q.phone)}">Call</a><a class="btn s o" href="mailto:${esc(Q.email)}">Email</a></div>
<div class="grid2"><label class="f">Name<input id="c_name" value="${v('name')}"></label><label class="f">Phone / WhatsApp<input id="c_phone" value="${v('phone')}"></label><label class="f">Email (invoice is sent here)<input id="c_email" type="email" value="${v('email')}"></label><label class="f">Organisation<input id="c_org" value="${v('org')}"></label><label class="f">Location<input id="c_location" value="${v('location')}"></label></div>
<p class="sm mu" style="margin:0">${esc(Q.type || '')} · ${esc(Q.delivery || '')} · Installation: ${esc(Q.install || '-')}</p>${Q.notes ? `<p style="background:var(--bg);border-radius:10px;padding:10px 12px;margin:10px 0 0"><b class="sm mu">Customer notes</b><br>${esc(Q.notes)}</p>` : ''}</div>
<div class="card"><div class="row"><h2>Quotation document</h2><span class="sp"></span><button class="btn s o" id="qv">📄 View / Print</button><button class="btn s g" id="qe">✉️ Email to client</button><button class="btn s wa" id="qw">🟢 WhatsApp</button><button class="btn s o" id="qdup">📑 Duplicate</button></div>${FM ? `<p class="sm" style="margin:10px 0 0">📎 Client file: <b>${esc(FM.name)}</b> <button class="btn s o" id="qfd">Download</button> ${lock ? '' : '<button class="btn s" id="qfr">🔍 Read items from file</button>'}</p>` : ''}</div>
<div class="card"><div class="row" style="margin-bottom:4px"><h2>Equipment</h2><span class="sp"></span>${lock ? '' : '<button class="btn s o" id="tall">Tick all</button>'}</div><p class="sm mu" style="margin:0 0 6px">${lock ? 'These items were invoiced.' : 'Tick the items the customer has bought, check the prices, then mark as paid.'}</p><div id="items"></div>
${lock ? '' : `<div class="row" style="margin-top:12px"><select id="addp" style="flex:1;min-width:180px"><option value="">+ Add item from products…</option>${S.prods.map(p => `<option value="${esc(p.id)}">${esc(p.name)}${p.price ? ' (' + Math.round(p.price).toLocaleString() + ')' : ''}</option>`).join('')}</select><button class="btn s o" id="addc">Custom line</button></div>`}
<div class="grid2" style="margin-top:16px"><label class="f">Discount (${S.cur})<input id="disc" type="number" min="0" step="any" value="${Q.discount || ''}" placeholder="0" ${dis}></label><label class="f">VAT %<input id="vat" type="number" min="0" max="100" step="any" value="${Q.vat_rate}" ${dis}></label></div><div class="tt" id="tt"></div></div>
<div class="card"><label class="f">Internal note (not shown to the customer)<textarea id="c_note" rows="2">${v('admin_note')}</textarea></label><div class="row">${lock ? '' : `<label class="f" style="margin:0">Status<select id="c_status" style="width:auto"><option value="new">New</option><option value="in_progress">In progress</option><option value="cancelled">Cancelled</option></select></label>`}<span class="sp"></span><button class="btn o" id="sv">Save changes</button>${lock ? '' : '<button class="btn g" id="pay">🧾 Make invoice (client has paid)</button>'}</div><p class="sm mu" style="margin:12px 0 0"><button class="btn s d" id="del">Delete request</button></p></div>`;
  if (!lock) $('#c_status').value = Q.status;
  drawItems();
  const mn = $('#mn');
  mn.oninput = e => {
    const it = e.target.closest('.it');
    if (it) { const i = Q.items[+it.dataset.n], f = e.target.dataset.f; if (f === 'bought') i.bought = e.target.checked; else if (f === 'name') i.name = e.target.value; else if (f === 'qty') i.qty = Math.max(1, parseInt(e.target.value) || 1); else i.price = Math.max(0, +e.target.value || 0); it.classList.toggle('off', !i.bought); $('.lt', it).textContent = fmt(i.qty * i.price); }
    totalsUI();
  };
  mn.onchange = e => { if (e.target.id === 'addp' && e.target.value) { const p = S.prods.find(x => x.id === e.target.value); Q.items.push({ pid: p.id, name: p.name, qty: 1, price: p.price || 0, bought: true }); e.target.value = ''; drawItems(); } };
  mn.onclick = e => {
    const t = e.target;
    if (t.closest('[data-del]')) { Q.items.splice(+t.closest('.it').dataset.n, 1); drawItems(); }
    else if (t.id === 'tall') { Q.items.forEach(i => i.bought = true); drawItems(); }
    else if (t.id === 'addc') { Q.items.push({ pid: '', name: 'Custom item', qty: 1, price: 0, bought: true }); drawItems(); }
    else if (t.id === 'sv') saveQ().catch(x => toast(x.message, 1));
    else if (t.id === 'pay') payModal();
    else if (t.id === 'qv') qDoc(); else if (t.id === 'qe') qMail(); else if (t.id === 'qw') qWa(); else if (t.id === 'qdup') qDup(); else if (t.id === 'qfd') qFile(false); else if (t.id === 'qfr') qFile(true);
    else if (t.id === 'del' && confirm('Delete this quotation request permanently?' + (INV ? ' Its invoice is kept (delete it under Invoices).' : ''))) api('/admin/quotations/' + Q.id, { method: 'DELETE' }).then(() => { toast('Deleted'); location.hash = '#/quotations'; }).catch(x => toast(x.message, 1));
  };
}
function drawItems() {
  const lock = !!INV, dis = lock ? 'disabled' : '';
  $('#items').innerHTML = Q.items.map((i, n) => `<div class="it ${i.bought ? '' : 'off'}" data-n="${n}"><input type="checkbox" data-f="bought" ${i.bought ? 'checked' : ''} ${dis} aria-label="Bought"><input data-f="name" value="${esc(i.name)}" ${dis}><b class="lt">${fmt(i.qty * i.price)}</b><div class="nums"><label>Quantity<input type="number" min="1" data-f="qty" value="${i.qty}" ${dis}></label><label>Unit price (${S.cur})<input type="number" min="0" step="any" data-f="price" value="${i.price || ''}" placeholder="0" ${dis}></label>${lock ? '' : '<button class="x" data-del aria-label="Remove item">×</button>'}</div></div>`).join('') || '<div class="empty">No items</div>';
  totalsUI();
}
function calc() {
  const b = Q.items.filter(i => i.bought), sub = b.reduce((a, i) => a + i.qty * i.price, 0), disc = Math.min(Math.max(+$('#disc').value || 0, 0), sub), rate = Math.max(0, +$('#vat').value || 0), vat = Math.round((sub - disc) * rate) / 100;
  return { n: b.length, sub, disc, rate, vat, total: sub - disc + vat };
}
function totalsUI() { const t = calc(); $('#tt').innerHTML = `<p><span class="mu">Ticked items</span><b>${t.n}</b></p><p><span class="mu">Subtotal</span><span>${fmt(t.sub)}</span></p>${t.disc ? `<p><span class="mu">Discount</span><span>- ${fmt(t.disc)}</span></p>` : ''}${t.rate ? `<p><span class="mu">VAT (${t.rate}%)</span><span>${fmt(t.vat)}</span></p>` : ''}<p class="big"><span>Total to invoice</span><span>${fmt(t.total)}</span></p>`; }
async function saveQ(quiet) {
  const g = id => $('#' + id).value;
  await api('/admin/quotations/' + Q.id, { method: 'PUT', body: { name: g('c_name'), phone: g('c_phone'), email: g('c_email'), org: g('c_org'), location: g('c_location'), admin_note: g('c_note'), status: INV ? undefined : g('c_status'), items: INV ? undefined : Q.items, discount: +g('disc') || 0, vat_rate: +g('vat') || 0 } });
  if (!quiet) toast('Saved');
}
async function payModal() {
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
      if (xd && confirm('Delete this invoice permanently? The quotation goes back to In progress.')) { await api('/admin/invoices/' + xd.dataset.idel, { method: 'DELETE' }); toast('Invoice deleted'); invoices(); }
      else if (xa && wipe('ALL ' + d.invoices.length + ' invoices and sales records')) { await api('/admin/invoices', { method: 'DELETE' }); toast('All invoices deleted'); invoices(); }
    } catch (er) { toast(er.message, 1); } return; }
    const r = e.target.closest('[data-inv]'); if (!r) return; const row = d.invoices.find(x => x.id == r.dataset.inv), h = await api(`/admin/invoices/${row.id}/html`).catch(x => toast(x.message, 1)); if (!h) return;
    const m = modal(`<div class="row" style="margin-bottom:10px"><h2>${esc(row.no)}</h2><span class="sp"></span><button class="btn s o" id="ip">🖨️ Print / PDF</button><button class="btn s g" id="ir">✉️ Email</button><button class="btn s d" id="id">🗑 Delete</button><button class="btn s wa" id="iw">🟢 WhatsApp</button><button class="btn s o" data-close>Close</button></div><iframe id="if" title="Invoice"></iframe>`, true);
    m.$('#if').srcdoc = h.html; m.$('#ip').onclick = () => { const w = m.$('#if').contentWindow; w.focus(); w.print(); };
    m.$('#iw').onclick = () => { const to = prompt('WhatsApp number to send the invoice to:', row.phone || ''); if (!to) return; const n = waNum(to); if (n.length < 9) return toast('That number does not look right.', 1); const msg = `Hello ${row.name}, thank you for your payment. 🙏\nYour invoice ${row.no} (${fmt(row.total)}) is ready.\nDownload it here: ${h.link}\n\n${S.set.settings.company}`; window.open(`https://wa.me/${n}?text=${encodeURIComponent(msg)}`, '_blank'); };
    m.$('#id').onclick = async () => { if (!confirm('Delete invoice ' + row.no + ' permanently? The quotation goes back to In progress.')) return; try { await api('/admin/invoices/' + row.id, { method: 'DELETE' }); m.close(); toast('Invoice deleted'); invoices(); } catch (er) { toast(er.message, 1); } };
    m.$('#ir').onclick = async () => { const to = prompt('Send invoice to this email:', row.email); if (!to) return; try { const x = await api(`/admin/invoices/${row.id}/resend`, { body: { email: to } }); x.mail.ok ? toast(x.mail.dev ? 'Test mode: logged, not sent' : 'Invoice emailed to ' + to) : toast('Email failed: ' + x.mail.error, 1); } catch (er) { toast(er.message, 1); } };
  };
  if (S.open) { const el = $(`[data-inv="${S.open}"]`); S.open = null; if (el) el.click(); }
}

/* ---------------- products ---------------- */
async function products() {
  const d = await api('/admin/products'); S.prods = d.products; S.cats = d.categories; let q = '', c = '', f = '', so = 'name';
  const ph = p => p.images.length > 0, pr = p => p.price > 0;
  const FL = [['', 'All products', () => true], ['nophoto', '📷 No photo', p => !ph(p)], ['noprice', '💰 No price', p => !pr(p)], ['photo_noprice', '🖼️ Has photo, no price', p => ph(p) && !pr(p)], ['price_nophoto', '🏷️ Has price, no photo', p => pr(p) && !ph(p)], ['none', '⚠️ No photo and no price', p => !ph(p) && !pr(p)], ['complete', '✅ Has photo and price', p => ph(p) && pr(p)], ['nodesc', '📝 No description', p => !(p.description || p.summary || '').trim()], ['hidden', '🙈 Hidden from website', p => !p.published], ['live', '🌐 Live on website', p => !!p.published], ['out', '❌ Out of stock', p => p.stock === 'out_of_stock'], ['order', '🚚 On order', p => p.stock === 'on_order']];
  const SO = [['name', 'Sort: A to Z'], ['name_d', 'Sort: Z to A'], ['price_a', 'Sort: price low to high'], ['price_d', 'Sort: price high to low'], ['new', 'Sort: newest first'], ['photos', 'Sort: most photos first']];
  const cmp = { name: (a, b) => a.name.localeCompare(b.name), name_d: (a, b) => b.name.localeCompare(a.name), price_a: (a, b) => (a.price > 0 ? a.price : 1e12) - (b.price > 0 ? b.price : 1e12), price_d: (a, b) => (b.price || 0) - (a.price || 0), new: (a, b) => String(b.created || '').localeCompare(String(a.created || '')), photos: (a, b) => b.images.length - a.images.length };
  $('#mn').innerHTML = head('Products', '<button class="btn s d" id="pall">🗑 Delete all</button><a class="btn" href="#/products/new">➕ Add product</a>') + `<div class="row" style="margin-bottom:10px"><input id="ps" placeholder="🔍 Search products…" style="flex:2;min-width:160px"><select id="pc" style="flex:1;min-width:140px"><option value="">All categories</option>${S.cats.map(x => `<option>${esc(x)}</option>`).join('')}</select></div><div class="row" style="margin-bottom:14px"><select id="pf" style="flex:1;min-width:170px">${FL.map(([k, l, fn]) => `<option value="${k}">${l} (${S.prods.filter(fn).length})</option>`).join('')}</select><select id="po" style="flex:1;min-width:160px">${SO.map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></div><p class="sm mu" id="pn"></p><div class="pg" id="pg"></div>`;
  const draw = () => { const fn = FL.find(x => x[0] === f)[2], l = S.prods.filter(p => (!c || p.category === c) && (!q || (p.name + p.category).toLowerCase().includes(q)) && fn(p)).sort(cmp[so]); $('#pn').textContent = l.length + ' product' + (l.length === 1 ? '' : 's'); $('#pg').innerHTML = l.map(p => `<div class="pc" data-go="#/products/${p.id}" style="cursor:pointer"><div class="im" style="${p.images[0] ? `background-image:url('${esc(src(p.images[0]))}')` : ''}">${p.images[0] ? '' : '📷 No photo yet'}</div><div class="bd"><b>${esc(p.name)}</b><span class="mu sm">${esc(p.category)}</span><span><b style="color:var(--green)">${p.price ? f0(p.price).replace(S.cur, 'KSh') : '<span class="mu">No price</span>'}</b></span><span><span class="chip ${p.published ? 'live' : 'hidden'}">${p.published ? 'Live' : 'Hidden'}</span> <span class="chip">${p.images.length} photo${p.images.length === 1 ? '' : 's'}</span>${p.stock === 'out_of_stock' ? ' <span class="chip failed">Out of stock</span>' : ''}</span><span style="margin-top:6px">${DB_('', 'data-pd', p.id, '🗑 Delete')}</span></div></div>`).join('') || '<div class="empty">No products match.</div>'; };
  $('#mn').onclick = async e => {
    const x = e.target.closest('[data-pd]'), all = e.target.closest('#pall');
    try {
      if (x && confirm('Delete this product and its photos?')) { await api('/admin/products/' + x.dataset.pd, { method: 'DELETE' }); S.prods = S.prods.filter(p => p.id !== x.dataset.pd); toast('Product deleted'); draw(); }
      else if (all && wipe('ALL ' + S.prods.length + ' products, their photos and stock counts')) { await api('/admin/products', { method: 'DELETE' }); S.prods = []; toast('All products deleted'); draw(); }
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
    if (b.id === 'vall') { if (!wipe('ALL stock counts and stock history')) return; try { await api('/admin/inventory', { method: 'DELETE' }); L.forEach(i => Object.assign(i, { tracked: false, qty: 0, low: 5 })); draw(); toast('All stock counts removed'); } catch (x) { toast(x.message, 1); } return; }
    if (b.dataset.x) { if (!confirm('Remove the stock count and history for this product?')) return; try { await api('/admin/inventory/' + b.dataset.x, { method: 'DELETE' }); Object.assign(L.find(i => i.id === b.dataset.x), { tracked: false, qty: 0, low: 5 }); draw(); toast('Stock count removed'); } catch (x) { toast(x.message, 1); } return; }
    if (b.dataset.d) { const [id, dl] = b.dataset.d.split(':'); try { await save(id, { delta: +dl, note: dl > 0 ? 'Added 1' : 'Removed 1' }); } catch (x) { toast(x.message, 1); } return; }
    if (b.dataset.e) { const it = L.find(x => x.id === b.dataset.e);
      const m = modal(`<h2>🏷️ ${esc(it.name)}</h2><div class="grid2" style="margin-top:12px"><label class="f">Quantity in stock<input id="v_q" type="number" min="0" inputmode="numeric" value="${it.qty}"></label><label class="f">Warn me when it falls to<input id="v_l" type="number" min="0" inputmode="numeric" value="${it.low}"></label></div><label class="f">Note (optional, e.g. New delivery)<input id="v_n" maxlength="120"></label><div class="row"><button class="btn" id="v_s">💾 Save</button><button class="btn o" data-close>Cancel</button></div><h3 style="margin:18px 0 6px">History</h3><div id="v_h" class="sm mu">Loading…</div>`);
      api(`/admin/inventory/${it.id}/log`).then(r => m.$('#v_h').innerHTML = r.log.length ? r.log.map(g => `<div class="row" style="padding:4px 0;border-bottom:1px solid var(--ln)"><span>${dt(g.created)}</span><span class="sp">${esc(g.note || '')}</span><b style="color:${g.delta < 0 ? 'var(--red)' : 'var(--green)'}">${g.delta > 0 ? '+' : ''}${g.delta}</b><span>= ${g.qty}</span></div>`).join('') : 'No changes recorded yet.').catch(() => m.$('#v_h').textContent = '');
      m.$('#v_s').onclick = async () => { try { await save(it.id, { qty: m.$('#v_q').value, low: m.$('#v_l').value, note: m.$('#v_n').value }); m.close(); toast('Stock updated'); } catch (x) { toast(x.message, 1); } };
    }
  };
  draw();
}
function shrink(file, max = 1600) {
  return new Promise((ok, no) => { const u = URL.createObjectURL(file), i = new Image(); i.onload = () => { const k = Math.min(1, max / Math.max(i.width, i.height)), cv = document.createElement('canvas'); cv.width = Math.round(i.width * k); cv.height = Math.round(i.height * k); const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.drawImage(i, 0, 0, cv.width, cv.height); URL.revokeObjectURL(u); ok(cv.toDataURL('image/jpeg', .85)); }; i.onerror = () => no(new Error('That file is not a usable image.')); i.src = u; });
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
    else if (t.id === 'pdel') { if (confirm('Delete this product and its photos?')) { await api('/admin/products/' + p.id, { method: 'DELETE' }); toast('Product deleted'); location.hash = '#/products'; } }
    else if (t.id === 'psv') {
      t.disabled = true;
      try { const body = { name: $('#p_name').value, category: $('#p_cat').value, price: $('#p_price').value, stock: $('#p_stock').value, summary: $('#p_sum').value, description: $('#p_desc').value, specs: lines('p_specs'), uses: lines('p_uses'), images: imgs, published: $('#p_pub').checked }; await api('/admin/products' + (isNew ? '' : '/' + p.id), { method: isNew ? 'POST' : 'PUT', body }); toast(isNew ? 'Product added' : 'Product saved'); location.hash = '#/products'; }
      catch (x) { toast(x.message, 1); t.disabled = false; }
    }
  };
}

/* ---------------- customers, emails ---------------- */
const acts = c => { const n = waNum(c.phone || ''), ok = n.length >= 9; return `<div class="acts">${ok ? `<a class="ab" href="tel:+${n}">📞 Call</a><a class="ab" href="sms:+${n}">💬 SMS</a><a class="ab wa" target="_blank" rel="noopener" href="https://wa.me/${n}">🟢 WhatsApp</a>` : ''}${c.email ? `<a class="ab" href="mailto:${esc(c.email)}">✉️ Email</a>` : ''}</div>`; };
async function customers() {
  const d = await api('/admin/customers'); S.cur = d.currency;
  $('#mn').innerHTML = head('Customers', '<button class="btn s d" id="call">🗑 Delete all</button>') + `<div class="card">${d.customers.map((c, n) => `<div class="li" style="cursor:default"><div class="main"><b>${esc(c.name)}${c.org ? ' · ' + esc(c.org) : ''}</b><span class="mu sm">${esc(c.email)} · ${esc(c.phone)}</span>${acts(c)}</div><div class="end"><b>${f0(c.paid)}</b><div class="sm mu">${c.quotes} request${c.quotes === 1 ? '' : 's'}</div><div style="margin-top:6px">${DB_('', 'data-cd', n)}</div></div></div>`).join('') || '<div class="empty">Customers appear here after their first quotation request.</div>'}</div>`;
  $('#mn').onclick = async e => {
    const x = e.target.closest('[data-cd]'), all = e.target.closest('#call');
    try {
      if (x) { const c = d.customers[+x.dataset.cd]; if (!confirm('Delete ' + c.name + ' with all their quotation requests and invoices? This cannot be undone.')) return; await api('/admin/customers?email=' + encodeURIComponent(c.email || '') + '&phone=' + encodeURIComponent(c.phone || ''), { method: 'DELETE' }); toast('Customer deleted'); customers(); }
      else if (all && wipe('ALL ' + d.customers.length + ' customers with every quotation request and invoice')) { await api('/admin/customers?all=1', { method: 'DELETE' }); toast('All customers deleted'); customers(); }
    } catch (er) { toast(er.message, 1); }
  };
}
async function emails() {
  const d = await api('/admin/emails');
  $('#mn').innerHTML = head('Email log', '<button class="btn s d" id="eall">🗑 Delete all</button>') + (S.set.mail.configured ? '' : '<div class="msg">Email sending is switched off, so messages are recorded here but not delivered.</div>') + `<div class="card">${d.emails.map(m => `<div class="li" data-em="${m.id}"><div class="main"><b>${esc(m.subject)}</b><span class="mu sm">To ${esc(m.to_addr)} · ${dt(m.created)}${m.error ? ' · ' + esc(m.error) : ''}</span></div><div class="end"><span class="chip ${m.status}">${m.status === 'dev' ? 'Test' : m.status}</span><div style="margin-top:6px">${DB_('', 'data-ed', m.id)}</div></div></div>`).join('') || '<div class="empty">No emails yet.</div>'}</div>`;
  $('#mn').onclick = async e => {
    const x = e.target.closest('[data-ed]'), all = e.target.closest('#eall');
    if (x || all) { try {
      if (x && confirm('Delete this email from the log?')) { await api('/admin/emails/' + x.dataset.ed, { method: 'DELETE' }); toast('Email deleted'); emails(); }
      else if (all && wipe('ALL ' + d.emails.length + ' emails in the log')) { await api('/admin/emails', { method: 'DELETE' }); toast('Email log cleared'); emails(); }
    } catch (er) { toast(er.message, 1); } return; }
    const r = e.target.closest('[data-em]'); if (!r) return; const h = await api('/admin/emails/' + r.dataset.em); const m = modal('<div class="row" style="margin-bottom:10px"><h2>Email preview</h2><span class="sp"></span><button class="btn s o" data-close>Close</button></div><iframe id="if" title="Email"></iframe>', true); m.$('#if').srcdoc = h.html.replace('cid:nexgen-logo', '/media/logo-round.png'); };
  if (S.open) { const el = $(`[data-em="${S.open}"]`); S.open = null; if (el) el.click(); }
}

/* ---------------- settings ---------------- */
const SF = [['company', 'Company name'], ['address', 'Address'], ['phone', 'Phone / WhatsApp'], ['email', 'Business email (reply-to)'], ['kra_pin', 'KRA PIN (shown on invoices)'], ['currency', 'Currency code (e.g. KES)'], ['vat_rate', 'Default VAT %'], ['notify_email', 'Email me when a new quotation arrives']];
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
    else if (t.dataset.rt && confirm('Remove this administrator?')) go(async () => { await api('/admin/team/' + t.dataset.rt, { method: 'DELETE' }); settings(); }, 'Removed');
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
