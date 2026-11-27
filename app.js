const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fresh = () => ({ ideas: PRESET.map(x => ({ ...x })), chosen: DEFAULT_CHOSEN, note: DEFAULT_NOTE, survey: [] });
function load() {
  try { const v = JSON.parse(localStorage.getItem(APP.key)); if (v && Array.isArray(v.ideas)) return { survey: [], note: DEFAULT_NOTE, chosen: null, ...v }; } catch (e) {}
  return fresh();
}
let S = load(), tab = 'beranda', editId = null, svIdea = null;
const save = () => { try { localStorage.setItem(APP.key, JSON.stringify(S)); } catch (e) {} };
const tot = i => i.f + i.i, qk = i => quadOf(i.f, i.i);
const badge = k => `<span class="badge-s" style="background:${QUAD[k].t};color:${QUAD[k].c}">${QUAD[k].n}</span>`;
const tops = () => { if (!S.ideas.length) return []; const m = Math.max(...S.ideas.map(tot)); return S.ideas.filter(i => tot(i) === m); };
const chosen = () => { const t = tops(); return t.find(i => i.id === S.chosen) || t[0] || null; };
const avg = () => S.ideas.length ? S.ideas.reduce((a, i) => a + tot(i), 0) / S.ideas.length : 0;
const counts = () => { const c = { utama: 0, potensi: 0, pertimbangkan: 0, tunda: 0 }; S.ideas.forEach(i => c[qk(i)]++); return c; };
const pct = n => S.ideas.length ? Math.round(n / S.ideas.length * 100) : 0;
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2200); }

/* ---------- navigasi ---------- */
function go(t) {
  tab = t;
  $$('.sec').forEach(s => s.classList.toggle('on', s.id === t));
  $$('#nav button').forEach(b => {
    const on = b.dataset.go === t;
    b.classList.toggle('on', on);
    if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  $('#tbPanel').classList.remove('open');
  window.scrollTo(0, 0);
  render();
}

/* ---------- charts ---------- */
const CH = {};
function groupBy() {
  const m = {};
  S.ideas.forEach(i => { const k = i.f + '|' + i.i; (m[k] = m[k] || { x: i.f, y: i.i, names: [], ids: [] }).names.push(i.name), m[k].ids.push(i.id); });
  return Object.values(m).map(p => ({ ...p, n: p.names.length }));
}
const quadPlugin = {
  id: 'quad',
  beforeDatasetsDraw(c) {
    const { ctx, scales: { x, y }, chartArea: a } = c, X = x.getPixelForValue(3.5), Y = y.getPixelForValue(3.5);
    const R = (x0, y0, x1, y1, col) => { ctx.fillStyle = col; ctx.fillRect(x0, y0, x1 - x0, y1 - y0); };
    ctx.save();
    R(X, a.top, a.right, Y, QUAD.utama.fill); R(a.left, a.top, X, Y, QUAD.potensi.fill);
    R(X, Y, a.right, a.bottom, QUAD.pertimbangkan.fill); R(a.left, Y, X, a.bottom, QUAD.tunda.fill);
    ctx.setLineDash([5, 4]); ctx.strokeStyle = '#9096B0'; ctx.lineWidth = 1; ctx.beginPath();
    ctx.moveTo(X, a.top); ctx.lineTo(X, a.bottom); ctx.moveTo(a.left, Y); ctx.lineTo(a.right, Y); ctx.stroke(); ctx.setLineDash([]);
    ctx.font = `700 13px ${THEME.head}`; ctx.textBaseline = 'top';
    const L = (t, px, py, al, k) => { ctx.textAlign = al; ctx.fillStyle = QUAD[k].c; ctx.fillText(t, px, py); };
    L(QUAD.potensi.n, a.left + 10, a.top + 10, 'left', 'potensi'); L(QUAD.utama.n, a.right - 10, a.top + 10, 'right', 'utama');
    ctx.textBaseline = 'bottom'; L(QUAD.tunda.n, a.left + 10, a.bottom - 10, 'left', 'tunda'); L(QUAD.pertimbangkan.n, a.right - 10, a.bottom - 10, 'right', 'pertimbangkan');
    ctx.restore();
  },
  afterDatasetsDraw(c) {
    const { ctx } = c, ch = chosen(); ctx.save();
    c.getDatasetMeta(0).data.forEach((el, k) => {
      const p = c.data.datasets[0].data[k];
      if (ch && p.ids.includes(ch.id)) {
        const r = el.options.radius;
        ctx.lineWidth = 3; ctx.strokeStyle = THEME.hl; ctx.beginPath(); ctx.arc(el.x, el.y, r + 5, 0, Math.PI * 2); ctx.stroke();
        ctx.lineWidth = 1.5; ctx.strokeStyle = THEME.ink; ctx.beginPath(); ctx.arc(el.x, el.y, r + 7, 0, Math.PI * 2); ctx.stroke();
      }
    });
    ctx.fillStyle = '#fff'; ctx.font = `800 13px ${THEME.head}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    c.getDatasetMeta(0).data.forEach((el, k) => { const p = c.data.datasets[0].data[k]; if (p.n > 1) ctx.fillText(p.n, el.x, el.y + 1); });
    ctx.restore();
  }
};
function mk(id, cfg) {
  if (CH[id]) { CH[id].destroy(); delete CH[id]; }
  const cv = document.getElementById(id); if (!cv || cv.offsetParent === null) return;
  CH[id] = new Chart(cv, cfg);
}
const tick = { color: THEME.muted, font: { family: THEME.body, size: 12 } };
const axisTitle = t => ({ display: true, text: t, color: THEME.ink, font: { family: THEME.head, weight: '700', size: 13 } });
function scatter(id, fnId) {
  const pts = groupBy();
  mk(id, {
    type: 'scatter', plugins: [quadPlugin],
    data: { datasets: [{ data: pts, backgroundColor: pts.map(p => QUAD[quadOf(p.x, p.y)].c), borderColor: '#fff', borderWidth: 2.5, pointRadius: pts.map(p => p.n > 1 ? 14 : 10), pointHoverRadius: pts.map(p => p.n > 1 ? 16 : 12) }] },
    options: {
      responsive: true, maintainAspectRatio: false, animation: { duration: 250 },
      layout: { padding: 6 },
      scales: {
        x: { min: 0.5, max: 5.5, title: axisTitle('Feasibility (1–5)'), ticks: { ...tick, stepSize: 1, callback: v => v >= 1 && v <= 5 ? v : '' }, grid: { display: false }, border: { color: THEME.line } },
        y: { min: 0.5, max: 5.5, title: axisTitle('Impact (1–5)'), ticks: { ...tick, stepSize: 1, callback: v => v >= 1 && v <= 5 ? v : '' }, grid: { display: false }, border: { color: THEME.line } }
      },
      plugins: { legend: { display: false }, tooltip: { backgroundColor: THEME.ink, titleFont: { family: THEME.head, weight: '700' }, bodyFont: { family: THEME.body }, padding: 10, cornerRadius: 8, callbacks: { title: i => `F: ${i[0].raw.x} · I: ${i[0].raw.y}`, label: i => i.raw.names.map(n => '• ' + n) } } }
    }
  });
  if (fnId && $(fnId)) $(fnId).textContent = `${S.ideas.length} ide ditampilkan pada ${pts.length} titik unik (titik bertumpuk digabung dan diberi angka jumlah ide). Lingkaran kuning menandai ide terpilih.`;
}
function bars(id) {
  const a = [...S.ideas].sort((x, y) => tot(y) - tot(x)), ch = chosen();
  mk(id, {
    type: 'bar',
    data: { labels: a.map(i => i.name), datasets: [{ data: a.map(tot), backgroundColor: a.map(i => QUAD[qk(i)].c), borderColor: a.map(i => ch && ch.id === i.id ? THEME.ink : 'transparent'), borderWidth: 2, borderRadius: 5, borderSkipped: false }] },
    options: {
      indexAxis: 'y', responsive: true, maintainAspectRatio: false, animation: { duration: 250 },
      scales: { x: { min: 0, max: 10, ticks: { ...tick, stepSize: 1 }, grid: { color: '#E8EAF4' }, border: { display: false } }, y: { grid: { display: false }, ticks: { ...tick, color: THEME.ink, font: { family: THEME.body, size: 11, weight: '600' } }, border: { color: THEME.line } } },
      plugins: { legend: { display: false }, tooltip: { backgroundColor: THEME.ink, padding: 10, cornerRadius: 8, callbacks: { label: c => `F: ${a[c.dataIndex].f} · I: ${a[c.dataIndex].i} · Total: ${tot(a[c.dataIndex])}/10` } } }
    }
  });
}
function charts() {
  if (tab === 'dashboard') scatter('sc-dash');
  if (tab === 'grafik') { scatter('sc-graf', '#fn-graf'); bars('bar-graf'); }
  if (tab === 'laporan') { scatter('sc-rep'); bars('bar-rep'); }
}

/* ---------- render per section ---------- */
function renderHome() {
  $('#crew').innerHTML = APP.members.map(m => `<li>${esc(m)}</li>`).join('');
  const ch = chosen();
  $('#homeNota').innerHTML = ch
    ? `<div class="nota-top"><span>Ide terpilih</span><span class="stamp">Prioritas</span></div><h2>${esc(ch.name)}</h2>${ch.desc ? `<p>${esc(ch.desc)}</p>` : ''}
       <dl class="nota-rows"><div><dt>Feasibility</dt><dd>${ch.f}</dd></div><div><dt>Impact</dt><dd>${ch.i}</dd></div><div class="sum"><dt>Total</dt><dd>${tot(ch)}/10</dd></div></dl>`
    : `<div class="nota-top"><span>Ide terpilih</span></div><h2>Belum ada ide</h2><p>Tambahkan ide pertama, lalu skornya akan dihitung di sini.</p><button class="btn-amber" data-go="input">Tambah ide</button>`;
}
function renderDash() {
  const c = counts(), ch = chosen(), n = S.ideas.length;
  $('#countPill').textContent = n + ' Ide Terdaftar';
  const K = (ic, bg, col, l, v, s, extra = '') => `<div class="kpi"><div class="ico" style="background:${bg};color:${col}"><i class="bi ${ic}"></i></div><div><span class="l">${l}</span>${v}${s}${extra}</div></div>`;
  $('#kpi').innerHTML =
    K('bi-lightbulb', QUAD.utama.t, QUAD.utama.c, 'Total Ide', `<div class="v">${n}</div>`, '<small>Dari brainstorming SCAMPER</small>') +
    K('bi-star-fill', QUAD.utama.t, QUAD.utama.c, 'Prioritas Utama', `<div class="v" style="color:${QUAD.utama.c}">${c.utama}</div>`, '<small>Feasibility ≥ 4 &amp; Impact ≥ 4</small>') +
    K('bi-bar-chart-fill', '#FFF3B8', '#7A5F00', 'Rata-rata Skor', `<div class="v">${avg().toFixed(1)} / 10</div>`, '<small>Skor gabungan semua ide</small>') +
    K('bi-trophy', '#FFF3B8', '#7A5F00', 'Ide Terpilih', `<div style="font-weight:700;line-height:1.25">${ch ? esc(ch.name) : '-'}</div>`, '', ch ? `<span class="badge-s mt-1" style="background:${THEME.ink};color:#fff">Skor ${tot(ch)}/10</span>` : '');
  $('#quadRow').innerHTML = Object.keys(QUAD).map(k => `<div class="qc" data-quad="${k}" role="button" tabindex="0" aria-label="Lihat ide ${QUAD[k].n} di tabel"><b><i class="bi ${QUAD[k].ic}" style="color:${QUAD[k].c}"></i> ${QUAD[k].n}</b><span style="color:${QUAD[k].c}">${c[k]} ide · ${pct(c[k])}%</span><div style="font-size:12px;color:${THEME.muted};margin-top:2px">${QUAD[k].rule}</div><div class="bar"><i style="width:${pct(c[k])}%;background:${QUAD[k].c}"></i></div></div>`).join('');
  const t = tops();
  $('#spot').innerHTML = ch ? `<div class="eyebrow"><i class="bi bi-trophy-fill"></i> Rekomendasi terbaik</div><div style="font-weight:600">Keputusan Prioritas Utama</div><h2>${esc(ch.name)}</h2>
    <div><span class="chip a">F: ${ch.f} · I: ${ch.i} · Total ${tot(ch)}/10</span><span class="chip s">SCAMPER: ${esc(ch.scamper)}</span></div>
    <p class="mb-0">Ide ini menjadi prioritas utama karena memperoleh skor tertinggi (${tot(ch)}/10) dengan Feasibility ${ch.f} dan Impact ${ch.i}.</p>
    ${t.length > 1 ? `<div class="info"><i class="bi bi-info-circle"></i> Skor seri dengan: <b>${t.filter(x => x.id !== ch.id).map(x => esc(x.name)).join(', ')}</b>. Pilihan final dapat diubah di tab Survei &amp; Pilihan.</div>` : ''}
    <button class="btn-amber" data-go="laporan">Lihat Detail &amp; Laporan</button>` : `<h2>Belum ada data ide</h2><p>Tambahkan ide di halaman Input Ide untuk melihat rekomendasi.</p><button class="btn-amber" data-go="input">Tambah ide</button>`;
}
function renderTable() {
  const q = $('#t-q').value.trim().toLowerCase(), fq = $('#t-quad').value, ft = $('#t-target').value, so = $('#t-sort').value, tp = tops().map(i => i.id);
  let a = S.ideas.filter(i => (!q || i.name.toLowerCase().includes(q)) && (!fq || qk(i) === fq) && (!ft || i.target === ft));
  const srt = { tot: (x, y) => tot(y) - tot(x), f: (x, y) => y.f - x.f, i: (x, y) => y.i - x.i, az: (x, y) => x.name.localeCompare(y.name) }[so];
  if (srt) a.sort(srt);
  $('#tbody').innerHTML = a.length ? a.map((i, k) => `<tr><td>${k + 1}</td><td><span title="${esc(i.desc)}"><b>${esc(i.name)}</b></span><span class="sc">${esc(i.scamper)}</span></td><td>${esc(i.target)}</td>
    <td class="n">${i.f}</td><td class="n">${i.i}</td><td class="n">${tot(i)}</td><td>${badge(qk(i))}</td>
    <td class="text-nowrap"><button class="mini" data-act="edit" data-id="${i.id}">Edit</button><button class="mini" data-act="del" data-id="${i.id}">Hapus</button>${tp.length > 1 && tp.includes(i.id) ? `<button class="mini pick" data-act="pick" data-id="${i.id}">Pilih</button>` : ''}</td></tr>`).join('')
    : '<tr><td colspan="8" class="text-center text-muted py-4">Tidak ada ide yang cocok. Ubah filter, atau tambahkan ide di halaman Input Ide.</td></tr>';
}
function renderPreview() {
  const f = +$('#f-f').value, i = +$('#f-i').value, k = quadOf(f, i);
  $('#preview').innerHTML = `<div class="pv"><small class="text-muted">Total Skor</small><div class="v">${f + i}/10</div>${badge(k)}<div class="small text-muted mt-2">F: ${SCALE[f]} · I: ${SCALE[i]}</div></div>`;
}
function renderSurvei() {
  const t = tops(), ch = chosen();
  $('#tie').innerHTML = !t.length ? '<p class="mb-0">Belum ada ide.</p>' : t.length > 1 ? `<p>Terdapat <b>${t.length}</b> ide dengan skor tertinggi yang seri (${tot(t[0])}/10). Pilih satu ide final:</p>
    <select id="pickSel" class="form-select mb-2" style="max-width:420px" aria-label="Pilih ide final">${t.map(i => `<option value="${i.id}" ${ch && ch.id === i.id ? 'selected' : ''}>${esc(i.name)}</option>`).join('')}</select>
    <div class="table-responsive"><table class="cmp"><tr><th></th>${t.map(i => `<td><b>${esc(i.name)}</b></td>`).join('')}</tr>
    ${[['Feasibility', i => i.f], ['Impact', i => i.i], ['Total', i => tot(i) + '/10'], ['SCAMPER', i => esc(i.scamper)], ['Target', i => esc(i.target)], ['Deskripsi', i => esc(i.desc)]].map(r => `<tr><th>${r[0]}</th>${t.map(i => `<td>${r[1](i)}</td>`).join('')}</tr>`).join('')}</table></div>`
    : `<p class="mb-0">Ide dengan skor tertinggi tunggal: <b>${esc(t[0].name)}</b> (${tot(t[0])}/10). Tidak diperlukan tie-breaker.</p>`;
  const sel = $('#pickSel'); if (sel) sel.onchange = () => { S.chosen = sel.value; save(); renderSurvei(); toast('Ide prioritas diperbarui'); };
  $('#note').value = S.note;
  if (!S.ideas.find(i => i.id === svIdea)) svIdea = S.ideas[0] ? S.ideas[0].id : null;
  $('#s-idea').innerHTML = S.ideas.map(i => `<option value="${i.id}" ${i.id === svIdea ? 'selected' : ''}>${esc(i.name)}</option>`).join('');
  const rs = S.survey.filter(r => r.ideaId === svIdea), av = rs.length ? rs.reduce((a, r) => a + r.score, 0) / rs.length : 0;
  $('#surveyList').innerHTML = rs.length ? rs.map(r => `<div class="resp"><div><b>${esc(r.name)}</b> <span class="sc">Impact ${r.score}</span><div class="text-muted">${esc(r.comment) || '—'}</div></div><button class="mini" data-act="delResp" data-id="${r.rid}">Hapus</button></div>`).join('') +
    `<div class="d-flex justify-content-between align-items-center flex-wrap gap-2 mt-3"><div>Rata-rata Impact survei: <b class="mono">${av.toFixed(2)}</b> (${rs.length} responden)</div><button class="btn-amber" data-act="applyAvg">Terapkan Rata-rata ke Skor Impact Ide</button></div>` : '<p class="text-muted mb-0">Belum ada respons untuk ide ini. Isi formulir di atas lalu pilih Tambah Respons.</p>';
}
function renderReport() {
  const c = counts(), ch = chosen(), r = [...S.ideas].sort((a, b) => tot(b) - tot(a)), now = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  $('#report').innerHTML = `<div class="kop"><h2 class="mb-1">LKPD 6 — Laporan Validasi Ide (Logika Kuadran)</h2><div>Aplikasi <b>SkalaIde</b> · Studi Kasus Sistem Pemesanan UMKM · Kelas ${APP.kelas} · ${APP.semester}</div>
    <div class="small text-muted">Anggota: ${APP.members.map(esc).join(', ')} · Dicetak: ${now}</div></div>
    <div class="rk"><div><small>Total Ide</small><div class="v mono fs-4 fw-bold">${S.ideas.length}</div></div><div><small>Prioritas Utama</small><div class="mono fs-4 fw-bold">${c.utama}</div></div><div><small>Rata-rata Skor</small><div class="mono fs-4 fw-bold">${avg().toFixed(1)} / 10</div></div><div><small>Ide Terpilih</small><div class="fw-bold">${ch ? esc(ch.name) + ' (' + tot(ch) + '/10)' : '-'}</div></div></div>
    <div class="row g-3"><div class="col-md-6"><b>Grafik Matriks Feasibility vs Impact</b><div class="cv"><canvas id="sc-rep"></canvas></div></div><div class="col-md-6"><b>Grafik Perbandingan Total Skor</b><div class="cv"><canvas id="bar-rep"></canvas></div></div></div>
    <h5 class="mt-4">Peringkat Ide</h5><div class="table-responsive"><table class="tbl"><thead><tr><th>#</th><th>Nama Ide</th><th>SCAMPER</th><th>Target</th><th>F</th><th>I</th><th>Total</th><th>Kuadran</th></tr></thead><tbody>
    ${r.map((i, k) => `<tr><td>${k + 1}</td><td>${esc(i.name)}</td><td>${esc(i.scamper)}</td><td>${esc(i.target)}</td><td class="n">${i.f}</td><td class="n">${i.i}</td><td class="n">${tot(i)}</td><td>${badge(qk(i))}</td></tr>`).join('')}</tbody></table></div>
    <div class="concl"><b>Kesimpulan Otomatis</b><p class="mb-2">${ch ? `Dari ${S.ideas.length} ide, ${c.utama} masuk kuadran Prioritas Utama (${pct(c.utama)}%), ${c.potensi} Potensi, ${c.pertimbangkan} Pertimbangkan, dan ${c.tunda} Tunda. Ide terpilih adalah <b>${esc(ch.name)}</b> dengan skor ${tot(ch)}/10 (F: ${ch.f}, I: ${ch.i}).` : 'Belum ada data.'}</p>
    <b>Catatan Pertimbangan Kelompok</b><p class="mb-0" style="white-space:pre-wrap">${esc(S.note)}</p></div>`;
}
function render() {
  if (tab === 'beranda') renderHome();
  if (tab === 'dashboard') renderDash();
  if (tab === 'tabel') renderTable();
  if (tab === 'input') renderPreview();
  if (tab === 'survei') renderSurvei();
  if (tab === 'laporan') renderReport();
  charts();
}

/* ---------- form ---------- */
function resetForm() {
  editId = null; $('#f-name').value = ''; $('#f-desc').value = ''; $('#f-f').value = 3; $('#f-i').value = 3;
  $('#formTitle').textContent = 'Tambah Ide Baru'; $('#f-cancel').classList.add('d-none'); $('#f-alert').classList.add('d-none'); renderPreview();
}
function saveIdea() {
  const name = $('#f-name').value.trim(), f = +$('#f-f').value, i = +$('#f-i').value, al = $('#f-alert');
  let err = '';
  if (!name) err = 'Nama ide wajib diisi.'; else if (!(f >= 1 && f <= 5 && i >= 1 && i <= 5)) err = 'Skor harus berupa angka 1–5.';
  if (err) { al.textContent = err; al.classList.remove('d-none'); return; }
  al.classList.add('d-none');
  const d = { name, scamper: $('#f-scamper').value, target: $('#f-target').value, desc: $('#f-desc').value.trim(), f, i };
  if (editId) { Object.assign(S.ideas.find(x => x.id === editId), d); toast('Ide berhasil diperbarui'); }
  else { S.ideas.push({ id: 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), ...d }); toast('Ide berhasil ditambahkan'); }
  save(); resetForm(); render();
}
function exportFile(name, text, type) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 500);
}

/* ---------- print ---------- */
let prevTab = null;
window.addEventListener('beforeprint', () => { prevTab = tab; tab = 'laporan'; $$('.sec').forEach(s => s.classList.toggle('on', s.id === 'laporan')); renderReport(); Object.values(CH).forEach(c => c.destroy()); scatter('sc-rep'); bars('bar-rep'); Object.values(CH).forEach(c => c.resize()); });
window.addEventListener('afterprint', () => { if (prevTab) { go(prevTab); prevTab = null; } });

/* ---------- events ---------- */
document.addEventListener('click', e => {
  const g = e.target.closest('[data-go]'); if (g) return go(g.dataset.go);
  const qd = e.target.closest('[data-quad]'); if (qd) { $('#t-quad').value = qd.dataset.quad; return go('tabel'); }
  const b = e.target.closest('[data-act]'); if (!b) return;
  const id = b.dataset.id, act = b.dataset.act;
  if (act === 'print') { go('laporan'); setTimeout(() => window.print(), 350); }
  else if (act === 'preset') { if (confirm('Muat ulang 10 data LKPD 5? Data saat ini akan diganti.')) { S = { ...fresh(), survey: S.survey }; save(); resetForm(); render(); toast('Data LKPD 5 dimuat'); } }
  else if (act === 'reset') { if (confirm('Hapus SEMUA data ide dan survei?')) { S = { ideas: [], chosen: null, note: DEFAULT_NOTE, survey: [] }; save(); render(); toast('Semua data direset'); } }
  else if (act === 'edit') { const i = S.ideas.find(x => x.id === id); editId = id; go('input'); $('#f-name').value = i.name; $('#f-scamper').value = i.scamper; $('#f-target').value = i.target; $('#f-desc').value = i.desc; $('#f-f').value = i.f; $('#f-i').value = i.i; $('#formTitle').textContent = 'Edit Ide'; $('#f-cancel').classList.remove('d-none'); renderPreview(); }
  else if (act === 'del') { if (confirm('Hapus ide ini?')) { S.ideas = S.ideas.filter(x => x.id !== id); S.survey = S.survey.filter(r => r.ideaId !== id); save(); render(); toast('Ide dihapus'); } }
  else if (act === 'pick') { S.chosen = id; save(); render(); toast('Ide dipilih sebagai prioritas utama'); }
  else if (act === 'note') { S.note = DEFAULT_NOTE; save(); $('#note').value = S.note; toast('Catatan default dipulihkan'); }
  else if (act === 'csv') {
    const q = v => '"' + String(v).replace(/"/g, '""') + '"';
    exportFile('skalaide_validasi.csv', '\uFEFF' + [['No', 'Nama Ide', 'SCAMPER', 'Target', 'Feasibility', 'Impact', 'Total', 'Kuadran', 'Deskripsi'].map(q).join(',')].concat(S.ideas.map((i, k) => [k + 1, i.name, i.scamper, i.target, i.f, i.i, tot(i), QUAD[qk(i)].n, i.desc].map(q).join(','))).join('\r\n'), 'text/csv;charset=utf-8');
  }
  else if (act === 'json') exportFile('skalaide_validasi.json', JSON.stringify(S.ideas.map(i => ({ ...i, total: tot(i), kuadran: QUAD[qk(i)].n })), null, 2), 'application/json');
  else if (act === 'addResp') {
    if (!svIdea) return toast('Pilih ide terlebih dahulu');
    const n = S.survey.filter(r => r.ideaId === svIdea).length + 1;
    S.survey.push({ rid: 'r' + Date.now() + Math.random().toString(36).slice(2, 5), ideaId: svIdea, name: $('#s-name').value.trim() || 'Responden #' + n, score: +$('#s-score').value, comment: $('#s-com').value.trim() });
    $('#s-name').value = ''; $('#s-com').value = ''; save(); renderSurvei(); toast('Respons ditambahkan');
  }
  else if (act === 'delResp') { S.survey = S.survey.filter(r => r.rid !== id); save(); renderSurvei(); toast('Respons dihapus'); }
  else if (act === 'applyAvg') {
    const rs = S.survey.filter(r => r.ideaId === svIdea); if (!rs.length) return;
    const v = Math.min(5, Math.max(1, Math.round(rs.reduce((a, r) => a + r.score, 0) / rs.length)));
    S.ideas.find(x => x.id === svIdea).i = v; save(); renderSurvei(); toast('Skor Impact diperbarui menjadi ' + v);
  }
});
/* kartu kuadran bisa dibuka dengan keyboard */
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('[data-quad]')) { e.preventDefault(); e.target.click(); }
});
function init() {
  Chart.defaults.font.family = THEME.body; Chart.defaults.color = THEME.muted;
  const opts = (a, f = x => x) => a.map(x => `<option value="${esc(x)}">${esc(f(x))}</option>`).join('');
  $('#f-scamper').innerHTML = opts(SCAMPER); $('#f-target').innerHTML = opts(TARGETS);
  const sc = [1, 2, 3, 4, 5].map(n => `<option value="${n}">${n} — ${SCALE[n]}</option>`).join('');
  ['#f-f', '#f-i', '#s-score'].forEach(s => $(s).innerHTML = sc); $('#f-f').value = 3; $('#f-i').value = 3; $('#s-score').value = 4;
  $('#t-quad').innerHTML += Object.keys(QUAD).map(k => `<option value="${k}">${QUAD[k].n}</option>`).join('');
  $('#t-target').innerHTML += opts(TARGETS);
  $('#sideCredit').textContent = APP.members.join(', ');
  ['#f-f', '#f-i'].forEach(s => $(s).addEventListener('change', renderPreview));
  ['#t-q', '#t-quad', '#t-target', '#t-sort'].forEach(s => $(s).addEventListener('input', renderTable));
  $('#f-save').onclick = saveIdea; $('#f-cancel').onclick = resetForm;
  $('#note').addEventListener('input', e => { S.note = e.target.value; save(); });
  $('#s-idea').addEventListener('change', e => { svIdea = e.target.value; renderSurvei(); });
  $('#menuBtn').onclick = () => {
    const p = $('#tbPanel'); p.classList.toggle('open');
    $('#menuBtn').setAttribute('aria-expanded', p.classList.contains('open'));
  };
  window.addEventListener('resize', () => Object.values(CH).forEach(c => c.resize()));
  save(); go('beranda');
  /* gambar ulang grafik setelah font selesai dimuat, supaya teks di kanvas memakai font yang benar */
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (!prevTab) charts(); });
}
init();