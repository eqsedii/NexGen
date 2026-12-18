/* Tiny dependency-free PDF writer for NexGen quotations and invoices (A4, Helvetica, embedded logo).
   Fits everything on ONE page unless the item list is long, then continues on extra pages. */
const HW = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
const BW = [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584];
const WIN = { 8217: 146, 8216: 145, 8220: 147, 8221: 148, 8211: 150, 8212: 151, 8226: 149, 8230: 133, 8364: 128 };
const code = ch => { const c = ch.charCodeAt(0); return c < 256 ? (c < 32 ? 63 : c) : (WIN[c] || 63); };
const cw = (c, b) => c >= 32 && c <= 126 ? (b ? BW : HW)[c - 32] : 556;
const width = (s, size, b) => { let w = 0; for (const ch of String(s)) w += cw(code(ch), b); return w * size / 1000; };
const hexs = s => '<' + [...String(s)].map(ch => code(ch).toString(16).padStart(2, '0')).join('') + '>';
const rgb = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255].map(x => +x.toFixed(3)).join(' '); };
const wrap = (s, size, b, max) => {
  const out = []; for (const para of String(s).split(/\r?\n/)) {
    let line = ''; for (let w of para.split(/\s+/).filter(Boolean)) {
      while (width(w, size, b) > max) { let k = w.length; while (k > 1 && width(w.slice(0, k), size, b) > max) k--; if (line) { out.push(line); line = ''; } out.push(w.slice(0, k)); w = w.slice(k); }
      const t = line ? line + ' ' + w : w; if (width(t, size, b) <= max) line = t; else { out.push(line); line = w; }
    } out.push(line);
  } return out.length ? out : [''];
};

/* Parse a flat 8-bit RGB PNG (media/logo-pdf.png) so its compressed data can be embedded as-is. */
export function pngInfo(bytes) {
  try {
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    if (dv.getUint32(0) !== 0x89504e47) return null;
    let w = 0, h = 0, ok = false, off = 8; const parts = [];
    while (off < bytes.length) {
      const len = dv.getUint32(off), type = String.fromCharCode(...bytes.subarray(off + 4, off + 8)), d = bytes.subarray(off + 8, off + 8 + len);
      if (type === 'IHDR') { w = dv.getUint32(off + 8); h = dv.getUint32(off + 12); ok = d[8] === 8 && d[9] === 2 && d[12] === 0; }
      else if (type === 'IDAT') parts.push(d);
      off += 12 + len;
    }
    if (!ok || !parts.length) return null;
    const data = new Uint8Array(parts.reduce((a, p) => a + p.length, 0)); let o = 0; for (const p of parts) { data.set(p, o); o += p.length; }
    return { w, h, data };
  } catch { return null; }
}

/* doc = { kind:'QUOTATION'|'INVOICE', no, date, name, org, location, method, ref, qno, items:[{name,qty,price}],
           subtotal, discount, vat_rate, vat, total } ; s = settings ; logo = pngInfo() result or null */
export function buildPdf(doc, s, logo) {
  const Q = doc.kind === 'QUOTATION', cur = s.currency || 'KES';
  const money = n => cur + ' ' + (Math.round((+n || 0) * 100) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const NAVY = '#081f5c', GREEN = '#2ea31b', GREY = '#5b6684', LINE = '#e6ebf5', SOFT = '#f5f8fd';
  const PW = 595.28, PH = 841.89, M = 40, CW = PW - 2 * M;
  const colQty = M + CW - 190, colUnit = M + CW - 120, colAmt = M + CW; // right edges for numbers
  const nameW = colQty - 36 - (M + 30);
  const pages = []; let cur_ = null;
  const newPage = () => { cur_ = []; pages.push(cur_); return cur_; };
  const Y = y => +(PH - y).toFixed(2);
  const T = (x, y, str, size, o = {}) => { // y = baseline from top
    const b = o.bold, w = width(str, size, b); let px = x; if (o.align === 'right') px = x - w; else if (o.align === 'center') px = x - w / 2;
    cur_.push(`BT ${rgb(o.color || '#1b2540')} rg /${b ? 'F2' : 'F1'} ${size} Tf ${px.toFixed(2)} ${Y(y)} Td ${hexs(str)} Tj ET`);
  };
  const Rc = (x, y, w, h, fill) => cur_.push(`${rgb(fill)} rg ${x.toFixed(2)} ${Y(y + h)} ${w.toFixed(2)} ${h.toFixed(2)} re f`);
  const Ln = (x1, y, x2, color, wd = 0.6) => cur_.push(`${rgb(color)} RG ${wd} w ${x1.toFixed(2)} ${Y(y)} m ${x2.toFixed(2)} ${Y(y)} l S`);

  const items = (doc.items || []).map(i => ({ ...i, tbc: Q && !(i.price > 0) }));
  const levels = [{ fs: 10, pad: 8 }, { fs: 9.5, pad: 6.5 }, { fs: 9, pad: 5 }, { fs: 8.5, pad: 3.6 }, { fs: 8, pad: 2.6 }, { fs: 7.5, pad: 1.8 }];
  const rowsAt = L => items.map(i => { const ls = wrap(i.name, L.fs, false, nameW); return { i, ls, h: ls.length * L.fs * 1.18 + L.pad * 2 }; });

  // fixed blocks
  const payLines = s.payment_info ? wrap(s.payment_info, 9, false, CW) : [], noteLines = s.invoice_note ? wrap(s.invoice_note, 9.5, false, CW) : [];
  const totRows = 1 + (doc.discount > 0 ? 1 : 0) + (doc.vat_rate > 0 ? 1 : 0) + 1;
  const HEAD = 118, INFO = 78, TH = 22, FOOT = 40;
  const totalsH = totRows * 18 + 14 + 12 + (payLines.length ? payLines.length * 12 + 14 : 0) + (noteLines.length ? noteLines.length * 13 + 14 : 0);
  const bottom = PH - M - FOOT;

  let L = null, rows;
  for (const lv of levels) { const r = rowsAt(lv); if (M + HEAD + INFO + TH + r.reduce((a, x) => a + x.h, 0) + totalsH <= bottom) { L = lv; rows = r; break; } }
  const single = !!L; if (!L) { L = levels[2]; rows = rowsAt(L); }

  const header = () => {
    if (logo) cur_.push(`q 62 0 0 63.5 ${M} ${Y(M + 64)} cm /Im1 Do Q`);
    const tx = logo ? M + 74 : M;
    T(tx, M + 18, s.company || 'NexGen Medical Supplies Limited', 15, { bold: 1, color: NAVY });
    T(tx, M + 34, s.address || '', 9, { color: GREY });
    T(tx, M + 46, [s.phone, s.email].filter(Boolean).join('  |  '), 9, { color: GREY });
    if (s.kra_pin) T(tx, M + 58, 'PIN: ' + s.kra_pin, 9, { color: GREY });
    T(PW - M, M + 22, doc.kind, 22, { bold: 1, color: NAVY, align: 'right' });
    const bw = width(Q ? 'VALID 30 DAYS' : 'PAID', 8.5, 1) + 18; Rc(PW - M - bw, M + 31, bw, 15, Q ? '#0b4fd1' : GREEN);
    T(PW - M - bw / 2, M + 41.5, Q ? 'VALID 30 DAYS' : 'PAID', 8.5, { bold: 1, color: '#ffffff', align: 'center' });
    Rc(M, M + 76, CW, 4, NAVY); Rc(M, M + 80, CW, 2, GREEN);
  };
  const tableHead = y => {
    Rc(M, y, CW, TH, NAVY); const b = y + 15, w = { bold: 1, color: '#ffffff' };
    T(M + 8, b, '#', 9, w); T(M + 30, b, 'Item', 9, w); T(colQty - 20, b, 'Qty', 9, { ...w, align: 'center' }); T(colUnit, b, 'Unit price', 9, { ...w, align: 'right' }); T(colAmt - 8, b, 'Amount', 9, { ...w, align: 'right' });
  };

  newPage(); header();
  // info block
  let y = M + HEAD - 18;
  Rc(M, y, CW, INFO - 14, SOFT);
  T(M + 12, y + 17, (Q ? 'Prepared for' : 'Billed to').toUpperCase(), 7.5, { bold: 1, color: GREY });
  T(M + 12, y + 32, doc.name || '', 12, { bold: 1, color: NAVY });
  const sub = [doc.org, doc.location].filter(Boolean).join(' - '); if (sub) T(M + 12, y + 46, sub, 9.5, { color: GREY });
  const rx = M + CW - 12;
  T(rx, y + 17, (Q ? 'Quotation no: ' : 'Invoice no: ') + doc.no, 9.5, { bold: 1, align: 'right' });
  T(rx, y + 31, 'Date: ' + doc.date, 9.5, { align: 'right', color: GREY });
  if (!Q) { T(rx, y + 45, 'Method: ' + (doc.method || '') + (doc.ref ? '  |  Ref: ' + doc.ref : ''), 9, { align: 'right', color: GREY }); if (doc.qno) T(rx, y + 57, 'Quotation: ' + doc.qno, 9, { align: 'right', color: GREY }); }
  y = M + HEAD + INFO - 14;
  tableHead(y); y += TH;

    for (const r of rows) {
    if (!single && y + r.h > bottom - 6) { newPage(); header(); y = M + 96; tableHead(y); y += TH; }
    const n = rows.indexOf(r) + 1, base = y + L.pad + L.fs * 0.95;
    r.ls.forEach((ln, k) => T(M + 30, base + k * L.fs * 1.18, ln, L.fs, {}));
    T(M + 8, base, String(n), L.fs, { color: GREY }); T(colQty - 20, base, String(r.i.qty), L.fs, { align: 'center' });
    T(colUnit, base, r.i.tbc ? 'TBC' : money(r.i.price), L.fs, { align: 'right' }); T(colAmt - 8, base, r.i.tbc ? '-' : money(r.i.qty * r.i.price), L.fs, { align: 'right', bold: 1 });
    y += r.h; Ln(M, y, M + CW, LINE);
  }
  // totals (keep together; move to a new page if they do not fit)
  if (y + totalsH > bottom) { newPage(); header(); y = M + 100; }
  y += 8;
  const trow = (a, b, big) => { y += big ? 22 : 18; const sz = big ? 13 : 10, o = big ? { bold: 1, color: NAVY } : { color: GREY }; T(big ? colAmt - 8 - width(b, 13, 1) - 14 : colUnit + 4, y - 4, a, sz, { ...o, align: 'right' }); T(colAmt - 8, y - 4, b, sz, { ...o, align: 'right', bold: big ? 1 : 0, color: big ? NAVY : '#1b2540' }); };
  trow('Subtotal', money(doc.subtotal)); if (doc.discount > 0) trow('Discount', '- ' + money(doc.discount)); if (doc.vat_rate > 0) trow('VAT (' + doc.vat_rate + '%)', money(doc.vat));
  Ln(colUnit - 70, y + 4, M + CW, NAVY, 1); trow(Q ? 'Total' : 'Total paid', money(doc.total), 1);
  y += 14;
  if (payLines.length) { payLines.forEach((ln, k) => T(M, y + 12 + k * 12, ln, 9, { color: GREY })); y += payLines.length * 12 + 14; }
  if (noteLines.length) { noteLines.forEach((ln, k) => T(M, y + 12 + k * 13, ln, 9.5, { color: GREY })); y += noteLines.length * 13 + 14; }
  if (Q) T(M, y + 14, 'This quotation is valid for 30 days. Items marked TBC will be priced on confirmation.', 8.5, { color: GREY });

  // footer + page numbers
  pages.forEach((p, k) => { cur_ = p; Ln(M, PH - M - 22, M + CW, LINE); T(M, PH - M - 10, (s.company || '') + (s.address ? ' - ' + s.address : ''), 8, { color: GREY }); T(PW - M, PH - M - 10, 'Page ' + (k + 1) + ' of ' + pages.length, 8, { color: GREY, align: 'right' }); });

  // assemble the PDF file
  const enc = new TextEncoder(), chunks = []; let len = 0; const offs = [];
  const put = d => { const b = typeof d === 'string' ? enc.encode(d) : d; chunks.push(b); len += b.length; };
  const obj = (n, body) => { offs[n] = len; put(`${n} 0 obj\n`); put(body); put('\nendobj\n'); };
  const nP = pages.length, firstPage = 6, imgObj = firstPage + nP * 2;
  put('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n');
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, `<< /Type /Pages /Count ${nP} /Kids [${pages.map((_, k) => `${firstPage + k * 2} 0 R`).join(' ')}] >>`);
  obj(3, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  obj(4, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  obj(5, `<< /Title ${hexs(doc.kind + ' ' + doc.no)} /Producer (NexGen) >>`);
  pages.forEach((p, k) => {
    const pn = firstPage + k * 2, stream = p.join('\n');
    obj(pn, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Contents ${pn + 1} 0 R /Resources << /Font << /F1 3 0 R /F2 4 0 R >>${logo ? ' /XObject << /Im1 ' + imgObj + ' 0 R >>' : ''} >> >>`);
    const sb = enc.encode(stream); offs[pn + 1] = len; put(`${pn + 1} 0 obj\n<< /Length ${sb.length} >>\nstream\n`); put(sb); put('\nendstream\nendobj\n');
  });
  if (logo) { offs[imgObj] = len; put(`${imgObj} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${logo.w} /Height ${logo.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /FlateDecode /DecodeParms << /Predictor 15 /Colors 3 /BitsPerComponent 8 /Columns ${logo.w} >> /Length ${logo.data.length} >>\nstream\n`); put(logo.data); put('\nendstream\nendobj\n'); }
  const total = (logo ? imgObj : imgObj - 1) + 1, xref = len;
  put(`xref\n0 ${total}\n0000000000 65535 f \n`); for (let n = 1; n < total; n++) put(String(offs[n]).padStart(10, '0') + ' 00000 n \n');
  put(`trailer\n<< /Size ${total} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${xref}\n%%EOF`);
  const out = new Uint8Array(len); let o = 0; for (const c of chunks) { out.set(c, o); o += c.length; } return out;
}
