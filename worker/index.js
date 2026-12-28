/* NexGen Admin Management System - Cloudflare Worker (API) + D1 database.
   The website and /admin pages are served as static assets by the same Worker (see wrangler.jsonc). */
import SEED from './seed.json';
import { buildPdf, pngInfo } from './pdf.js';
let E = {}, DB, ASSETS, KEY = '', FROM = '';
const norm = a => a.map(v => v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v);
const q = async (s, ...a) => (await DB.prepare(s).bind(...norm(a)).all()).results;
const q1 = async (s, ...a) => await DB.prepare(s).bind(...norm(a)).first();
const run = async (s, ...a) => { const r = await DB.prepare(s).bind(...norm(a)).run(); return { lastInsertRowid: r.meta.last_row_id, changes: r.meta.changes }; };
let LOGO;
const logo = async () => { if (LOGO === undefined) { try { const r = await ASSETS.fetch('https://assets.local/media/logo-email.png'); if (!r.ok) throw 0; const b = new Uint8Array(await r.arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); LOGO = btoa(s); } catch { LOGO = ''; } } return LOGO; };

/* ---------- database (tables are created automatically on first use) ---------- */
const SCHEMA = [
  'create table if not exists admins(id integer primary key,email text unique,pass text,created text)',
  'create table if not exists sessions(token text primary key,admin integer,exp integer)',
  'create table if not exists resets(email text primary key,code text,exp integer,tries integer default 0)',
  "create table if not exists products(id text primary key,name text,category text,summary text default '',description text default '',specs text default '[]',uses text default '[]',price real,stock text default 'in_stock',images text default '[]',published integer default 1,created text,updated text)",
  "create table if not exists quotations(id integer primary key,no text unique,created text,status text default 'new',name text,phone text,email text,org text,type text,location text,delivery text,install text,notes text,items text,discount real default 0,vat_rate real default 0,admin_note text default '',invoice_id integer)",
  "create table if not exists invoices(id integer primary key,no text unique,qid integer,qno text,created text,pay_date text,method text,ref text,name text,email text,phone text,org text,location text,items text,subtotal real,discount real,vat_rate real,vat real,total real,sent_at text,status text default 'paid')",
  'create table if not exists emails(id integer primary key,created text,to_addr text,subject text,kind text,status text,error text,html text)',
  'create table if not exists settings(k text primary key,v text)',
  "create table if not exists customers(id integer primary key,name text,phone text default '',email text default '',org text default '',location text default '',notes text default '',created text,updated text)",
  'create table if not exists qfiles(qid integer primary key,name text,type text,data text)',
  'create table if not exists hits(k text,t integer)',
  'create index if not exists hits_k on hits(k,t)',
  'create table if not exists files(id text primary key,type text,data text,created text)',
  'create table if not exists inventory(pid text primary key,qty integer default 0,low integer default 5,updated text)',
  'create table if not exists stock_log(id integer primary key,pid text,delta integer,qty integer,note text,created text)',
  'create index if not exists stock_log_p on stock_log(pid,id)'
];
let ready;
const init = () => ready || (ready = (async () => {
  await DB.batch(SCHEMA.map(s => DB.prepare(s)));
  try { await DB.prepare("alter table quotations add column source text default 'website'").run(); } catch {}
  await DB.prepare("delete from settings where k='email'").run();
  const seeded = await q1("select 1 x from settings where k='seeded'");
  if (!seeded && !(await q1('select count(*) c from products')).c) {
    const ins = 'insert into products(id,name,category,summary,description,specs,uses,price,images,created,updated) values(?,?,?,?,?,?,?,?,?,?,?)', t = new Date().toISOString();
    for (let i = 0; i < SEED.length; i += 25) await DB.batch(SEED.slice(i, i + 25).map(p => DB.prepare(ins).bind(...norm([p.id, p.name, p.category, p.summary, p.description, JSON.stringify(p.specs), JSON.stringify(p.uses), p.price, JSON.stringify(p.images), t, t]))));
  }
  await DB.prepare("insert or ignore into settings values('seeded','1')").run();
  // Optional upgrade for sizes/types. It must never stop the site or admin from loading.
  try {
    if (!(await q1("select 1 x from settings where k='variants_v1'"))) {
      for (const c of ["sub text default ''", "optlabel text default ''", "variants text default '[]'"]) { try { await DB.prepare('alter table products add column ' + c).run(); } catch {} }
      await groupVariants();
      await run("insert or ignore into settings values('variants_v1','1')");
    }
  } catch (e) { console.log('sizes upgrade will retry:', e.message); }
  try {
    if (!(await q1("select 1 x from settings where k='custom_v1'"))) {
      try { await DB.prepare('alter table products add column custom integer default 0').run(); } catch {}
      // earlier custom items: hidden, not part of the starting catalogue, and used in a quotation
      const seed = new Set(SEED.map(p => p.id)), used = new Set((await q('select items from quotations')).flatMap(r => JSON.parse(r.items || '[]').map(i => i.pid)));
      const ids = (await q('select id from products where published=0')).map(r => r.id).filter(id => !seed.has(id) && used.has(id)).slice(0, 30);
      if (ids.length) await run(`update products set custom=1 where id in (${ids.map(() => '?').join(',')})`, ...ids);
      await run("insert or ignore into settings values('custom_v1','1')");
    }
  } catch (e) { console.log('custom upgrade will retry:', e.message); }
})().catch(e => { ready = null; throw e; }));

/* One-time tidy-up: listings that differ only by size/type become one listing with options. Old ones are hidden, not deleted. */
async function groupVariants() {
  const groups = [['Blood collection tubes', 'Vacutainer blood collection tubes', 'Type', [['edta-vacutainer', 'EDTA'], ['vacutainer-plain', 'Plain'], ['vacutainer-gel', 'Gel']]],
    ['Centrifuges', 'Laboratory centrifuge', 'Size', [['centrifuge-6', '6 tubes'], ['centrifuge-12', '12 tubes']]],
    ['Micropipette tips', 'Micropipette tips', 'Type', [['micropipette-tips-yellow', 'Yellow'], ['micropipette-tips-blue', 'Blue']]]];
  for (const [subc, name, label, list] of groups) {
    const rows = []; for (const [id, n] of list) { const r = await q1('select * from products where id=? and published=1', id); if (r) rows.push({ r, n }); }
    if (rows.length !== list.length) continue;
    const imgs = [...new Set(rows.flatMap(x => JSON.parse(x.r.images)))].slice(0, 12), v = rows.map(x => ({ n: x.n, p: x.r.price }));
    await run('update products set name=?,sub=?,optlabel=?,variants=?,images=?,price=? where id=?', name, subc, label, JSON.stringify(v), JSON.stringify(imgs), minP(v), rows[0].r.id);
    for (const x of rows.slice(1)) await run("update products set published=0,sub=?,images='[]' where id=?", subc, x.r.id);
  }
  for (const [subc, ids] of [['Hospital beds', ['single-crank-bed', 'two-crank-bed', 'three-crank-bed']], ['Needs sizes', ['surgical-gloves', 'crutches', 'sanitary-bin']]]) for (const id of ids) await run("update products set sub=? where id=? and coalesce(sub,'')=''", subc, id);
}
const minP = v => { const a = v.map(x => x.p).filter(x => x > 0); return a.length ? Math.min(...a) : null; };
const BIZ_EMAIL = 'business@nexgenmedicalsuppliesltd.co.ke';
const DEF = { company: 'NexGen Medical Supplies Limited', address: 'Gaberone Plaza, 6th Floor, Room 6, Nairobi CBD', phone: '0798 696 156', email: BIZ_EMAIL, currency: 'KES', website: 'nexgenmedicalsuppliesltd.co.ke', quote_terms: 'Quotation valid for 30 days. Items marked TBC will be priced on confirmation.\nDelivery across Kenya, or collection from our Nairobi CBD office.\nInstallation and commissioning available for most equipment.\nPayment arrangements are confirmed with you directly.', vat_rate: '16', kra_pin: '', payment_info: '', invoice_note: 'Thank you for choosing NexGen Medical Supplies Limited. Advancing Healthcare Every Day.', notify_email: '' };
const S = async () => { const o = { ...DEF }; for (const r of (await q('select k,v from settings'))) if (r.k !== 'inv_secret' && r.k !== 'seeded') o[r.k] = r.v; o.email = BIZ_EMAIL; return o; };
const SITE = () => (E.PUBLIC_URL || 'https://nexgenmedicalsuppliesltd.co.ke').replace(/\/$/, '');

/* ---------- helpers ---------- */
class HE extends Error { constructor(c, m) { super(m); this.c = c; } }
const now = () => new Date().toISOString(), today = () => now().slice(0, 10);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const r2 = n => Math.round((+n || 0) * 100) / 100;
const money = (n, c) => c + ' ' + r2(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const rnd = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const sha = async s => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
const pbk = async (p, salt) => hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' }, await crypto.subtle.importKey('raw', new TextEncoder().encode(p), 'PBKDF2', false, ['deriveBits']), 256));
const unhex = h => Uint8Array.from(h.match(/../g) || [], x => parseInt(x, 16));
const hashPw = async p => { const s = crypto.getRandomValues(new Uint8Array(16)); return 'p1:' + hex(s) + ':' + await pbk(p, s); };
const checkPw = async (p, h) => { try { const [v, s, k] = h.split(':'); const x = await pbk(p, unhex(s)); let d = 0; for (let i = 0; i < x.length; i++) d |= x.charCodeAt(i) ^ k.charCodeAt(i); return v === 'p1' && x.length === k.length && d === 0; } catch { return false; } };
const okEmail = e => typeof e === 'string' && e.length <= 120 && /^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/.test(e);
const cl = (v, n) => String(v ?? '').trim().slice(0, n);
const limited = async (k, max, win) => { const t = Date.now(); await run('insert into hits(k,t) values(?,?)', k, t); if (Math.random() < 0.05) await run('delete from hits where t<?', t - 36e5); return (await q1('select count(*) c from hits where k=? and t>?', k, t - win)).c > max; };
const nextNo = async (pre, tbl) => { const y = new Date().getFullYear(), m = (await q1(`select max(no) m from ${tbl} where no like ?`, `${pre}-${y}-%`)).m; return `${pre}-${y}-${String((m ? parseInt(m.split('-')[2]) : 0) + 1).padStart(4, '0')}`; };
const normItems = a => (Array.isArray(a) ? a : []).slice(0, 60).map(i => ({ pid: cl(i.pid, 80), name: cl(i.name, 200), qty: Math.max(1, Math.min(9999, parseInt(i.qty) || 1)), price: Math.max(0, r2(i.price)), bought: !!i.bought })).filter(i => i.name);
const totals = (items, discount, rate) => { const sub = items.reduce((a, i) => a + i.qty * i.price, 0), d = Math.min(Math.max(+discount || 0, 0), sub), vat = r2((sub - d) * (+rate || 0) / 100); return { subtotal: r2(sub), discount: r2(d), vat, total: r2(sub - d + vat) }; };
const FEXT = { pdf: 'application/pdf', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' };
const chkFile = f => {
  if (!f || !f.data) return null;
  const name = cl(f.name, 120).replace(/[^\w.\- ()]/g, '_'), ext = (name.split('.').pop() || '').toLowerCase(), d = String(f.data);
  if (!FEXT[ext]) throw new HE(400, 'Upload a PDF or Word (.docx) file.');
  if (!/^[A-Za-z0-9+\/=]+$/.test(d) || d.length * 0.75 > 1.45e6 || d.length < 16) throw new HE(400, 'The file is too large (max 1.4 MB) or unreadable.');
  const h = atob(d.slice(0, 12));
  if (!(ext === 'pdf' ? h.startsWith('%PDF') : h.startsWith('PK'))) throw new HE(400, 'That does not look like a valid ' + ext.toUpperCase() + ' file.');
  return { name, type: FEXT[ext], data: d };
};
const quoteView = q => { const all = JSON.parse(q.items), its = all.some(i => i.bought) ? all.filter(i => i.bought) : all, t = totals(its, q.discount, q.vat_rate); return { no: q.no, pay_date: (q.created || '').slice(0, 10), name: q.name, phone: q.phone, email: q.email, org: q.org, location: q.location, items: JSON.stringify(its), vat_rate: q.vat_rate, ...t, _quote: true }; };
const b64 = b => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };
let PLOGO;
const pdfLogo = async () => { if (PLOGO === undefined) { try { const r = await ASSETS.fetch('https://assets.local/media/logo-pdf.png'); PLOGO = r.ok ? pngInfo(new Uint8Array(await r.arrayBuffer())) : null; const m = await ASSETS.fetch('https://assets.local/media/logo-watermark.png'); if (PLOGO && m.ok) PLOGO.wm = pngInfo(new Uint8Array(await m.arrayBuffer())); } catch { PLOGO = null; } } return PLOGO; };
const docPdf = async (v, s) => buildPdf({ kind: v._quote ? 'QUOTATION' : 'INVOICE', no: v.no, date: v.pay_date, until: plus30(v.pay_date), phone: v.phone, email: v.email, name: v.name, org: v.org, location: v.location, method: v.method, ref: v.ref, qno: v.qno, items: JSON.parse(v.items), subtotal: v.subtotal, discount: v.discount, vat_rate: v.vat_rate, vat: v.vat, total: v.total }, s, await pdfLogo());
const pdfRes = (bytes, no, dl) => new Response(bytes, { headers: { ...HDR, 'Content-Type': 'application/pdf', 'Content-Disposition': `${dl ? 'attachment' : 'inline'}; filename="NexGen-${no}.pdf"`, 'Cache-Control': 'private,no-store', 'X-Robots-Tag': 'noindex' } });
const gcFiles = () => run('delete from qfiles where qid not in (select id from quotations)');
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'product';

/* ---------- email ---------- */
const plus30 = d => { const x = new Date(d + 'T00:00:00Z'); return isNaN(x) ? '' : new Date(+x + 30 * 864e5).toISOString().slice(0, 10); };
function layout(inner, s) {
  return `<!doctype html><html><body style="margin:0;background:#eef2f8;font-family:Arial,Helvetica,sans-serif;color:#1b2540"><table width="100%" cellpadding="0" cellspacing="0" style="background:#eef2f8;padding:24px 10px"><tr><td align="center"><table width="620" cellpadding="0" cellspacing="0" style="max-width:620px;width:100%;background:#ffffff;border-radius:14px;overflow:hidden">
<tr><td align="center" style="background:#ffffff;padding:20px 26px 14px"><img src="${SITE()}/media/logo-email.png" width="300" alt="NexGen Medical Supplies Ltd" style="display:block;margin:0 auto;border:0;width:300px;max-width:85%;height:auto"></td></tr>
<tr><td style="height:6px;background:#15533a"></td></tr><tr><td style="height:3px;background:#2f9e5b"></td></tr><tr><td style="padding:28px 26px;font-size:15px;line-height:1.6">${inner}</td></tr>
<tr><td style="background:#f5f8fd;padding:18px 26px;font-size:12px;color:#5b6684;line-height:1.6"><b style="color:#15533a">${esc(s.company)}</b><br>${esc(s.address)}<br>${esc(s.phone)} &middot; ${esc(s.email)}${s.kra_pin ? '<br>PIN: ' + esc(s.kra_pin) : ''}</td></tr></table></td></tr></table></body></html>`;
}
async function sendMail({ to, subject, html, kind, logHtml, attach }) {
  const id = (await run('insert into emails(created,to_addr,subject,kind,status,html) values(?,?,?,?,?,?)', now(), to, subject, kind, 'queued', logHtml || html)).lastInsertRowid;
  const set = async (st, er) => (await run('update emails set status=?,error=? where id=?', st, er || null, id));
  if (!KEY) { console.log(`[email:dev - no RESEND_API_KEY] to=${to} | ${subject}${kind === 'reset' ? ' | CODE ' + (html.match(/data-code="(\d+)"/) || [])[1] : ''}`); await set('dev'); return { ok: true, dev: true }; }
  try {
    const lg = await logo();
    const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ from: FROM, to: [to], reply_to: (await S()).email, subject, ...(lg ? { html: html.split(SITE() + '/media/logo-email.png').join('cid:nexgen-logo') } : { html }), attachments: [...(lg ? [{ filename: 'nexgen-logo.png', content: lg, content_id: 'nexgen-logo', content_type: 'image/png' }] : []), ...(attach || [])] }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.message || 'The email service could not send this message (' + r.status + ')');
    await set('sent'); return { ok: true };
  } catch (e) { await set('failed', e.message); return { ok: false, error: e.message }; }
}
function invoiceHtml(v, s) {
  const Q = !!v._quote, items = JSON.parse(v.items), c = s.currency, G = '#15533a', td = 'padding:8px 6px;border:1px solid #aebdb5;font-size:13px';
  const tbc = i => Q && !(i.price > 0), num = n => money(n, '').trim();
  const rows = items.map((i, n) => `<tr style="background:${n % 2 ? '#e8f0ec' : '#fff'}"><td align="center" style="${td}">${n + 1}</td><td style="${td}">${esc(i.name)}</td><td align="center" style="${td}">${i.qty}</td><td align="right" style="${td}">${tbc(i) ? 'TBC' : num(i.price)}</td><td align="right" style="${td}">${tbc(i) ? '-' : num(i.qty * i.price)}</td></tr>`).join('');
  const tr = (a, b, big) => `<tr><td colspan="2"></td><td colspan="2" align="right" style="${td};${big ? 'font-weight:700;background:#e8f0ec' : ''}">${a}</td><td align="right" style="${td};${big ? 'font-weight:700;background:#e8f0ec' : ''}">${b}</td></tr>`;
  const h = t => `<b style="color:${G}">${t}</b><br>`, lines = a => a.filter(Boolean).map(esc).join('<br>'), nl = t => esc(t).replace(/\n/g, '<br>');
  const meta = [[Q ? 'Quote No' : 'Invoice No', v.no], [Q ? 'Date' : 'Invoice Date', v.pay_date], Q ? ['Valid Until', plus30(v.pay_date)] : ['Payment Method', v.method], !Q && v.ref && ['Payment Ref', v.ref], !Q && v.qno && ['Reference Quote', v.qno], !Q && ['Status', 'PAID'], ['Prepared By', Q ? 'Sales Department' : 'Billing &amp; Finance Department']].filter(Boolean).map(([a, b]) => `<b>${a}:</b> ${a === 'Prepared By' ? b : esc(b || '-')}`).join('<br>');
  return layout(`<p style="margin:0 0 6px">Dear ${esc(v.name)},</p><p style="margin:0 0 18px">${Q ? 'Please find your quotation below and attached.' : 'Thank you for your payment. Your invoice is below.'}</p>
<div style="text-align:right;font-size:13px;line-height:1.7;border-bottom:1px solid #aebdb5;padding-bottom:10px"><div style="font-size:24px;font-weight:800;color:${G}">${Q ? 'QUOTATION' : 'INVOICE'}</div>${meta}</div>
<table width="100%" cellpadding="0" cellspacing="0" style="margin:14px 0;font-size:13px;line-height:1.6"><tr><td width="50%" valign="top" style="padding-right:10px">${h(Q ? 'QUOTATION FOR:' : 'BILLED TO:')}${lines([v.org, v.org ? 'Attn: ' + v.name : v.name, v.location, v.phone, v.email])}</td><td valign="top" style="padding-left:12px;border-left:1px solid #aebdb5;word-break:break-word">${h('COMPANY DETAILS:')}${lines([s.company, s.address, s.email, s.phone, s.kra_pin && 'PIN: ' + s.kra_pin, s.website])}</td></tr></table>
<table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse"><tr style="background:${G};color:#fff;font-size:12px"><th style="${td}">Item #</th><th align="left" style="${td}">Description</th><th style="${td}">Qty</th><th align="right" style="${td}">Unit Price (${c})</th><th align="right" style="${td}">Total (${c})</th></tr>${rows}
${tr('Subtotal:', money(v.subtotal, c))}${v.discount > 0 ? tr('Discount:', '- ' + money(v.discount, c)) : ''}${v.vat_rate > 0 ? tr('VAT (' + v.vat_rate + '%):', money(v.vat, c)) : ''}${tr(Q ? 'Total Amount:' : 'Total Paid:', money(v.total, c), 1)}</table>
<p style="font-size:13px;margin:18px 0 0">${Q && s.quote_terms ? h('Terms &amp; Conditions:') + nl(s.quote_terms) + '<br><br>' : ''}${s.payment_info ? h('Payment Details:') + nl(s.payment_info) : ''}</p>${Q ? '' : `<p style="font-size:13px;margin:14px 0 0">${esc(s.invoice_note)}</p>`}${v._link ? `<table cellpadding="0" cellspacing="0" style="margin:22px 0 0"><tr><td style="background:#2ea31b;border-radius:99px"><a href="${v._link}" style="display:inline-block;padding:12px 26px;color:#ffffff;font-weight:700;font-size:14px;text-decoration:none">&#11015; Download ${Q ? 'quotation' : 'invoice'} (PDF)</a></td></tr></table><p style="font-size:12px;color:#5b6684;margin:8px 0 0">The PDF is also attached to this email.</p>` : ''}`, s);
}
const mkTok = async (pre, v) => { let k = (await q1("select v from settings where k='inv_secret'")); if (!k) { k = { v: rnd(24) }; await run("insert or ignore into settings values('inv_secret',?)", k.v); k = await q1("select v from settings where k='inv_secret'"); } return (await sha(pre + ':' + v.id + ':' + v.no + ':' + k.v)).slice(0, 24); };
const invTok = v => mkTok('inv', v), qTok = v => mkTok('qt', v);
const invLink = async (v, base) => `${base}/api/invoice/${v.id}/${await invTok(v)}`;
const invPdf = async (v, base) => `${base}/api/invoice/${v.id}/${await invTok(v)}/pdf`, qPdf = async (r, base) => `${base}/api/quotation/${r.id}/${await qTok(r)}/pdf`;
const sendInvoice = async v => { v._link = await invPdf(v, SITE()); const s0 = await S(), pdf = await docPdf(v, s0); const r = await sendMail({ to: v.email, subject: `Invoice ${v.no} - NexGen Medical Supplies Limited`, html: invoiceHtml(v, s0), kind: 'invoice', attach: [{ filename: `NexGen-${v.no}.pdf`, content: b64(pdf) }] }); if (r.ok) await run('update invoices set sent_at=? where id=?', now(), v.id); return r; };


/* ---------- routes ---------- */
const routes = []; const R = (m, p, fn, admin) => routes.push({ m, re: new RegExp('^' + p.replace(/:(\w+)/g, '(?<$1>[^/]+)') + '$'), fn, admin });
const origin = req => E.PUBLIC_URL || new URL(req.url).origin;
const short = t => t.length > 150 ? t.slice(0, 150).replace(/\s+\S*$/, '') + '…' : t;
const pubProd = (r, o) => ({ id: r.id, n: r.name, c: r.category, i: JSON.parse(r.images).map(u => u.startsWith('/uploads/') ? o + u : u), d: r.summary || short(r.description), l: r.description || r.summary, s: JSON.parse(r.specs), u: JSON.parse(r.uses), p: r.price, stock: r.stock, sub: r.sub || '', ol: r.optlabel || 'Size', v: JSON.parse(r.variants || '[]') });
const qRow = r => ({ ...r, items: JSON.parse(r.items) });
const newSession = async id => { const t = rnd(32); (await run('insert into sessions values(?,?,?)', (await sha(t)), id, Date.now() + 7 * 864e5)); return t; };
const needPw = p => { if (typeof p !== 'string' || p.length < 8 || p.length > 200) throw new HE(400, 'Password must be at least 8 characters.'); };
const cleanEmail = e => { e = cl(e, 120).toLowerCase(); if (!okEmail(e)) throw new HE(400, 'Enter a valid email address.'); return e; };

R('GET', '/api/health', async () => ({ ok: true }));
R('GET', '/api/invoice/:id/:tok', async c => {
  const v = await q1('select * from invoices where id=?', c.params.id), nf = () => new Response('Invoice not found', { status: 404 });
  if (!v || (await invTok(v)) !== c.params.tok) return nf();
  const bar = `<div class="nobar" style="max-width:620px;margin:14px auto 0;text-align:center"><a href="/api/invoice/${v.id}/${c.params.tok}/pdf?dl=1" style="display:inline-block;background:#2ea31b;color:#fff;border-radius:99px;padding:12px 26px;font:700 15px Arial;text-decoration:none">&#11015; Download PDF</a></div>`;
  const page = invoiceHtml(v, await S()).replace('<html><body', '<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Invoice ' + esc(v.no) + '</title><style>@media print{.nobar{display:none!important}body{background:#fff!important}}</style></head><body').replace('<table width="100%"', bar + '<table width="100%"');
  return new Response(page, { headers: { ...HDR, 'Content-Type': 'text/html;charset=utf-8', 'Cache-Control': 'private,no-store', 'X-Robots-Tag': 'noindex' } });
});
R('GET', '/api/invoice/:id/:tok/pdf', async c => {
  const v = await q1('select * from invoices where id=?', c.params.id);
  if (!v || (await invTok(v)) !== c.params.tok) return new Response('Invoice not found', { status: 404 });
  return pdfRes(await docPdf(v, await S()), v.no, c.url.searchParams.get('dl') === '1');
});
R('GET', '/api/quotation/:id/:tok/pdf', async c => {
  const r = await q1('select * from quotations where id=?', c.params.id);
  if (!r || (await qTok(r)) !== c.params.tok) return new Response('Quotation not found', { status: 404 });
  return pdfRes(await docPdf(quoteView(r), await S()), r.no, c.url.searchParams.get('dl') === '1');
});
R('GET', '/api/products', async c => ({ products: (await q('select * from products where published=1 order by name')).map(r => pubProd(r, origin(c.req))) }));
R('POST', '/api/quotations', async c => {
  if ((await limited('q' + c.ip, 12, 3600e3))) throw new HE(429, 'Too many requests. Please try again later.');
  const b = c.body, email = cleanEmail(b.email), name = cl(b.name, 120), phone = cl(b.phone, 40);
  if (!name || !phone) throw new HE(400, 'Name and phone are required.');
  const items = (await Promise.all((Array.isArray(b.items) ? b.items : []).slice(0, 50).map(async i => { const [pid, vn] = String(i.id || '').split('::'), p = pid ? (await q1('select * from products where id=?', cl(pid, 80))) : null, qty = Math.max(1, Math.min(999, parseInt(i.qty) || 1)); if (p) return { pid: p.id, name: vn ? `${p.name} (${cl(vn, 60)})` : p.name, qty, price: (vn ? (JSON.parse(p.variants || '[]').find(x => x.n === vn) || {}).p : p.price) || 0, bought: false }; const nm = cl(i.name, 200); return nm ? { pid: '', name: nm, qty, price: 0, bought: false } : null; }))).filter(Boolean);
  const file = chkFile(b.file);
  if (!items.length && !file) throw new HE(400, 'Add at least one item or upload your list.');
  const s = (await S()), no = (await nextNo('QT', 'quotations'));
  const id = (await run('insert into quotations(no,created,name,phone,email,org,type,location,delivery,install,notes,items,vat_rate,source) values(?,?,?,?,?,?,?,?,?,?,?,?,?,?)', no, now(), name, phone, email, cl(b.org, 160), cl(b.type, 40), cl(b.location, 120), cl(b.delivery, 60), cl(b.install, 20), cl(b.notes, 1500), JSON.stringify(items), +s.vat_rate || 0, 'website')).lastInsertRowid;
  if (file) await run('insert or replace into qfiles values(?,?,?,?)', id, file.name, file.type, file.data);
  const list = items.map(i => `<li>${esc(i.name)} &times; ${i.qty}</li>`).join('') + (file ? `<li>Your uploaded list: ${esc(file.name)}</li>` : '');
  (await sendMail({ to: email, kind: 'quotation', subject: `We received your quotation request ${no}`, html: layout(`<p>Dear ${esc(name)},</p><p>Thank you for contacting NexGen Medical Supplies Limited. We have received your quotation request <b>${no}</b> for:</p><ul>${list}</ul><p>Our team will contact you shortly on ${esc(phone)} with a quotation. Your invoice will be emailed to this address once your payment is confirmed.</p>`, s) }));
  if (okEmail(s.notify_email)) (await sendMail({ to: s.notify_email, kind: 'alert', subject: `New quotation request ${no} from ${name}`, html: layout(`<p><b>${esc(name)}</b>${b.org ? ' (' + esc(cl(b.org, 160)) + ')' : ''} requested a quotation.</p><ul>${list}</ul><p>Phone: ${esc(phone)}<br>Email: ${esc(email)}</p><p>Open the Admin Management System to respond.</p>`, s) }));
  return { ok: true, no, id };
});

/* auth */
R('GET', '/api/auth/state', async () => ({ hasAdmin: (await q1('select count(*) c from admins')).c > 0, signup: E.ALLOW_SIGNUP === 'true' || (await q1('select count(*) c from admins')).c === 0, mail: !!KEY }));
R('POST', '/api/auth/signup', async c => {
  if ((await limited('su' + c.ip, 10, 3600e3))) throw new HE(429, 'Too many attempts.');
  if ((await q1('select count(*) c from admins')).c > 0 && E.ALLOW_SIGNUP !== 'true') throw new HE(403, 'Sign-up is closed. Ask an existing admin to add you.');
  const email = cleanEmail(c.body.email); needPw(c.body.password);
  const ok = (E.ADMIN_EMAILS || '').split(',').map(x => x.trim().toLowerCase()).filter(Boolean); if (ok.length && !ok.includes(email)) throw new HE(403, 'This email is not approved for admin access.');
  if ((await q1('select id from admins where email=?', email))) throw new HE(409, 'That email is already registered.');
  const id = (await run('insert into admins(email,pass,created) values(?,?,?)', email, (await hashPw(c.body.password)), now())).lastInsertRowid;
  return { token: (await newSession(id)), email };
});
R('POST', '/api/auth/login', async c => {
  const email = cl(c.body.email, 120).toLowerCase();
  if ((await limited('li' + c.ip, 15, 900e3)) || (await limited('le' + email, 8, 900e3))) throw new HE(429, 'Too many attempts. Wait 15 minutes.');
  const a = (await q1('select * from admins where email=?', email));
  if (!a || !(await checkPw(String(c.body.password || ''), a.pass))) throw new HE(401, 'Incorrect email or password.');
  return { token: (await newSession(a.id)), email };
});
R('POST', '/api/auth/logout', async c => { const t = (c.req.headers.get('authorization') || '').slice(7); if (t) (await run('delete from sessions where token=?', (await sha(t)))); return { ok: true }; });
R('POST', '/api/auth/forgot', async c => {
  const email = cl(c.body.email, 120).toLowerCase();
  if ((await limited('fp' + c.ip, 10, 3600e3)) || (await limited('fe' + email, 4, 3600e3))) throw new HE(429, 'Too many requests. Try again later.');
  if ((await q1('select id from admins where email=?', email))) {
    const code = String(100000 + crypto.getRandomValues(new Uint32Array(1))[0] % 900000);
    (await run('insert or replace into resets values(?,?,?,0)', email, (await sha(email + code)), Date.now() + 15 * 60e3));
    const inner = c2 => `<p>We received a request to reset your Admin Management System password.</p><p>Your verification code is:</p><p data-code="${c2}" style="font-size:34px;font-weight:800;letter-spacing:8px;color:#081f5c;background:#f5f8fd;border-radius:10px;padding:14px 0;text-align:center;margin:14px 0">${c2}</p><p style="color:#5b6684;font-size:13px">This code expires in 15 minutes. If you did not ask for this, ignore this email - your password stays the same.</p>`;
    await sendMail({ to: email, kind: 'reset', subject: 'Your NexGen admin password reset code', html: layout(inner(code), (await S())), logHtml: layout(inner('••••••'), (await S())) });
  }
  return { ok: true };
});
R('POST', '/api/auth/reset', async c => {
  const email = cl(c.body.email, 120).toLowerCase(), code = cl(c.body.code, 10); needPw(c.body.password);
  if ((await limited('rs' + c.ip, 20, 3600e3))) throw new HE(429, 'Too many attempts.');
  const r = (await q1('select * from resets where email=?', email)), bad = new HE(400, 'That code is wrong or has expired.');
  if (!r || r.exp < Date.now()) throw bad;
  if (r.tries >= 5) { (await run('delete from resets where email=?', email)); throw new HE(429, 'Too many wrong codes. Request a new one.'); }
  if ((await sha(email + code)) !== r.code) { (await run('update resets set tries=tries+1 where email=?', email)); throw bad; }
  const a = (await q1('select id from admins where email=?', email)); if (!a) throw bad;
  (await run('update admins set pass=? where id=?', (await hashPw(c.body.password)), a.id)); (await run('delete from resets where email=?', email)); (await run('delete from sessions where admin=?', a.id));
  return { token: (await newSession(a.id)), email };
});

/* admin: dashboard */
R('GET', '/api/admin/dashboard', async () => {
  const s = (await S()), m = today().slice(0, 7), c1 = async (w, ...a) => (await q1(`select count(*) c from quotations where ${w}`, ...a)).c;
  const months = []; for (let i = 5; i >= 0; i--) { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - i); months.push(d.toISOString().slice(0, 7)); }
  const rev = Object.fromEntries((await q('select substr(pay_date,1,7) m,sum(total) t from invoices group by 1')).map(r => [r.m, r.t]));
  const top = {}; for (const r of (await q('select items from quotations'))) for (const i of JSON.parse(r.items)) top[i.name] = (top[i.name] || 0) + i.qty;
  const mo = (await q1('select coalesce(sum(total),0) t,count(*) c from invoices where substr(pay_date,1,7)=?', m));
  return { currency: s.currency, newQ: await c1("status='new'"), openQ: await c1("status in('new','in_progress')"), totalQ: await c1('1=1'), products: (await q1('select count(*) c from products where published=1')).c, revMonth: mo.t, invMonth: mo.c, revTotal: (await q1('select coalesce(sum(total),0) t from invoices')).t, months: months.map(x => ({ m: x, t: rev[x] || 0 })), top: Object.entries(top).sort((a, b) => b[1] - a[1]).slice(0, 5), recent: (await q('select id,no,created,status,name,org,items,source from quotations order by id desc limit 6')).map(qRow) };
}, 1);

/* admin: products */
const prodIn = b => { const name = cl(b.name, 160); if (!name) throw new HE(400, 'Product name is required.'); const price = b.price === '' || b.price == null ? null : Math.max(0, r2(b.price)); const variants = (Array.isArray(b.variants) ? b.variants : []).map(x => ({ n: cl(x.n, 60).replace(/::/g, ':'), p: x.p === '' || x.p == null ? null : Math.max(0, r2(x.p)) })).filter(x => x.n).slice(0, 40); return { sub: cl(b.sub, 60), optlabel: cl(b.optlabel, 30) || 'Size', variants: JSON.stringify(variants), name, category: cl(b.category, 60) || 'General', summary: cl(b.summary, 300), description: cl(b.description, 5000), uses: JSON.stringify((Array.isArray(b.uses) ? b.uses : []).map(x => cl(x, 200)).filter(Boolean).slice(0, 12)), specs: JSON.stringify((Array.isArray(b.specs) ? b.specs : []).map(x => cl(x, 300)).filter(Boolean).slice(0, 40)), price: variants.length ? minP(variants) : price, stock: ['in_stock', 'out_of_stock', 'on_order'].includes(b.stock) ? b.stock : 'in_stock', images: JSON.stringify((Array.isArray(b.images) ? b.images : []).map(x => cl(x, 300)).filter(x => /^(\/uploads\/[\w.-]+|media\/[\w.\/-]+|https?:\/\/\S+)$/.test(x)).slice(0, 12)), published: b.published ? 1 : 0 }; };
const saveOpts = (p, id) => run('update products set sub=?,optlabel=?,variants=? where id=?', p.sub, p.optlabel, p.variants, id);
const dropFiles = async (oldJ, newJ) => { const keep = new Set(JSON.parse(newJ)); for (const u of JSON.parse(oldJ)) if (u.startsWith('/uploads/') && !keep.has(u)) await run('delete from files where id=?', u.slice(9).split('.')[0]); };
R('GET', '/api/admin/products', async () => ({ products: (await q('select * from products order by category,name')).map(r => ({ ...r, specs: JSON.parse(r.specs), uses: JSON.parse(r.uses), images: JSON.parse(r.images), variants: JSON.parse(r.variants || '[]') })), categories: [...new Set((await q('select distinct category c from products')).map(r => r.c).concat(['Imaging', 'Laboratory', 'Patient Monitoring', 'Theatre & Surgical', 'Hospital Furniture', 'Mobility Aids', 'Dental', 'Consumables']))].sort() }), 1);
R('POST', '/api/admin/products', async c => { const p = prodIn(c.body); let id = slug(p.name), n = 2; while ((await q1('select 1 from products where id=?', id))) id = slug(p.name) + '-' + n++; (await run('insert into products(id,name,category,summary,description,specs,uses,price,stock,images,published,created,updated) values(?,?,?,?,?,?,?,?,?,?,?,?,?)', id, p.name, p.category, p.summary, p.description, p.specs, p.uses, p.price, p.stock, p.images, p.published, now(), now())); await saveOpts(p, id); if (c.body.custom) await run('update products set custom=1 where id=?', id); return { id }; }, 1);
R('POST', '/api/admin/products/:id/live', async c => { await run('update products set published=?,updated=? where id=?', c.body.published ? 1 : 0, now(), c.params.id); return { ok: true }; }, 1);
R('PUT', '/api/admin/products/:id', async c => { const o = (await q1('select * from products where id=?', c.params.id)); if (!o) throw new HE(404, 'Not found'); const p = prodIn(c.body); (await run('update products set name=?,category=?,summary=?,description=?,specs=?,uses=?,price=?,stock=?,images=?,published=?,updated=? where id=?', p.name, p.category, p.summary, p.description, p.specs, p.uses, p.price, p.stock, p.images, p.published, now(), o.id)); await saveOpts(p, o.id); (await dropFiles(o.images, p.images)); return { ok: true }; }, 1);
R('DELETE', '/api/admin/products/:id', async c => { const o = (await q1('select * from products where id=?', c.params.id)); if (o) { (await run('delete from products where id=?', o.id)); (await run('delete from inventory where pid=?', o.id)); (await run('delete from stock_log where pid=?', o.id)); (await dropFiles(o.images, '[]')); } return { ok: true }; }, 1);
R('DELETE', '/api/admin/products', async () => { const n = (await run('delete from products')).changes; await run('delete from inventory'); await run('delete from stock_log'); await run("delete from files where type like 'image/%'"); return { ok: true, n }; }, 1);
R('POST', '/api/admin/upload', async c => {
  const m = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+\/=]+)$/.exec(c.body.data || ''); if (!m) throw new HE(400, 'Upload a JPG, PNG or WebP image.');
  const head = atob(m[2].slice(0, 24)), len = m[2].length * 0.75; if (len > 1.5e6 || len < 20) throw new HE(400, 'Image too large (max 1.5 MB). The admin page shrinks photos automatically; try another photo.');
  const hx = [...head.slice(0, 4)].map(ch => ch.charCodeAt(0).toString(16).padStart(2, '0')).join(''), okMagic = hx.startsWith('ffd8') || hx === '89504e47' || (hx === '52494646' && head.slice(8, 12) === 'WEBP'); if (!okMagic) throw new HE(400, 'File is not a valid image.');
  const ext = m[1] === 'jpeg' ? 'jpg' : m[1], id = rnd(10); await run('insert into files(id,type,data,created) values(?,?,?,?)', id, 'image/' + m[1], m[2], now()); return { url: '/uploads/' + id + '.' + ext };
}, 1);

/* admin: quotations */
R('GET', '/api/admin/quotations', async c => {
  const st = c.url.searchParams.get('status') || '', s = (c.url.searchParams.get('q') || '').toLowerCase();
  return { quotations: (await q('select * from quotations order by id desc')).map(qRow).filter(r => (!st || r.status === st) && (!s || (r.no + r.name + r.org + r.email + r.phone + r.items.map(i => i.name).join(' ')).toLowerCase().includes(s))).map(r => ({ ...r, est: r2(r.items.reduce((a, i) => a + i.qty * i.price, 0)) })) };
}, 1);
R('GET', '/api/admin/quotations/:id', async c => { const r = (await q1('select * from quotations where id=?', c.params.id)); if (!r) throw new HE(404, 'Not found'); return { file: await q1('select name,type from qfiles where qid=?', r.id), quotation: qRow(r), invoice: r.invoice_id ? (await q1('select id,no,total,sent_at from invoices where id=?', r.invoice_id)) : null, currency: (await S()).currency }; }, 1);
R('POST', '/api/admin/quotations', async c => {
  const b = c.body, name = cl(b.name, 120); if (!name) throw new HE(400, 'Customer name is required.');
  const email = b.email ? cleanEmail(b.email) : '', file = chkFile(b.file), s = await S(), no = await nextNo('QT', 'quotations');
  const id = (await run("insert into quotations(no,created,status,name,phone,email,org,type,location,delivery,install,notes,items,vat_rate,source) values(?,?,'in_progress',?,?,?,?,'',?,'','',?,?,?,?)", no, now(), name, cl(b.phone, 40), email, cl(b.org, 160), cl(b.location, 120), cl(b.notes, 1500), JSON.stringify(normItems(b.items)), +s.vat_rate || 0, b.source === 'upload' ? 'upload' : 'admin')).lastInsertRowid;
  if (file) await run('insert or replace into qfiles values(?,?,?,?)', id, file.name, file.type, file.data);
  return { id, no };
}, 1);
R('POST', '/api/admin/quotations/:id/duplicate', async c => {
  const r = await q1('select * from quotations where id=?', c.params.id); if (!r) throw new HE(404, 'Not found');
  const items = JSON.parse(r.items).map(i => ({ ...i, bought: true })), no = await nextNo('QT', 'quotations');
  const id = (await run("insert into quotations(no,created,status,name,phone,email,org,type,location,delivery,install,notes,items,discount,vat_rate,source) values(?,?,'in_progress',?,?,?,?,?,?,?,?,?,?,?,?,'admin')", no, now(), r.name, r.phone, r.email, r.org, r.type, r.location, r.delivery, r.install, r.notes, JSON.stringify(items), r.discount, r.vat_rate)).lastInsertRowid;
  return { id, no };
}, 1);
R('GET', '/api/admin/quotations/:id/html', async c => { const r = await q1('select * from quotations where id=?', c.params.id); if (!r) throw new HE(404, 'Not found'); const v = quoteView(r); v._link = await qPdf(r, origin(c.req)); return { html: invoiceHtml(v, await S()), link: v._link }; }, 1);
R('GET', '/api/admin/quotations/:id/pdf', async c => { const r = await q1('select * from quotations where id=?', c.params.id); if (!r) throw new HE(404, 'Not found'); return pdfRes(await docPdf(quoteView(r), await S()), r.no, true); }, 1);
R('POST', '/api/admin/quotations/:id/send', async c => {
  const r = await q1('select * from quotations where id=?', c.params.id); if (!r) throw new HE(404, 'Not found');
  let email = r.email; if (c.body.email) { email = cleanEmail(c.body.email); await run('update quotations set email=? where id=?', email, r.id); }
  if (!okEmail(email)) throw new HE(400, "Add the customer's email address first.");
  if (!JSON.parse(r.items).length) throw new HE(400, 'Add at least one item first.');
  const s0 = await S(), v = quoteView(r); v._link = await qPdf(r, SITE());
  const mail = await sendMail({ to: email, kind: 'quotation', subject: `Quotation ${r.no} - NexGen Medical Supplies Limited`, html: invoiceHtml(v, s0), attach: [{ filename: `NexGen-${r.no}.pdf`, content: b64(await docPdf(v, s0)) }] });
  if (mail.ok && r.status === 'new') await run("update quotations set status='in_progress' where id=?", r.id);
  return { mail };
}, 1);
R('GET', '/api/admin/quotations/:id/file', async c => { const f = await q1('select * from qfiles where qid=?', c.params.id); if (!f) throw new HE(404, 'No file attached.'); return f; }, 1);
R('PUT', '/api/admin/quotations/:id', async c => {
  const r = (await q1('select * from quotations where id=?', c.params.id)); if (!r) throw new HE(404, 'Not found'); const b = c.body;
  const email = b.email === undefined ? r.email : (String(b.email).trim() === '' ? '' : cleanEmail(b.email)), f = k => b[k] === undefined ? r[k] : cl(b[k], k === 'notes' || k === 'admin_note' ? 1500 : 160);
  let status = r.status; if (!r.invoice_id && ['new', 'in_progress', 'cancelled'].includes(b.status)) status = b.status;
  const items = r.invoice_id || b.items === undefined ? r.items : JSON.stringify(normItems(b.items));
  (await run('update quotations set name=?,phone=?,email=?,org=?,location=?,notes=?,admin_note=?,status=?,items=?,discount=?,vat_rate=? where id=?', f('name'), f('phone'), email, f('org'), f('location'), f('notes'), f('admin_note'), status, items, r.invoice_id ? r.discount : Math.max(0, r2(b.discount ?? r.discount)), r.invoice_id ? r.vat_rate : Math.min(100, Math.max(0, +(b.vat_rate ?? r.vat_rate) || 0)), r.id)); return { ok: true };
}, 1);
R('DELETE', '/api/admin/quotations/:id', async c => { (await run('delete from quotations where id=?', c.params.id)); await gcFiles(); return { ok: true }; }, 1);
R('DELETE', '/api/admin/quotations', async () => { const n = (await run('delete from quotations')).changes; await gcFiles(); return { ok: true, n }; }, 1);
R('POST', '/api/admin/quotations/:id/pay', async c => {
  const r = (await q1('select * from quotations where id=?', c.params.id)); if (!r) throw new HE(404, 'Not found');
  if (r.invoice_id) throw new HE(409, 'This quotation is already invoiced. Use Invoices > Resend.');
  const b = c.body, items = JSON.parse(r.items).filter(i => i.bought);
  if (!items.length) throw new HE(400, 'Tick at least one purchased item first.');
  if (items.some(i => !(i.price > 0))) throw new HE(400, 'Enter a price for every ticked item.');
  if (!okEmail(r.email)) throw new HE(400, "Add the customer's email address first.");
  const date = /^\d{4}-\d{2}-\d{2}$/.test(b.date || '') ? b.date : today(), method = cl(b.method, 40) || 'Cash', t = totals(items, r.discount, r.vat_rate), no = (await nextNo('INV', 'invoices'));
  const id = (await run('insert into invoices(no,qid,qno,created,pay_date,method,ref,name,email,phone,org,location,items,subtotal,discount,vat_rate,vat,total) values(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)', no, r.id, r.no, now(), date, method, cl(b.ref, 80), r.name, r.email, r.phone, r.org, r.location, JSON.stringify(items), t.subtotal, t.discount, r.vat_rate, t.vat, t.total)).lastInsertRowid;
  (await run("update quotations set status='paid',invoice_id=? where id=?", id, r.id));
  for (const i of items) if (i.pid) { const o = await q1('select qty from inventory where pid=?', i.pid); if (o) { const n = Math.max(0, o.qty - i.qty); await run('update inventory set qty=?,updated=? where pid=?', n, now(), i.pid); await run('insert into stock_log(pid,delta,qty,note,created) values(?,?,?,?,?)', i.pid, n - o.qty, n, 'Sold on ' + no, now()); if (!n) await run("update products set stock='out_of_stock' where id=?", i.pid); } }
  const inv = (await q1('select * from invoices where id=?', id)), mail = b.send === false ? { ok: false, skipped: true } : await sendInvoice(inv);
  return { invoice: { id, no, total: t.total }, mail };
}, 1);

/* admin: inventory */
R('GET', '/api/admin/inventory', async () => ({ items: (await q('select p.id,p.name,p.category,p.price,p.published,p.images,i.qty,i.low,i.updated from products p left join inventory i on i.pid=p.id order by p.name')).map(r => ({ id: r.id, name: r.name, category: r.category, price: r.price, published: r.published, img: JSON.parse(r.images)[0] || '', tracked: r.qty != null, qty: r.qty ?? 0, low: r.low ?? 5, updated: r.updated })) }), 1);
R('POST', '/api/admin/inventory/:id', async c => {
  const p = await q1('select id from products where id=?', c.params.id); if (!p) throw new HE(404, 'Not found');
  const o = await q1('select * from inventory where pid=?', p.id), b = c.body, cap = (n, m) => Math.max(0, Math.min(m, parseInt(n) || 0));
  let qty = o ? o.qty : 0; if (b.qty !== undefined && b.qty !== '') qty = cap(b.qty, 1e6); else if (b.delta !== undefined) qty = cap(qty + (parseInt(b.delta) || 0), 1e6);
  const low = b.low !== undefined && b.low !== '' ? cap(b.low, 1e5) : (o ? o.low : 5);
  await run('insert or replace into inventory(pid,qty,low,updated) values(?,?,?,?)', p.id, qty, low, now());
  if (!o || qty !== o.qty) await run('insert into stock_log(pid,delta,qty,note,created) values(?,?,?,?,?)', p.id, qty - (o ? o.qty : 0), qty, cl(b.note, 120), now());
  await run('update products set stock=? where id=?', qty > 0 ? 'in_stock' : 'out_of_stock', p.id);
  return { qty, low };
}, 1);
R('DELETE', '/api/admin/inventory/:id', async c => { await run('delete from inventory where pid=?', c.params.id); await run('delete from stock_log where pid=?', c.params.id); return { ok: true }; }, 1);
R('DELETE', '/api/admin/inventory', async () => { const n = (await run('delete from inventory')).changes; await run('delete from stock_log'); return { ok: true, n }; }, 1);
R('GET', '/api/admin/inventory/:id/log', async c => ({ log: await q('select delta,qty,note,created from stock_log where pid=? order by id desc limit 30', c.params.id) }), 1);

/* admin: search across everything */
R('GET', '/api/admin/search', async c => {
  const t = cl(c.url.searchParams.get('q'), 60).toLowerCase(), out = { quotes: [], invoices: [], products: [], customers: [], emails: [] };
  if (t.length < 2) return out;
  const L = '%' + t.replace(/[\\%_]/g, m => '\\' + m) + '%', E_ = " escape '\\'", co = x => `lower(coalesce(${x},''))`;
  const qm = `(${['no', 'name', 'org', 'phone', 'email', 'location', 'items', 'notes'].map(co).join("||' '||")}) like ?${E_}`;
  out.quotes = await q(`select id,no,name,org,status,created from quotations where ${qm} order by id desc limit 8`, L);
  out.invoices = await q(`select id,no,name,org,total,pay_date from invoices where (${['no', 'qno', 'name', 'org', 'email', 'phone', 'ref', 'method'].map(co).join("||' '||")}) like ?${E_} order by id desc limit 8`, L);
  out.products = (await q(`select id,name,category,price,images from products where (${['name', 'category', 'summary'].map(co).join("||' '||")}) like ?${E_} order by name limit 8`, L)).map(r => ({ id: r.id, name: r.name, category: r.category, price: r.price, img: JSON.parse(r.images)[0] || '' }));
  out.customers = await q(`select name,org,email,phone,count(*) n from quotations where (${['name', 'org', 'email', 'phone'].map(co).join("||' '||")}) like ?${E_} group by lower(coalesce(nullif(email,''),phone)) order by max(id) desc limit 6`, L);
  const have = new Set(out.customers.map(x => (x.email || x.phone || '').toLowerCase()));
  for (const x of await q(`select name,org,email,phone,0 n from customers where (${['name', 'org', 'email', 'phone'].map(co).join("||' '||")}) like ?${E_} limit 6`, L)) if (!have.has((x.email || x.phone || '').toLowerCase())) out.customers.push(x);
  out.emails = await q(`select id,subject,to_addr,created from emails where (${co('subject')}||' '||${co('to_addr')}) like ?${E_} order by id desc limit 5`, L);
  return out;
}, 1);

/* admin: invoices, customers, emails */
R('GET', '/api/admin/invoices', async () => ({ invoices: (await q('select id,no,qno,pay_date,method,name,org,email,phone,total,sent_at,status from invoices order by id desc')), currency: (await S()).currency }), 1);
R('GET', '/api/admin/invoices/:id/html', async c => { const v = (await q1('select * from invoices where id=?', c.params.id)); if (!v) throw new HE(404, 'Not found'); const link = await invPdf(v, origin(c.req)); v._link = link; return { link, html: invoiceHtml(v, (await S())).replace('cid:nexgen-logo', origin(c.req) + '/media/logo-round.png') }; }, 1);
R('GET', '/api/admin/invoices/:id/pdf', async c => { const v = await q1('select * from invoices where id=?', c.params.id); if (!v) throw new HE(404, 'Not found'); return pdfRes(await docPdf(v, await S()), v.no, true); }, 1);
R('POST', '/api/admin/invoices/:id/resend', async c => { const v = (await q1('select * from invoices where id=?', c.params.id)); if (!v) throw new HE(404, 'Not found'); if (c.body.email) { const e = cleanEmail(c.body.email); (await run('update invoices set email=? where id=?', e, v.id)); v.email = e; } return { mail: await sendInvoice(v) }; }, 1);
R('DELETE', '/api/admin/invoices/:id', async c => { await run("update quotations set invoice_id=null,status='in_progress' where invoice_id=?", c.params.id); await run('delete from invoices where id=?', c.params.id); return { ok: true }; }, 1);
R('DELETE', '/api/admin/invoices', async () => { await run("update quotations set invoice_id=null,status='in_progress' where invoice_id is not null"); return { ok: true, n: (await run('delete from invoices')).changes }; }, 1);
const dig = s => String(s || '').replace(/\D/g, '').slice(-9);
const sameC = (c, r) => !!((c.email && r.email && String(c.email).toLowerCase() === String(r.email).toLowerCase()) || (dig(c.phone).length >= 7 && dig(c.phone) === dig(r.phone)));
const custIn = b => { const name = cl(b.name, 120); if (!name) throw new HE(400, 'Customer name is required.'); return { name, phone: cl(b.phone, 40), email: b.email ? cleanEmail(b.email) : '', org: cl(b.org, 160), location: cl(b.location, 120), notes: cl(b.notes, 1000) }; };
const dupCust = async (c, selfId) => { for (const o of await q('select * from customers')) if (o.id !== selfId && sameC(c, o)) throw new HE(409, 'Another customer already has that email or phone number (' + o.name + ').'); };
const propagate = async (old, c) => {
  if (!old || (!old.email && !dig(old.phone))) return;
  for (const r of await q('select id,email,phone from quotations')) if (sameC(old, r)) await run('update quotations set name=?,phone=?,email=?,org=?,location=? where id=?', c.name, c.phone, c.email, c.org, c.location, r.id);
  for (const v of await q('select id,email,phone from invoices')) if (sameC(old, v)) await run('update invoices set phone=?,email=? where id=?', c.phone, c.email || v.email, v.id);
};
R('POST', '/api/admin/customers', async c => { const n = custIn(c.body); await dupCust(n, 0); const id = (await run('insert into customers(name,phone,email,org,location,notes,created,updated) values(?,?,?,?,?,?,?,?)', n.name, n.phone, n.email, n.org, n.location, n.notes, now(), now())).lastInsertRowid; if (c.body.match) await propagate({ email: cl(c.body.match.email, 120), phone: cl(c.body.match.phone, 40) }, n); return { id }; }, 1);
R('PUT', '/api/admin/customers/:id', async c => { const o = await q1('select * from customers where id=?', c.params.id); if (!o) throw new HE(404, 'Not found'); const n = custIn(c.body); await dupCust(n, o.id); await run('update customers set name=?,phone=?,email=?,org=?,location=?,notes=?,updated=? where id=?', n.name, n.phone, n.email, n.org, n.location, n.notes, now(), o.id); await propagate(o, n); return { ok: true }; }, 1);
R('DELETE', '/api/admin/customers', async c => {
  const u = c.url.searchParams;
  if (u.get('all') === '1') { await run('delete from customers'); await run('delete from quotations'); await run('delete from invoices'); await gcFiles(); return { ok: true }; }
  const email = cl(u.get('email'), 120).toLowerCase(), phone = cl(u.get('phone'), 40), id = parseInt(u.get('id'));
  if (id) await run('delete from customers where id=?', id);
  if (email) { await run('delete from quotations where lower(email)=?', email); await run('delete from invoices where lower(email)=?', email); }
  else if (phone) { await run("delete from quotations where phone=? and coalesce(email,'')=''", phone); await run("delete from invoices where phone=? and coalesce(email,'')=''", phone); }
  else if (!id) throw new HE(400, 'Customer not specified.');
  await gcFiles(); return { ok: true };
}, 1);
R('GET', '/api/admin/customers', async () => {
  const list = (await q('select * from customers order by id')).map(c => ({ ...c, quotes: 0, paid: 0, last: c.updated || c.created || '' })), m = new Map(), inv = await q('select email,phone,total from invoices');
  for (const r of (await q('select * from quotations order by id'))) {
    const t = list.find(c => sameC(c, r)); if (t) { t.quotes++; if (r.created > t.last) t.last = r.created; continue; }
    const k = (r.email || r.phone).toLowerCase(), o = m.get(k) || { id: null, name: '', org: '', email: '', phone: '', location: '', notes: '', quotes: 0, paid: 0, last: '' };
    Object.assign(o, { name: r.name, org: r.org || o.org, location: r.location || o.location, email: r.email, phone: r.phone, last: r.created }); o.quotes++; m.set(k, o);
  }
  for (const v of inv) { const t = list.find(c => sameC(c, v)); if (t) { t.paid += v.total; continue; } const o = m.get((v.email || '').toLowerCase()); if (o) o.paid += v.total; }
  return { customers: [...list, ...m.values()].sort((a, b) => String(b.last).localeCompare(String(a.last))), currency: (await S()).currency };
}, 1);
R('GET', '/api/admin/emails', async () => ({ emails: (await q('select id,created,to_addr,subject,kind,status,error from emails order by id desc limit 200')) }), 1);
R('DELETE', '/api/admin/emails', async () => ({ ok: true, n: (await run('delete from emails')).changes }), 1);
R('DELETE', '/api/admin/emails/:id', async c => { await run('delete from emails where id=?', c.params.id); return { ok: true }; }, 1);
R('GET', '/api/admin/emails/:id', async c => ({ html: ((await q1('select html from emails where id=?', c.params.id)) || {}).html || '' }), 1);

/* admin: settings & team */
R('GET', '/api/admin/settings', async () => ({ settings: (await S()), mail: { configured: !!KEY, from: FROM }, team: (await q('select id,email,created from admins order by id')) }), 1);
R('PUT', '/api/admin/settings', async c => { for (const k of Object.keys(DEF)) if (k !== 'email' && c.body[k] !== undefined) { const v = cl(c.body[k], ['payment_info', 'invoice_note', 'quote_terms'].includes(k) ? 1000 : 200); if (k === 'notify_email' && v && !okEmail(v)) throw new HE(400, 'Notification email is not valid.'); (await run('insert or replace into settings values(?,?)', k, v)); } return { ok: true }; }, 1);
R('POST', '/api/admin/team', async c => { const email = cleanEmail(c.body.email); needPw(c.body.password); if ((await q1('select 1 from admins where email=?', email))) throw new HE(409, 'That email is already an admin.'); (await run('insert into admins(email,pass,created) values(?,?,?)', email, (await hashPw(c.body.password)), now())); return { ok: true }; }, 1);
R('DELETE', '/api/admin/team/:id', async c => { if (+c.params.id === c.admin.id) throw new HE(400, "You can't remove yourself."); (await run('delete from sessions where admin=?', c.params.id)); (await run('delete from admins where id=?', c.params.id)); return { ok: true }; }, 1);
R('POST', '/api/admin/password', async c => { if (!(await checkPw(String(c.body.current || ''), c.admin.pass))) throw new HE(400, 'Current password is incorrect.'); needPw(c.body.password); (await run('update admins set pass=? where id=?', (await hashPw(c.body.password)), c.admin.id)); return { ok: true }; }, 1);


/* ---------- http ---------- */
const HDR = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin' };
export default {
  async fetch(req, env, ctx) {
    E = env; DB = env.DB; ASSETS = env.ASSETS; KEY = env.RESEND_API_KEY || ''; FROM = env.MAIL_FROM || 'NexGen MEDICAL SUPPLIES LIMITED <onboarding@resend.dev>';
    const url = new URL(req.url), p = decodeURIComponent(url.pathname), J = (o, s = 200, h = {}) => new Response(JSON.stringify(o), { status: s, headers: { ...HDR, 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...h } });
    if (/^\/(worker\/|wrangler\.jsonc|package(-lock)?\.json|_headers|\.)/.test(p) || /\.md$/.test(p)) return new Response('Not found', { status: 404 });
    if (!p.startsWith('/api/') && !p.startsWith('/uploads/')) return ASSETS.fetch(req);
    const cors = {}, o = req.headers.get('origin'), ORIGINS = (E.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
    if (o && (ORIGINS.includes('*') || ORIGINS.includes(o))) Object.assign(cors, { 'Access-Control-Allow-Origin': o, Vary: 'Origin', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS' });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    try {
      if (!DB) throw new HE(503, 'The system is not fully set up yet. Please contact your website administrator.');
      await init();
      if (p.startsWith('/uploads/')) {
        if (req.method !== 'GET') throw new HE(405, 'Method not allowed');
        const cache = caches.default, hit = await cache.match(req); if (hit) return hit;
        const f = await q1('select type,data from files where id=?', p.slice(9).split('.')[0]); if (!f) return new Response('Not found', { status: 404 });
        const res = new Response(Uint8Array.from(atob(f.data), ch => ch.charCodeAt(0)), { headers: { ...HDR, ...cors, 'Content-Type': f.type, 'Cache-Control': 'public,max-age=31536000,immutable', 'Cross-Origin-Resource-Policy': 'cross-origin' } });
        ctx.waitUntil(cache.put(req, res.clone())); return res;
      }
      const ip = req.headers.get('CF-Connecting-IP') || '';
      let hit = null, params; for (const r of routes) { if (r.m !== req.method) continue; const m = r.re.exec(p); if (m) { hit = r; params = m.groups || {}; break; } }
      if (!hit) throw new HE(404, 'Not found');
      let admin = null;
      if (hit.admin) { const t = (req.headers.get('authorization') || '').slice(7), s = t && await q1('select * from sessions where token=? and exp>?', await sha(t), Date.now()); admin = s && await q1('select * from admins where id=?', s.admin); if (!admin) throw new HE(401, 'Please sign in again.'); }
      let body = {};
      if (req.method !== 'GET' && req.method !== 'DELETE') { const txt = await req.text(); if (txt.length > (/\/(upload|quotations)$/.test(p) ? 2.6e6 : 1e6)) throw new HE(413, 'Request too large'); if (txt) { try { body = JSON.parse(txt); } catch { throw new HE(400, 'Bad JSON'); } if (!body || typeof body !== 'object') body = {}; } }
      const out = await hit.fn({ req, url, params, body, admin, ip, ctx }); return out instanceof Response ? out : J(out, 200, cors);
    } catch (e) {
      const code = e instanceof HE ? e.c : 500; if (code === 500) console.error(e);
      return J({ error: code === 500 ? 'Something went wrong on the server.' : e.message }, code, cors);
    }
  }
};
