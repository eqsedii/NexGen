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

/* doc = { kind, no, date, until, name, org, location, phone, email, method, ref, qno, items, subtotal, discount, vat_rate, vat, total } */
export function buildPdf(doc, s, logo) {
  const Q = doc.kind === 'QUOTATION', cur = s.currency || 'KES';
  const num = n => (Math.round((+n || 0) * 100) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const money = n => cur + ' ' + num(n);
  const G = '#15533a', DARK = '#1f2421', GREY = '#5f6b65', LINE = '#aebdb5', TINT = '#e8f0ec';
  const PW = 595.28, PH = 841.89, M = 40, CW = PW - 2 * M, R = M + CW, bottom = PH - M - 30;
  const X = [M, M + 40, R - 235, R - 195, R - 100, R], nameW = X[2] - X[1] - 14;
  const pages = []; let pg;
  const Y = y => +(PH - y).toFixed(2);
  const T = (x, y, str, size, o = {}) => { const w = width(str, size, o.bold), px = o.align === 'right' ? x - w : o.align === 'center' ? x - w / 2 : x; pg.push(`BT ${rgb(o.color || DARK)} rg /${o.bold ? 'F2' : 'F1'} ${size} Tf ${px.toFixed(2)} ${Y(y)} Td ${hexs(str)} Tj ET`); };
  const Rc = (x, y, w, h, fill) => pg.push(`${rgb(fill)} rg ${x.toFixed(2)} ${Y(y + h)} ${w.toFixed(2)} ${h.toFixed(2)} re f`);
  const Ln = (x1, y1, x2, y2, color = LINE, wd = 0.6) => pg.push(`${rgb(color)} RG ${wd} w ${x1.toFixed(2)} ${Y(y1)} m ${x2.toFixed(2)} ${Y(y2)} l S`);
  const logoW = 220, logoH = logo ? logoW * logo.h / logo.w : 0;

  const header = () => {
    pg = []; pages.push(pg);
    if (logo) pg.push(`q ${logoW} 0 0 ${logoH.toFixed(2)} ${M} ${Y(M + 8 + logoH)} cm /Im1 Do Q`); else T(M, M + 30, s.company || '', 15, { bold: 1, color: G });
    T(R, M + 18, doc.kind, 22, { bold: 1, color: G, align: 'right' });
    const meta = [[Q ? 'Quote No' : 'Invoice No', doc.no], [Q ? 'Date' : 'Invoice Date', doc.date], Q ? ['Valid Until', doc.until] : ['Payment Method', doc.method], !Q && doc.ref && ['Payment Ref', doc.ref], !Q && doc.qno && ['Reference Quote', doc.qno], !Q && ['Status', 'PAID'], ['Prepared By', Q ? 'Sales & Quotations Department' : 'Billing & Finance Department']].filter(Boolean);
    meta.forEach(([a, b], k) => { const v = String(b || '-'), y = M + 35 + k * 12; T(R, y, v, 9, { align: 'right' }); T(R - width(v, 9) - 3, y, a + ':', 9, { bold: 1, align: 'right' }); });
    const y = M + 35 + meta.length * 12; Ln(M, y, R, y); return y;
  };
  const tableHead = y => {
    Rc(M, y, CW, 22, G); const w = { bold: 1, color: '#ffffff' }, b = y + 15;
    T(M + 8, b, 'Item #', 9, w); T(X[1] + 7, b, 'Description', 9, w); T((X[2] + X[3]) / 2, b, 'Qty', 9, { ...w, align: 'center' }); T(X[4] - 7, b, `Unit Price (${cur})`, 8.5, { ...w, align: 'right' }); T(R - 7, b, `Total (${cur})`, 9, { ...w, align: 'right' });
    return y + 22;
  };

  let y = header() + 18;
  // COMPANY DETAILS starts directly under the P of "Prepared By" and may run into the right margin
  const cx = R - width(Q ? 'Sales & Quotations Department' : 'Billing & Finance Department', 9) - 3 - width('Prepared By:', 9, true);
  const block = (x, max, title, lines) => { T(x, y, title, 10, { bold: 1, color: G }); let yy = y + 14; for (const l of lines.filter(Boolean)) for (const w of wrap(l, 9, false, max)) { T(x, yy, w, 9); yy += 12; } return yy; };
  const h1 = block(M, cx - 24 - M, Q ? 'QUOTATION FOR:' : 'BILLED TO:', [doc.org, doc.org ? 'Attn: ' + doc.name : doc.name, doc.location, doc.phone, doc.email]);
  const h2 = block(cx, PW - 13 - cx, 'COMPANY DETAILS:', [s.company, s.address, 'Email: ' + s.email, 'Tel: ' + s.phone, s.kra_pin && 'PIN: ' + s.kra_pin, s.website]);
  const h = Math.max(h1, h2); Ln(cx - 12, y - 8, cx - 12, h - 6); Ln(M, h, R, h); y = tableHead(h + 10);

  (doc.items || []).forEach((i, n) => {
    const ls = wrap(i.name, 9, false, nameW), rh = ls.length * 11 + 9, tbc = Q && !(i.price > 0);
    if (y + rh > bottom) y = tableHead(header() + 12);
    if (n % 2) Rc(M, y, CW, rh, TINT);
    const b = y + 13.5;
    T((X[0] + X[1]) / 2, b, String(n + 1), 9, { align: 'center' }); ls.forEach((l, k) => T(X[1] + 7, b + k * 11, l, 9)); T((X[2] + X[3]) / 2, b, String(i.qty), 9, { align: 'center' });
    T(X[4] - 7, b, tbc ? 'TBC' : num(i.price), 9, { align: 'right' }); T(R - 7, b, tbc ? '-' : num(i.qty * i.price), 9, { align: 'right' });
    X.forEach(x => Ln(x, y, x, y + rh)); y += rh; Ln(M, y, R, y);
  });

  const tots = [['Subtotal:', money(doc.subtotal)], doc.discount > 0 && ['Discount:', '- ' + money(doc.discount)], doc.vat_rate > 0 && [`VAT (${doc.vat_rate}%):`, money(doc.vat)], [Q ? 'Total Amount:' : 'Total Paid:', money(doc.total), 1]].filter(Boolean);
  const foot = [];
  const add = (title, text) => { if (!text) return; if (title) foot.push([title, 1]); for (const l of wrap(text, 9, false, 300)) foot.push([l]); };
  add(Q ? 'Terms & Conditions:' : 'Payment Details:', Q ? s.quote_terms : s.payment_info || `Method: ${doc.method || '-'}`);
  if (Q) add('Payment Details:', s.payment_info); else add('', s.invoice_note);
  if (y + tots.length * 20 + 20 + Math.max(foot.length * 12, 60) > bottom) y = header() + 12;
  for (const [a, b, big] of tots) {
    const x = R - 235; if (big) Rc(x, y, 235, 20, TINT);
    Ln(x, y, x, y + 20); Ln(X[4], y, X[4], y + 20); Ln(R, y, R, y + 20); Ln(x, y + 20, R, y + 20);
    T(X[4] - 7, y + 13.5, a, big ? 10 : 9, { bold: big, align: 'right' }); T(R - 7, y + 13.5, b, big ? 10 : 9, { bold: big, align: 'right' }); y += 20;
  }
  y += 24;
  if (y + Math.max(foot.length * 12, 40) > bottom) y = header() + 24;
  foot.forEach(([l, b], k) => T(M, y + k * 12, l, b ? 10 : 9, { bold: b, color: b ? G : DARK }));
  Ln(R - 160, y + 26, R, y + 26, GREY); T(R - 80, y + 39, 'Authorized Signature', 9, { align: 'center' });

  pages.forEach((p, k) => { pg = p; pg.push(`q ${rgb('#c3d9cd')} RG 2 w 9 9 ${(PW - 18).toFixed(2)} ${(PH - 18).toFixed(2)} re S ${rgb('#e2ede7')} RG 0.8 w 12.5 12.5 ${(PW - 25).toFixed(2)} ${(PH - 25).toFixed(2)} re S Q`); if (logo && logo.wm) { const w = 340, h = w * logo.wm.h / logo.wm.w; pg.push(`q /GS1 gs ${w} 0 0 ${h.toFixed(2)} ${((PW - w) / 2).toFixed(2)} ${((PH - h) / 2).toFixed(2)} cm /Im2 Do Q`); } Ln(M, PH - M - 16, R, PH - M - 16, G, 0.8); T(PW / 2, PH - M - 4, [s.company, 'Advancing healthcare every day', s.website].filter(Boolean).join('  \u2022  '), 7.5, { color: G, align: 'center' }); if (pages.length > 1) T(R, PH - M + 10, `Page ${k + 1} of ${pages.length}`, 7.5, { color: GREY, align: 'right' }); });

  // assemble the PDF file
  const enc = new TextEncoder(), chunks = []; let len = 0; const offs = [];
  const put = d => { const b = typeof d === 'string' ? enc.encode(d) : d; chunks.push(b); len += b.length; };
  const obj = (n, body) => { offs[n] = len; put(`${n} 0 obj\n`); put(body); put('\nendobj\n'); };
  const nP = pages.length, firstPage = 6, imgObj = firstPage + nP * 2, wm = logo && logo.wm;
  put('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n');
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, `<< /Type /Pages /Count ${nP} /Kids [${pages.map((_, k) => `${firstPage + k * 2} 0 R`).join(' ')}] >>`);
  obj(3, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  obj(4, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  obj(5, `<< /Title ${hexs(doc.kind + ' ' + doc.no)} /Producer (NexGen) >>`);
  pages.forEach((p, k) => {
    const pn = firstPage + k * 2, stream = p.join('\n');
    obj(pn, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Contents ${pn + 1} 0 R /Resources << /Font << /F1 3 0 R /F2 4 0 R >>${logo ? ' /XObject << /Im1 ' + imgObj + ' 0 R' + (wm ? ' /Im2 ' + (imgObj + 1) + ' 0 R' : '') + ' >>' : ''}${wm ? ' /ExtGState << /GS1 << /ca 0.09 /BM /Multiply >> >>' : ''} >> >>`);
    const sb = enc.encode(stream); offs[pn + 1] = len; put(`${pn + 1} 0 obj\n<< /Length ${sb.length} >>\nstream\n`); put(sb); put('\nendstream\nendobj\n');
  });
  const image = (n, im) => { offs[n] = len; put(`${n} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${im.w} /Height ${im.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /FlateDecode /DecodeParms << /Predictor 15 /Colors 3 /BitsPerComponent 8 /Columns ${im.w} >> /Length ${im.data.length} >>\nstream\n`); put(im.data); put('\nendstream\nendobj\n'); };
  if (logo) image(imgObj, logo); if (wm) image(imgObj + 1, wm);
  const total = imgObj + (logo ? 1 : 0) + (wm ? 1 : 0), xref = len;
  put(`xref\n0 ${total}\n0000000000 65535 f \n`); for (let n = 1; n < total; n++) put(String(offs[n]).padStart(10, '0') + ' 00000 n \n');
  put(`trailer\n<< /Size ${total} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${xref}\n%%EOF`);
  const out = new Uint8Array(len); let o = 0; for (const c of chunks) { out.set(c, o); o += c.length; } return out;
}
