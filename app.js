{
'use strict';
const $ = id => document.getElementById(id);
const K = { set: 'dd_settings', svc: 'dd_services', hist: 'dd_history', draft: 'dd_draft' };
const load = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { toast('Sem espaço para salvar!'); } };
const clone = o => JSON.parse(JSON.stringify(o));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = v => { if (typeof v === 'number') return v; v = String(v || '').trim().replace(/[^\d,.-]/g, ''); if (v.includes(',') || /^-?\d{1,3}(\.\d{3})+$/.test(v)) v = v.replace(/\./g, '').replace(',', '.'); const n = parseFloat(v); return isFinite(n) ? n : 0; };
const brl = n => (n || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2, maximumFractionDigits: 2 }).replace(/\s/g, ' ');
const nameCase = s => String(s || '').trim().toLowerCase().split(/\s+/).map((w, i) => i && /^(da|de|do|das|dos|e)$/.test(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
const fq = n => (Math.round(n * 100) / 100).toLocaleString('pt-BR', { maximumFractionDigits: 2 });
const r2 = n => Math.round((+n + Number.EPSILON) * 100) / 100;
const lineTot = i => r2(i.q * i.preco);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const today = () => { const d = new Date(); return d.toLocaleDateString('pt-BR'); };
const toast = m => { const t = $('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('on'), 2200); };

// ---------- estado ----------
let S = Object.assign(clone(DEFAULT_SETTINGS), load(K.set, {}));
S.empresa = Object.assign(clone(DEFAULT_SETTINGS.empresa), S.empresa || {});
S.pay = Object.assign(clone(DEFAULT_SETTINGS.pay), S.pay || {});
if (/50\s*%/.test(S.pagamento || '')) S.pagamento = '';
let SV = load(K.svc, null) || clone(DEFAULT_SERVICES);
let H = load(K.hist, []);
const blank = () => ({ id: uid(), num: 0, data: today(), cli: '', wa: '', end: '', itens: [], gas: 0, des: 0, obs: S.obs, met: true, pay: Object.assign(clone(S.pay), { parc: 1 }) });
let Q = load(K.draft, null) || blank();
let editIdx = -1, avulso = false, mode = 'cat', editAmb = '', editMids = null;
const APPV = '1.6';
const saveS = () => save(K.set, S), saveSV = () => save(K.svc, SV), saveQ = () => save(K.draft, Q), saveH = () => save(K.hist, H);

// ---------- marca ----------
let logoData = '';
async function getLogo() {
  if (S.empresa.logo) return S.empresa.logo;
  if (logoData) return logoData;
  try {
    const b = await (await fetch('logo.png')).blob();
    logoData = await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); });
  } catch { logoData = ''; }
  return logoData;
}
const logoSrc = () => S.empresa.logo || 'logo.png';
function brand() {
  const e = S.empresa;
  document.documentElement.style.setProperty('--c', e.cor || '#2b4d2f');
  document.querySelector('meta[name=theme-color]').content = e.cor || '#2b4d2f';
  $('hName').textContent = e.nome || 'Sua empresa';
  const h = $('hLogo');
  h.outerHTML = `<img id="hLogo" class="logo" alt="" src="${esc(logoSrc())}">`;
  if (S.empresa.logo) $('touchIcon').href = S.empresa.logo;
  document.title = (e.nome || 'Orçamentos');
}

// ---------- formulário ----------
const recent = () => (S.recent || []).map(id => SV.find(s => s.id === id)).filter(Boolean);
function fillSvcSelect() {
  const v = $('fSvc').value, r = recent();
  $('fSvc').innerHTML = (r.length ? `<optgroup label="⭐ Usados recentemente">${r.map(s => `<option value="${s.id}">${esc(s.nome)}</option>`).join('')}</optgroup>` : '') +
    CATS.map((c, i) => {
      const l = SV.filter(s => s.cat === i);
      return l.length ? `<optgroup label="${esc(c)}">${l.map(s => `<option value="${s.id}">${esc(s.nome)}</option>`).join('')}</optgroup>` : '';
    }).join('');
  if (v && SV.some(s => s.id === v)) $('fSvc').value = v;
  renderRecent();
}
function renderRecent() {
  const r = recent(), cur = $('fSvc').value;
  $('boxRec').hidden = !r.length;
  $('recList').innerHTML = r.map(s => `<button type="button" class="${s.id === cur ? 'on' : ''}" data-r="${s.id}">${esc(s.nome)}</button>`).join('');
}
function pushRecent(id) {
  S.recent = [id, ...(S.recent || []).filter(x => x !== id)].slice(0, 6);
  saveS(); fillSvcSelect();
}
const curSvc = () => SV.find(s => s.id === $('fSvc').value);
function onSvc() {
  const s = curSvc(); if (!s) return;
  $('fUn').value = s.un;
  $('boxChapa').hidden = !s.chapa;
  $('pHint').textContent = `(tabela: ${brl(s.preco)}/${s.un})`;
}
function setMode(m) {
  if (m === true) m = 'av'; if (m === false) m = 'cat';
  mode = m; const av = avulso = m === 'av';
  $('tCat').classList.toggle('on', m === 'cat'); $('tAv').classList.toggle('on', av); $('tMed').classList.toggle('on', m === 'med');
  $('boxCat').hidden = av; $('boxAv').hidden = !av; $('boxMed').hidden = m !== 'med';
  if (m === 'med') { renderMed(); syncMedQty(); } else if (editIdx < 0) $('bAdd').querySelector('span').textContent = 'Adicionar';
  $('fP').placeholder = av ? '0,00' : 'Usar preço da tabela';
  $('pHint2').hidden = av; $('pHint').hidden = av;
  if (!av) onSvc();
}
function resetItemForm() {
  $('fQ').value = ''; $('fP').value = ''; $('fAvN').value = '';
  editIdx = -1; editAmb = ''; editMids = null; $('bAdd').querySelector('span').textContent = 'Adicionar';
}
function addItem() {
  const q = num($('fQ').value);
  if (q <= 0) { toast('Informe a metragem ou quantidade'); $('fQ').focus(); return; }
  let it;
  if (avulso) {
    const n = $('fAvN').value.trim(), p = num($('fP').value);
    if (!n) { toast('Descreva o item'); $('fAvN').focus(); return; }
    it = { nome: n, q, un: $('fUn').value, preco: p };
  } else {
    const s = curSvc(), pm = $('fP').value.trim();
    it = { sid: s.id, nome: s.nome, q, un: $('fUn').value, preco: pm ? num(pm) : s.preco };
    if (s.chapa) it.ch = $('ch180').checked ? 2.16 : 2.88;
    if (mode === 'med') {
      const sel = medRows().filter(r => r.sel);
      if (!sel.length) { toast('Marque pelo menos uma medida'); return; }
      const moved = sel.filter(r => r.uso);
      sel.forEach(detachRow);
      sel.forEach(r => { r.sel = false; r.uso = s.nome; });
      it.mids = sel.map(r => r.id); it.amb = sel.map(r => r.nome).join(', ');
      pushRecent(s.id);
      // junta com um item igual (mesmo serviço, chapa e preço) que já veio das medidas
      const same = editIdx < 0 && Q.itens.find(i => i.mids && i.sid === it.sid && i.ch === it.ch && i.preco === it.preco && i.un === it.un);
      if (same) { same.q = r2(same.q + it.q); same.mids.push(...it.mids); same.amb = same.amb ? same.amb + ', ' + it.amb : it.amb; }
      else if (editIdx >= 0) Q.itens.splice(editIdx, 0, it); else Q.itens.push(it);
      toast(moved.length ? `${moved.length} medida${moved.length > 1 ? 's trocadas' : ' trocada'} para ${s.nome}` : 'Item adicionado!');
      resetItemForm(); saveQ(); renderList(); renderMed(); syncMedQty();
      return;
    } else { if (editAmb) it.amb = editAmb; if (editMids) it.mids = editMids; }
    pushRecent(s.id);
  }
  if (editIdx >= 0) { Q.itens.splice(editIdx, 0, it); toast('Item atualizado!'); }
  else { Q.itens.push(it); toast('Item adicionado!'); }
  resetItemForm(); saveQ(); renderList();
  if (mode === 'med') { renderMed(); syncMedQty(); }
}
// tira uma medida do item onde ela estava (para trocar de serviço)
function detachRow(r) {
  if (!r.uso) return;
  const k = Q.itens.findIndex(i => i.mids ? i.mids.includes(r.id) : (i.amb || '').split(', ').includes(r.nome) && i.nome === r.uso);
  if (k < 0) return;
  const i = Q.itens[k];
  i.q = r2(i.q - r.q);
  if (i.mids) i.mids = i.mids.filter(x => x !== r.id);
  const names = (i.amb || '').split(', ').filter(Boolean), p = names.indexOf(r.nome);
  if (p >= 0) names.splice(p, 1);
  i.amb = names.join(', ');
  if (i.q <= 0.004 || (i.mids && !i.mids.length)) { Q.itens.splice(k, 1); if (editIdx > k) editIdx--; }
}
function freeRows(it) {
  if (!it || !Q.med) return;
  Q.med.rows.forEach(r => { if (it.mids ? it.mids.includes(r.id) : (it.amb || '').split(', ').includes(r.nome) && r.uso === it.nome) r.uso = ''; });
}
function renderList() {
  const L = Q.itens;
  const qt = L.reduce((a, i) => a + i.q, 0), tot = L.reduce((a, i) => a + lineTot(i), 0);
  $('pill').textContent = L.length ? `${L.length} ${L.length > 1 ? 'itens' : 'item'} · ${brl(tot)}` : '0 itens';
  $('list').innerHTML = L.length ? L.map((i, k) => `<div class="it"><div class="tx"><b>${esc(i.nome)}</b><span>${fq(i.q)} ${esc(i.un)} × ${brl(i.preco)}${i.ch ? ` · chapa ${i.ch === 2.16 ? '1,20×1,80' : '1,20×2,40'}` : ''}${i.amb ? `<br>${esc(i.amb)}` : ''}</span></div><span class="v">${brl(lineTot(i))}</span>
    <button class="ib" data-e="${k}" aria-label="Editar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg></button>
    <button class="ib del" data-d="${k}" aria-label="Excluir"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/></svg></button></div>`).join('')
    : '<div class="empty">Nenhum item ainda. Escolha um serviço e toque em Adicionar.</div>';
}
function editItem(k) {
  const it = Q.itens.splice(k, 1)[0];
  if (it.sid && SV.find(s => s.id === it.sid)) {
    setMode(false); $('fSvc').value = it.sid; onSvc();
    $('fP').value = it.preco !== SV.find(s => s.id === it.sid).preco ? fq(it.preco) : '';
    if (it.ch) { $('ch180').checked = it.ch === 2.16; $('ch240').checked = it.ch !== 2.16; }
  } else { setMode(true); $('fAvN').value = it.nome; $('fP').value = fq(it.preco); }
  $('fUn').value = it.un; $('fQ').value = fq(it.q);
  editIdx = k; editAmb = it.amb || ''; editMids = it.mids || null; $('bAdd').querySelector('span').textContent = 'Salvar alteração';
  saveQ(); renderList();
  $('fSvc').closest('.card').scrollIntoView({ behavior: 'smooth' });
}
// ---------- medidas coladas ----------
const N = '(\\d+(?:[.,]\\d+)?)';
const RX_PAIR = new RegExp(N + '\\s*(?:m|cm)?\\s*(?:x|×|\\*|por)\\s*' + N + '(?:\\s*(?:m|cm)?\\s*(?:x|×|\\*|por)\\s*' + N + ')?', 'gi');
const RX_AREA = new RegExp(N + '\\s*(?:m2|m²|mt2|mts2|metros?\\s+quadrados?)', 'i');
const RX_LIN = new RegExp(N + '\\s*(?:ml|m|mt|mts|metros?)(?:\\s+lineares?)?(?![\\w²2])', 'i');
const pn = s => parseFloat(String(s).replace(',', '.')) || 0;
function parseMeasures(txt) {
  const out = [];
  String(txt || '').split(/\n|;/).forEach(raw => {
    let l = raw.replace(/^\s*(?:[-–•*·▪️]+|\d+[.)]\s)\s*/u, '').replace(/\*/g, ' * ').trim();
    if (!/\d/.test(l)) return;
    let q = 0, un = 'm²', det = [], first = -1, m;
    RX_PAIR.lastIndex = 0;
    while ((m = RX_PAIR.exec(l))) {
      let x = pn(m[1]), y = pn(m[2]); const cm = x > 30 && y > 30;
      if (cm) { x /= 100; y /= 100; }
      if (first < 0) first = m.index;
      q += x * y; det.push(`${cm ? `${m[1]} × ${m[2]} cm = ` : ''}${fq(x)} × ${fq(y)}${m[3] ? ` (alt. ${m[3]})` : ''}`);
    }
    if (!det.length) {
      if ((m = RX_AREA.exec(l))) { q = pn(m[1]); first = m.index; det.push(fq(q) + ' m²'); }
      else if ((m = RX_LIN.exec(l))) { q = pn(m[1]); un = 'm'; first = m.index; det.push(fq(q) + ' m linear'); }
      else if ((m = /(\d+(?:[.,]\d+)?)/.exec(l))) { q = pn(m[1]); first = m.index; det.push(fq(q) + ' m² (sem unidade)'); }
    }
    if (!(q > 0)) return;
    let nome = l.slice(0, first).replace(/[\s:=–-]+$/, '').trim();
    if (!nome) nome = 'Medida ' + (out.length + 1);
    out.push({ id: uid(), nome: nome.charAt(0).toUpperCase() + nome.slice(1), det: det.join(' + '), q: Math.round(q * 100) / 100, un, sel: false, uso: '' });
  });
  return out;
}
const medRows = () => { const R = (Q.med = Q.med || { txt: '', rows: [] }).rows; R.forEach(r => { if (!r.id) r.id = uid(); }); return R; };
function renderMed() {
  const R = medRows();
  $('mTxt').value = Q.med.txt || '';
  $('mBox').hidden = !R.length;
  $('mRows').innerHTML = R.map((r, i) => `<div class="mr${r.uso ? ' used' : ''}"><input type="checkbox" data-mi="${i}" ${r.sel ? 'checked' : ''} aria-label="${esc(r.nome)}"><div class="tx" data-mt="${i}"><b>${esc(r.nome)}</b><small>${esc(r.det)}${r.uso ? ` · <i>✓ ${esc(r.uso)}</i>` : ''}</small></div><input class="mq" data-mq="${i}" inputmode="decimal" value="${fq(r.q)}" aria-label="Metragem"><span class="u">${esc(r.un)}</span></div>`).join('');
  const sel = R.filter(r => r.sel), tot = sel.reduce((a, r) => a + r.q, 0);
  const mv = sel.filter(r => r.uso), from = [...new Set(mv.map(r => r.uso))];
  $('mMove').hidden = !mv.length;
  $('mMove').textContent = mv.length ? `${mv.length} medida${mv.length > 1 ? 's' : ''} já ${mv.length > 1 ? 'estão' : 'está'} em ${from.join(' e ')}. Ao adicionar, ${mv.length > 1 ? 'elas saem' : 'ela sai'} de lá e ${mv.length > 1 ? 'vão' : 'vai'} para o serviço escolhido abaixo.` : '';
  if (editIdx < 0) $('bAdd').querySelector('span').textContent = mv.length ? 'Trocar para este serviço' : 'Adicionar';
  $('mSum').textContent = sel.length ? `${sel.length} selecionada${sel.length > 1 ? 's' : ''} · ${fq(tot)} ${sel[0].un}` : '0 selecionadas';
}
function syncMedQty() {
  const sel = medRows().filter(r => r.sel);
  if (!sel.length) { $('fQ').value = ''; return; }
  const uns = [...new Set(sel.map(r => r.un))];
  if (uns.length > 1) toast('Atenção: há medidas em m² e em metro linear marcadas juntas');
  $('fQ').value = fq(sel.reduce((a, r) => a + r.q, 0)); $('fUn').value = uns[0];
}
function readForm() {
  Q.cli = $('fCli').value.trim(); Q.wa = $('fWa').value.trim(); Q.end = $('fEnd').value.trim();
  Q.gas = num($('fGas').value);
}
function writeForm() {
  $('fCli').value = Q.cli; $('fWa').value = Q.wa; $('fEnd').value = Q.end;
  $('fGas').value = Q.gas ? fq(Q.gas) : '';
  renderList();
}

// ---------- resultado ----------
const sub = () => r2(Q.itens.reduce((a, i) => a + lineTot(i), 0));
const total = () => Math.max(0, r2(sub() - r2(Q.des || 0)));
function calc() {
  readForm();
  if (!Q.cli) { toast('Preencha o nome do cliente'); $('fCli').focus(); return; }
  if (!Q.itens.length) { toast('Adicione pelo menos um serviço'); return; }
  if (!Q.num) { S.seq = (S.seq || 0) + 1; Q.num = S.seq; saveS(); }
  Q.data = today();
  saveQ(); persist();
  $('fDes').value = Q.des ? fq(Q.des) : ''; $('fObs').value = Q.obs ?? ''; $('fMet').checked = Q.met !== false;
  renderPay(); renderRes(); show('vRes'); scrollTo(0, 0);
}
function renderRes() {
  const s = sub(), t = total();
  $('rNum').textContent = 'Nº ' + String(Q.num).padStart(4, '0');
  $('rTot').textContent = brl(t);
  $('rCli').textContent = Q.cli + ' · ' + Q.data;
  $('rSub').textContent = brl(s); $('rDes').textContent = '- ' + brl(Q.des || 0);
  $('rGas').textContent = '- ' + brl(Q.gas || 0);
  $('rSal').textContent = brl(t - (Q.gas || 0)); $('rLuc').textContent = brl(t - (Q.gas || 0));
  $('rLuc').style.color = t - (Q.gas || 0) < 0 ? 'var(--bad)' : 'var(--ok)';
}
function persist() {
  const i = H.findIndex(h => h.id === Q.id), c = clone(Q);
  c.total = total(); c.ts = Date.now();
  if (i >= 0) H[i] = c; else H.unshift(c);
  saveH();
  schedulePdf();
}

// ---------- mensagem ----------
const docNum = () => String(Q.num).padStart(4, '0');
const clean = n => String(n || '').replace(/\s*[\(\[]\s*extras?\s*[\)\]]/gi, '').replace(/\s*\bextras?\b\s*/gi, ' ').replace(/\s{2,}/g, ' ').trim();
const chTag = i => i.ch && !/chapa\s*1[.,]?\s*[28]0|\[\s*chapa/i.test(i.nome) ? ` [Chapa ${i.ch === 2.16 ? '1.80m' : '2.40m'}]` : '';
const firstName = () => { const f = (Q.cli || '').trim().split(/\s+/)[0] || ''; return f.charAt(0).toUpperCase() + f.slice(1).toLowerCase(); };
function payText(forPdf) {
  const p = Q.pay || S.pay, v = [p.pix && 'Pix', p.din && 'dinheiro'].filter(Boolean), t = [];
  if (v.length) t.push(`Pagamento à vista no ${v.join(' ou ')}.`);
  if (p.cartao) t.push(+p.parc > 1 ? `Também aceitamos cartão, em até ${p.parc}x.` : 'Também aceitamos cartão.');
  if (S.pagamento) t.push(S.pagamento.trim());
  return t.join(forPdf ? ' ' : '\n');
}
function itensTxt() {
  return Q.itens.map(i => {
    const n = clean(i.nome) + chTag(i);
    return Q.met !== false ? `• ${n} (${fq(i.q)} ${i.un})` : `• ${n}`;
  }).join('\n');
}
function message() {
  const e = S.empresa, map = {
    cliente: firstName(), cliente_completo: nameCase(Q.cli), empresa: e.nome || '', numero: docNum(), itens: itensTxt(), total: brl(total()),
    desconto: Q.des ? `Subtotal: ${brl(sub())}\nDesconto: -${brl(Q.des)}\n` : '',
    observacoes: Q.obs ? `📝 ${Q.obs}` : '', validade: S.validade, pagamento: payText(false),
    telefone: e.tel || '', endereco: Q.end || '', data: Q.data
  };
  return (S.msg || DEFAULT_MSG).replace(/\{(\w+)\}/g, (m, k) => k in map ? map[k] : m).replace(/\n{3,}/g, '\n\n').trim();
}
function waLink(txt, phone) {
  let d = String(phone || '').replace(/\D/g, '');
  if (d && d.length <= 11) d = '55' + d;
  return `https://wa.me/${d}?text=${encodeURIComponent(txt)}`;
}
const openUrl = u => { const a = document.createElement('a'); a.href = u; a.target = '_blank'; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); };
async function copy(t) { try { await navigator.clipboard.writeText(t); toast('Copiado!'); } catch { toast('Não foi possível copiar'); } }

// ---------- materiais ----------
function materials() {
  const per = 1 + (num(S.perda) || 0) / 100, acc = new Map();
  for (const it of Q.itens) {
    const s = SV.find(x => x.id === it.sid); if (!s) continue;
    for (const m of s.mats || []) {
      let key, qty, unit;
      if (m.placa) { const a = it.ch || 2.88; key = m.n + '|' + a; qty = it.q * m.placa * per / a; unit = 'chapas ' + (a === 2.16 ? '1,20×1,80' : '1,20×2,40'); }
      else if (m.area) { key = m.n + '|a'; qty = it.q * per / m.area; unit = 'peças'; }
      else { key = m.n + '|' + m.en; qty = it.q * m.c * per / (m.e || 1); unit = m.en; }
      const o = acc.get(key) || { n: m.n, q: 0, unit, raw: 0 };
      o.q += qty; acc.set(key, o);
    }
  }
  return [...acc.values()].map(o => ({ n: o.n, q: Math.ceil(o.q - 1e-9), unit: o.unit }));
}
function matText() {
  const L = materials();
  return `*Lista de materiais* · ${Q.cli || ''}\n` + (L.map(m => `▪️ ${m.n}: ${m.q} × ${m.unit}`).join('\n') || 'Sem materiais calculados.');
}
function showMat() {
  const L = materials(), sv = [...new Set(Q.itens.map(i => i.nome))];
  $('matT').innerHTML = L.length ? `<tr class="g"><td colspan="2">Para: ${esc(sv.join(', '))}</td></tr>` + L.map(m => `<tr><td>${esc(m.n)}</td><td>${m.q} × ${esc(m.unit)}</td></tr>`).join('')
    : '<tr><td>Nenhum material cadastrado para estes serviços. Você pode cadastrar em Configurações → Preços e materiais.</td></tr>';
  $('mMat').classList.add('on');
}

// ---------- PDF ----------
function hexRgb(h) { h = (h || '#2b4d2f').replace('#', ''); return [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16)); }
async function makePdf() {
  const { jsPDF } = window.jspdf, doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const e = S.empresa, C = hexRgb(e.cor), W = 210, logo = await getLogo(), gold = [201, 162, 74];
  const fmtImg = logo.startsWith('data:image/jp') ? 'JPEG' : 'PNG';
  const wm = () => {
    if (!S.marcaDagua || !logo) return;
    doc.saveGraphicsState(); doc.setGState(new doc.GState({ opacity: 0.06 }));
    doc.addImage(logo, fmtImg, 45, 95, 120, 120, 'logo', 'FAST'); doc.restoreGraphicsState();
  };
  wm();
  // cabeçalho
  doc.setFillColor(...C); doc.rect(0, 0, W, 42, 'F');
  doc.setFillColor(...gold); doc.rect(0, 42, W, 1.2, 'F');
  let x = 14;
  if (logo) { doc.addImage(logo, fmtImg, 12, 6, 30, 30, 'logo', 'FAST'); x = 47; }
  doc.setTextColor(255); doc.setFont('helvetica', 'bold'); doc.setFontSize(19);
  doc.text(e.nome || 'Orçamento', x, 17);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5);
  if (e.slogan) doc.text(e.slogan, x, 23);
  const ct = [e.tel, e.insta, e.email].filter(Boolean).join('  ·  ');
  if (ct) doc.text(ct, x, 29);
  const dl = [e.doc && ('CNPJ/CPF: ' + e.doc), e.end].filter(Boolean).join('  ·  ');
  if (dl) doc.text(dl, x, 34.5);
  // título
  doc.setTextColor(20); doc.setFont('helvetica', 'bold'); doc.setFontSize(15);
  doc.text('ORÇAMENTO Nº ' + docNum(), 14, 56);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(90);
  doc.text(`Data: ${Q.data}   ·   Validade: ${S.validade} dias`, W - 14, 56, { align: 'right' });
  // cliente
  doc.setDrawColor(225); doc.setFillColor(247, 248, 250); doc.roundedRect(14, 61, W - 28, Q.end ? 22 : 16, 2, 2, 'FD');
  doc.setTextColor(110); doc.setFontSize(8.5); doc.text('CLIENTE', 18, 67);
  doc.setTextColor(20); doc.setFontSize(11.5); doc.setFont('helvetica', 'bold'); doc.text(nameCase(Q.cli), 18, 72.5);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10);
  if (Q.wa) doc.text('WhatsApp: ' + Q.wa, W - 18, 72.5, { align: 'right' });
  if (Q.end) doc.text('Endereço da obra: ' + Q.end, 18, 79, { maxWidth: W - 36 });
  // itens
  const met = Q.met !== false;
  const head = met ? [['Serviço', 'Qtd.', 'Valor unit.', 'Total']] : [['Serviço', 'Total']];
  const body = Q.itens.map(i => met ? [clean(i.nome) + chTag(i) + (i.amb ? '\nAmbientes: ' + i.amb : ''), `${fq(i.q)} ${i.un}`, brl(i.preco), brl(lineTot(i))] : [clean(i.nome) + chTag(i), brl(lineTot(i))]);
  doc.autoTable({
    startY: Q.end ? 90 : 84, head, body, theme: 'grid', margin: { left: 14, right: 14 },
    styles: { fontSize: 10, cellPadding: 3, lineColor: [228, 231, 236], textColor: 25 },
    headStyles: { fillColor: C, textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [249, 250, 251] },
    columnStyles: met ? { 1: { halign: 'center', cellWidth: 26 }, 2: { halign: 'right', cellWidth: 32 }, 3: { halign: 'right', cellWidth: 34, fontStyle: 'bold' } } : { 1: { halign: 'right', cellWidth: 40, fontStyle: 'bold' } },
    didDrawPage: d => { if (d.pageNumber > 1) wm(); }
  });
  let y = doc.lastAutoTable.finalY + 6;
  const need = h => { if (y + h > 280) { doc.addPage(); wm(); y = 20; } };
  need(30);
  doc.setFontSize(10.5); doc.setTextColor(60);
  if (Q.des) {
    doc.text('Subtotal', W - 64, y + 4); doc.text(brl(sub()), W - 14, y + 4, { align: 'right' });
    doc.setTextColor(200, 40, 30); doc.text('Desconto', W - 64, y + 10); doc.text('- ' + brl(Q.des), W - 14, y + 10, { align: 'right' });
    y += 14;
  }
  doc.setFillColor(...C); doc.roundedRect(W - 90, y, 76, 14, 2, 2, 'F');
  doc.setTextColor(255); doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.text('VALOR À VISTA', W - 86, y + 9);
  doc.setFontSize(14); doc.text(brl(total()), W - 18, y + 9.5, { align: 'right' });
  y += 24;
  const block = (title, txt) => {
    if (!txt) return;
    const lines = doc.splitTextToSize(txt, W - 28);
    need(10 + lines.length * 5);
    doc.setTextColor(...C); doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); doc.text(title, 14, y);
    doc.setTextColor(50); doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.text(lines, 14, y + 6);
    y += 10 + lines.length * 5;
  };
  block('Observações', Q.obs);
  block('Forma de pagamento', payText(true));
  need(30); y = Math.max(y + 10, 255);
  if (y > 272) { doc.addPage(); wm(); y = 255; }
  doc.setDrawColor(150); doc.setFontSize(9.5);
  [[14, 96, 'Responsável técnico', e.nome || ''], [114, 196, 'Cliente', nameCase(Q.cli)]].forEach(([a, b, t, s]) => {
    doc.line(a, y, b, y); doc.setTextColor(30); doc.setFont('helvetica', 'bold'); doc.text(t, (a + b) / 2, y + 5, { align: 'center' });
    doc.setTextColor(110); doc.setFont('helvetica', 'normal'); doc.text(s, (a + b) / 2, y + 10, { align: 'center' });
  });
  // rodapé em todas as páginas
  const n = doc.getNumberOfPages();
  for (let p = 1; p <= n; p++) {
    doc.setPage(p); doc.setFillColor(...C); doc.rect(0, 289, W, 8, 'F');
    doc.setTextColor(255); doc.setFontSize(8.5);
    doc.text([e.nome, e.tel, e.insta].filter(Boolean).join('  ·  '), W / 2, 294, { align: 'center' });
  }
  return doc;
}
// PDF pronto de antemão: o iPhone só abre a tela de compartilhar logo após o toque
let pdfCache = null, pdfTimer = 0;
const pdfName = () => `Orcamento-${docNum()}-${(Q.cli || 'cliente').replace(/[^\w]+/g, '_')}.pdf`;
const pdfSig = () => JSON.stringify([Q, S.empresa, S.pay, S.pagamento, S.marcaDagua, S.validade]);
async function buildPdf() {
  const k = pdfSig(), doc = await makePdf();
  const file = new File([doc.output('blob')], pdfName(), { type: 'application/pdf' });
  pdfCache = { k, file }; return file;
}
function schedulePdf() { clearTimeout(pdfTimer); pdfTimer = setTimeout(() => buildPdf().catch(() => {}), 350); }
const readyPdf = () => pdfCache && pdfCache.k === pdfSig() ? pdfCache.file : null;
const canShareFile = f => !!(navigator.canShare && navigator.canShare({ files: [f] }));
function download(file) {
  const u = URL.createObjectURL(file), a = document.createElement('a');
  a.href = u; a.download = file.name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 60000);
}
async function sharePdf() {
  try {
    let file = readyPdf();
    if (!file) { toast('Gerando PDF...'); file = await buildPdf(); }
    if (canShareFile(file)) {
      try { await navigator.share({ files: [file], title: file.name }); return; }
      catch (e) { if (e.name === 'AbortError') return; if (e.name === 'NotAllowedError') { toast('PDF pronto! Toque de novo'); return; } }
    }
    download(file);
  } catch (e) { console.error(e); toast('Erro ao gerar o PDF'); }
}
async function shareAll() {
  const msg = message();
  try { navigator.clipboard.writeText(msg).catch(() => {}); } catch {}
  try {
    let file = readyPdf();
    if (!file) { toast('Preparando o orçamento...'); file = await buildPdf(); }
    if (canShareFile(file)) {
      try {
        await navigator.share({ files: [file], text: msg });
        toast('Se a mensagem não foi junto, é só colar no WhatsApp');
        return;
      } catch (e) {
        if (e.name === 'AbortError') return;
        if (e.name === 'NotAllowedError') { toast('Orçamento pronto! Toque de novo'); return; }
      }
    }
    // computador ou navegador sem compartilhamento de arquivo: baixa o PDF e abre o WhatsApp com o texto
    download(file); openUrl(waLink(msg, Q.wa));
  } catch (e) { console.error(e); toast('Erro ao preparar o orçamento'); }
}

// ---------- histórico ----------
function renderHist() {
  const q = $('hSearch').value.trim().toLowerCase();
  const L = H.filter(h => !q || (h.cli || '').toLowerCase().includes(q));
  $('hList').innerHTML = L.length ? L.map(h => `<div class="hist"><div class="tx"><b>${esc(h.cli)}</b><span>Nº ${String(h.num).padStart(4, '0')} · ${esc(h.data)} · ${h.itens.length} ${h.itens.length > 1 ? 'itens' : 'item'}</span></div><b style="white-space:nowrap">${brl(h.total)}</b>
    <button class="ib" data-o="${h.id}" aria-label="Abrir"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18l6-6-6-6"/></svg></button></div>
    <div style="display:flex;gap:8px;margin:-4px 0 10px"><button class="btn ghost" style="margin:0;min-height:40px;padding:6px;font-size:14px" data-c="${h.id}">Duplicar</button><button class="btn red" style="margin:0;min-height:40px;padding:6px;font-size:14px" data-x="${h.id}">Excluir</button></div>`).join('')
    : '<div class="empty">Nenhum orçamento salvo ainda.</div>';
}

// ---------- configurações ----------
function renderSet() {
  const e = S.empresa;
  $('sNome').value = e.nome; $('sSlogan').value = e.slogan; $('sCor').value = e.cor || '#2b4d2f';
  $('sTel').value = e.tel; $('sDoc').value = e.doc; $('sEndE').value = e.end; $('sInsta').value = e.insta; $('sEmail').value = e.email;
  $('sLogoPv').innerHTML = `<img alt="" src="${esc(logoSrc())}">`;
  $('sMsgT').value = S.msg; $('sObs').value = S.obs; $('sVal').value = S.validade; $('sPag').value = S.pagamento; $('sWm').checked = !!S.marcaDagua; $('dPix').checked = !!S.pay.pix; $('dDin').checked = !!S.pay.din; $('dCar').checked = !!S.pay.cartao;
  $('sPerda').value = S.perda;
  $('nCat').innerHTML = CATS.map((c, i) => `<option value="${i}" ${i === 4 ? 'selected' : ''}>${esc(c)}</option>`).join('');
  renderSvcs();
}
function renderSvcs() {
  $('sSvcs').innerHTML = CATS.map((c, ci) => {
    const l = SV.filter(s => s.cat === ci); if (!l.length) return '';
    return `<div class="cath">${esc(c)}</div>` + l.map(s => `<details class="svc" data-s="${s.id}"><summary><div class="tx">${esc(s.nome)}<span>por ${esc(s.un)}${s.chapa ? ' · chapa drywall' : ''}${s.mats.length ? ` · ${s.mats.length} materiais` : ''}</span></div><input data-f="preco" inputmode="decimal" value="${fq(s.preco)}" aria-label="Preço"></summary>
      <label>Nome</label><input data-f="nome" value="${esc(s.nome)}">
      <div class="row"><div><label>Unidade</label><select data-f="un">${['m²', 'm', 'un'].map(u => `<option ${u === s.un ? 'selected' : ''}>${u}</option>`).join('')}</select></div>
      <div><label>Chapa drywall?</label><select data-f="chapa"><option value="0">Não</option><option value="1" ${s.chapa ? 'selected' : ''}>Sim</option></select></div></div>
      <label>Materiais por ${esc(s.un)} do serviço</label>
      <div class="matrow" style="font-size:11px;color:var(--mut);font-weight:600"><span>Material</span><span>Consumo</span><span>Embal.</span><span>Nome embal.</span><span></span></div>
      ${s.mats.map((m, mi) => m.placa ? `<div class="matrow"><input data-m="${mi}" data-k="n" value="${esc(m.n)}"><input data-m="${mi}" data-k="placa" inputmode="decimal" value="${fq(m.placa)}" title="faces"><span style="grid-column:span 2;font-size:12px;color:var(--mut)">faces de chapa (pelo tamanho escolhido)</span><button class="ib del" data-md="${mi}">×</button></div>`
        : m.area ? `<div class="matrow"><input data-m="${mi}" data-k="n" value="${esc(m.n)}"><input data-m="${mi}" data-k="area" inputmode="decimal" value="${fq(m.area)}"><span style="grid-column:span 2;font-size:12px;color:var(--mut)">m² por peça</span><button class="ib del" data-md="${mi}">×</button></div>`
        : `<div class="matrow"><input data-m="${mi}" data-k="n" value="${esc(m.n)}"><input data-m="${mi}" data-k="c" inputmode="decimal" value="${fq(m.c)}"><input data-m="${mi}" data-k="e" inputmode="decimal" value="${fq(m.e)}"><input data-m="${mi}" data-k="en" value="${esc(m.en)}"><button class="ib del" data-md="${mi}">×</button></div>`).join('')}
      <div style="display:flex;gap:8px"><button class="btn ghost" data-ma="1" style="min-height:44px;padding:8px;font-size:14px">+ Material</button><button class="btn red" data-sd="1" style="min-height:44px;padding:8px;font-size:14px">Excluir serviço</button></div>
    </details>`).join('');
  }).join('');
}
async function pickLogo(f) {
  if (!f) return;
  const img = new Image(), u = URL.createObjectURL(f);
  img.onload = () => {
    const m = 600, r = Math.min(1, m / Math.max(img.width, img.height)), c = document.createElement('canvas');
    c.width = Math.round(img.width * r); c.height = Math.round(img.height * r);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    S.empresa.logo = c.toDataURL('image/png'); saveS(); brand(); renderSet(); URL.revokeObjectURL(u); toast('Logo atualizada!');
  };
  img.onerror = () => toast('Imagem inválida');
  img.src = u;
}
async function exportBak() {
  const data = JSON.stringify({ app: 'orcamentos', v: 1, S, SV, H }), name = `backup-orcamentos-${today().replace(/\//g, '-')}.json`;
  const file = new File([data], name, { type: 'application/json' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const u = URL.createObjectURL(file), a = document.createElement('a'); a.href = u; a.download = name; a.click();
}
function importBak(f) {
  if (!f) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      const d = JSON.parse(r.result); if (!d.S || !d.SV) throw 0;
      if (!confirm('Restaurar este backup? Os dados atuais serão substituídos.')) return;
      S = d.S; SV = d.SV; H = d.H || []; saveS(); saveSV(); saveH(); brand(); fillSvcSelect(); renderSet(); toast('Backup restaurado!');
    } catch { toast('Arquivo de backup inválido'); }
  };
  r.readAsText(f);
}

// ---------- navegação ----------
let prev = 'vForm';
function show(v) {
  const cur = document.querySelector('.view.on').id;
  if (v === 'vHist' || v === 'vSet') { if (cur !== 'vHist' && cur !== 'vSet') prev = cur; }
  document.querySelectorAll('.view').forEach(x => x.classList.toggle('on', x.id === v));
  scrollTo(0, 0);
}
function newQuote() { Q = blank(); saveQ(); resetItemForm(); writeForm(); show('vForm'); }

// ---------- eventos ----------
$('tCat').onclick = () => setMode(false);
$('tAv').onclick = () => setMode('av');
$('tMed').onclick = () => setMode('med');
$('mRead').onclick = () => {
  const t = $('mTxt').value, R = parseMeasures(t);
  if (!R.length) { toast('Não encontrei medidas nesse texto'); return; }
  const old = medRows(); R.forEach(r => { const o = old.find(x => x.nome === r.nome && x.det === r.det); if (o) { r.uso = o.uso; r.id = o.id || r.id; } });
  Q.med = { txt: t, rows: R }; saveQ(); renderMed(); syncMedQty();
  toast(`${R.length} medida${R.length > 1 ? 's' : ''} encontrada${R.length > 1 ? 's' : ''}`);
};
$('mTxt').addEventListener('input', () => { medRows(); Q.med.txt = $('mTxt').value; saveQ(); });
$('mRows').addEventListener('change', ev => {
  const t = ev.target, R = medRows();
  if (t.dataset.mi != null) R[+t.dataset.mi].sel = t.checked;
  if (t.dataset.mq != null) R[+t.dataset.mq].q = num(t.value);
  saveQ(); renderMed(); syncMedQty();
});
$('mRows').addEventListener('click', ev => {
  const d = ev.target.closest('[data-mt]'); if (!d) return;
  const r = medRows()[+d.dataset.mt]; r.sel = !r.sel; saveQ(); renderMed(); syncMedQty();
});
$('mAll').onclick = () => { medRows().forEach(r => r.sel = !r.uso); saveQ(); renderMed(); syncMedQty(); };
$('mNone').onclick = () => { medRows().forEach(r => r.sel = false); saveQ(); renderMed(); syncMedQty(); };
$('mClr').onclick = () => { if (!confirm('Apagar as medidas coladas?')) return; Q.med = { txt: '', rows: [] }; saveQ(); renderMed(); syncMedQty(); };
$('fSvc').onchange = () => { onSvc(); renderRecent(); };
$('recList').onclick = ev => {
  const b = ev.target.closest('[data-r]'); if (!b) return;
  $('fSvc').value = b.dataset.r; onSvc(); renderRecent();
  $('fQ').focus();
};
$('bAdd').onclick = addItem;
$('list').onclick = ev => {
  const b = ev.target.closest('button'); if (!b) return;
  if (b.dataset.e != null) editItem(+b.dataset.e);
  if (b.dataset.d != null && confirm('Excluir este item?')) { freeRows(Q.itens.splice(+b.dataset.d, 1)[0]); saveQ(); renderList(); if (mode === 'med') renderMed(); }
};
['fCli', 'fWa', 'fEnd', 'fGas'].forEach(i => $(i).addEventListener('input', () => { readForm(); saveQ(); }));
$('bCalc').onclick = calc;
$('fDes').oninput = () => { Q.des = num($('fDes').value); saveQ(); persist(); renderRes(); };
$('fObs').oninput = () => { Q.obs = $('fObs').value; saveQ(); persist(); };
$('fMet').onchange = () => { Q.met = $('fMet').checked; saveQ(); persist(); };
function renderPay() {
  const p = Q.pay || (Q.pay = clone(S.pay));
  $('pPix').checked = !!p.pix; $('pDin').checked = !!p.din; $('pCar').checked = !!p.cartao;
  $('pParc').value = String(p.parc || 1); $('boxParc').hidden = !p.cartao;
}
['pPix', 'pDin', 'pCar', 'pParc'].forEach(id => $(id).addEventListener('change', () => {
  const p = Q.pay; p.pix = $('pPix').checked; p.din = $('pDin').checked; p.cartao = $('pCar').checked;
  if (!p.cartao) $('pParc').value = '1';
  p.parc = +$('pParc').value; $('boxParc').hidden = !p.cartao; saveQ(); persist();
}));
['dPix', 'dDin', 'dCar'].forEach(id => $(id).addEventListener('change', () => { S.pay = { pix: $('dPix').checked, din: $('dDin').checked, cartao: $('dCar').checked, parc: 1 }; saveS(); }));
$('bWa').onclick = () => openUrl(waLink(message(), Q.wa));
$('bCopy').onclick = async () => {
  const t = message();
  if (navigator.share) { try { await navigator.share({ text: t }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  copy(t);
};
$('bPdf').onclick = sharePdf;
$('bAll').onclick = shareAll;
$('bBack').onclick = () => { show('vForm'); };
$('bNew').onclick = () => { if (confirm('Começar um novo orçamento? Este já está salvo no histórico.')) newQuote(); };
$('bMat').onclick = showMat;
$('bMatX').onclick = () => $('mMat').classList.remove('on');
$('mMat').onclick = e => { if (e.target.id === 'mMat') $('mMat').classList.remove('on'); };
$('bMatWa').onclick = () => openUrl(waLink(matText(), ''));
$('bMatCopy').onclick = () => copy(matText());
$('bHist').onclick = () => { renderHist(); show('vHist'); };
$('bHistX').onclick = () => show(prev);
$('hSearch').oninput = renderHist;
$('hList').onclick = ev => {
  const b = ev.target.closest('button'); if (!b) return;
  const h = H.find(x => x.id === (b.dataset.o || b.dataset.c || b.dataset.x)); if (!h) return;
  if (b.dataset.o) { Q = clone(h); saveQ(); resetItemForm(); writeForm(); $('fDes').value = Q.des ? fq(Q.des) : ''; $('fObs').value = Q.obs ?? ''; $('fMet').checked = Q.met !== false; renderPay(); renderRes(); show('vRes'); schedulePdf(); }
  if (b.dataset.c) { Q = Object.assign(clone(h), { id: uid(), num: 0, data: today() }); Q.pay = Q.pay || clone(S.pay); saveQ(); resetItemForm(); writeForm(); show('vForm'); toast('Cópia criada, edite e calcule'); }
  if (b.dataset.x && confirm(`Excluir o orçamento de ${h.cli}?`)) { H = H.filter(x => x !== h); saveH(); renderHist(); }
};
$('bSet').onclick = () => { renderSet(); show('vSet'); };
$('bSetX').onclick = () => { fillSvcSelect(); onSvc(); show(prev); };
$('sTabs').onclick = ev => {
  const b = ev.target.closest('button'); if (!b) return;
  [...$('sTabs').children].forEach(x => { x.classList.toggle('on', x === b); $(x.dataset.t).hidden = x !== b; });
};
const bindE = (id, k) => $(id).addEventListener('input', () => { S.empresa[k] = $(id).value; saveS(); brand(); });
bindE('sNome', 'nome'); bindE('sSlogan', 'slogan'); bindE('sCor', 'cor'); bindE('sTel', 'tel'); bindE('sDoc', 'doc'); bindE('sEndE', 'end'); bindE('sInsta', 'insta'); bindE('sEmail', 'email');
$('sLogo').onchange = e => pickLogo(e.target.files[0]);
$('sLogoDel').onclick = () => { S.empresa.logo = ''; saveS(); brand(); renderSet(); toast('Voltou para a logo padrão'); };
$('sMsgT').oninput = () => { S.msg = $('sMsgT').value; saveS(); };
$('sMsgReset').onclick = () => { S.msg = DEFAULT_MSG; $('sMsgT').value = S.msg; saveS(); toast('Mensagem restaurada'); };
$('sObs').oninput = () => { S.obs = $('sObs').value; saveS(); };
$('sVal').oninput = () => { S.validade = num($('sVal').value) || 15; saveS(); };
$('sPag').oninput = () => { S.pagamento = $('sPag').value; saveS(); };
$('sWm').onchange = () => { S.marcaDagua = $('sWm').checked; saveS(); };
$('sPerda').oninput = () => { S.perda = num($('sPerda').value); saveS(); };
$('sSvcs').addEventListener('input', ev => {
  const t = ev.target, d = t.closest('[data-s]'); if (!d) return;
  const s = SV.find(x => x.id === d.dataset.s);
  if (t.dataset.f) { const f = t.dataset.f; s[f] = f === 'preco' ? num(t.value) : f === 'chapa' ? t.value === '1' : t.value; }
  if (t.dataset.m != null) { const m = s.mats[+t.dataset.m], k = t.dataset.k; m[k] = k === 'n' || k === 'en' ? t.value : num(t.value); }
  saveSV();
});
$('sSvcs').addEventListener('change', ev => { if (ev.target.tagName === 'SELECT') { const o = ev.target.closest('details'); renderSvcs(); document.querySelector(`[data-s="${o.dataset.s}"]`).open = true; } });
$('sSvcs').addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b) return;
  const d = b.closest('[data-s]'), s = SV.find(x => x.id === d.dataset.s);
  if (b.dataset.md != null) s.mats.splice(+b.dataset.md, 1);
  else if (b.dataset.ma) s.mats.push({ n: 'Novo material', c: 1, e: 1, en: 'un' });
  else if (b.dataset.sd) { if (!confirm(`Excluir o serviço "${s.nome}"?`)) return; SV = SV.filter(x => x !== s); saveSV(); renderSvcs(); return; }
  saveSV(); renderSvcs(); document.querySelector(`[data-s="${s.id}"]`).open = true;
});
$('nAdd').onclick = () => {
  const n = $('nNome').value.trim(); if (!n) { toast('Dê um nome ao serviço'); return; }
  SV.push({ id: 'c' + uid(), cat: +$('nCat').value, nome: n, un: $('nUn').value, preco: num($('nPre').value), chapa: $('nCh').checked, mats: $('nCh').checked ? [{ n: 'Chapa drywall ST', placa: 1 }] : [] });
  saveSV(); $('nNome').value = ''; $('nPre').value = ''; renderSvcs(); fillSvcSelect(); toast('Serviço salvo!');
};
$('bExp').onclick = exportBak;
$('bImp').onchange = e => importBak(e.target.files[0]);

// ---------- início ----------
brand(); fillSvcSelect(); setMode(false); writeForm();
$('appVer').textContent = 'Versão ' + APPV;
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  const had = !!navigator.serviceWorker.controller; let reloaded = false;
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => {
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') r.update().catch(() => {}); });
  }).catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !reloaded) { reloaded = true; location.reload(); } });
}
}
