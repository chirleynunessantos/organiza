/* Organiza — app de organização pessoal.
   Tudo roda no próprio celular: os dados ficam no localStorage do aparelho. */
'use strict';

/* ---------- Ícones ---------- */
const IC = {
  home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',
  olho: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  olhoX: '<path d="M2 12s3.5-7 10-7c2 0 3.7.6 5.1 1.5M22 12s-3.5 7-10 7c-2 0-3.7-.6-5.1-1.5"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2M3 3l18 18"/>',
  gear: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
  tarefas: '<path d="M9 11l3 3 8-8"/><path d="M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9"/>',
  habitos: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  treino: '<path d="M6 6v12M18 6v12M3 9v6M21 9v6M6 12h12"/>',
  financas: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M16 15h2"/>',
  metas: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8"/>',
  listas: '<path d="M10 6h10M10 12h10M10 18h10"/><path d="M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/>'
};
const svg = k => `<svg class="i" viewBox="0 0 24 24">${IC[k]}</svg>`;

/* ---------- Utilidades ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const z = n => String(n).padStart(2, '0');
const toD = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const key = d => `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
const addDays = (k, n) => { const d = toD(k); d.setDate(d.getDate() + n); return key(d); };
const addMonths = (k, n) => { const d = toD(k); const day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n);
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); d.setDate(Math.min(day, last)); return key(d); };
const diasEntre = (a, b) => Math.round((toD(b) - toD(a)) / 864e5);
const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const DIAS = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
const money = v => (Number(v) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const num = v => (Number(v) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const parseMoney = s => Number(String(s ?? '').replace(/\D/g, '')) / 100; // "R$ 1.234,56" -> 1234.56
const dataBR = k => k ? k.split('-').reverse().join('/') : '';
const kg = v => (Number(v) || 0).toLocaleString('pt-BR', { maximumFractionDigits: 2 });
const soma = (l, f = x => x.valor) => l.reduce((s, x) => s + (Number(f(x)) || 0), 0);
// Tela inicial: com o olho fechado, os valores em dinheiro ficam escondidos
const moneyIni = v => S.ocultarValores ? 'R$ •••••' : money(v);
// Esconde todos os valores (R$ 1.234,56 e 1.234,56) de um pedaço de tela, quando o olho está fechado
const ocultaNums = html => S.ocultarValores ? html.replace(/(R\$\s?)?\d{1,3}(\.\d{3})*,\d{2}/g, m => m.startsWith('R$') ? 'R$ •••••' : '•••••') : html;
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

let HOJE = key(new Date());
const mesKey = k => k.slice(0, 7);
const mkAdd = (mk, n) => mesKey(addMonths(mk + '-01', n));
const mkDif = (a, b) => (Number(a.slice(0, 4)) - Number(b.slice(0, 4))) * 12 + Number(a.slice(5, 7)) - Number(b.slice(5, 7)); // meses de b até a
// Vencimento real da despesa fixa no salário do mês mk (pode cair no mês seguinte ao do salário)
const vencFixa = (f, mk) => diaNoMes(mkAdd(mk, f.voff || 0), f.dia);
const mkNome = mk => `${MESES[Number(mk.slice(5)) - 1]} ${mk.slice(0, 4)}`;
const diaNoMes = (mk, dia) => { const [y, m] = mk.split('-').map(Number); return `${mk}-${z(Math.min(dia, new Date(y, m, 0).getDate()))}`; };
const diaSemana = k => (toD(k).getDay() + 6) % 7; // 0 = segunda
const segundaDa = k => addDays(k, -diaSemana(k));

function fmtDate(k) {
  if (!k) return '';
  if (k === HOJE) return 'Hoje';
  if (k === addDays(HOJE, 1)) return 'Amanhã';
  if (k === addDays(HOJE, -1)) return 'Ontem';
  const o = { day: 'numeric', month: 'short' }; if (k.slice(0, 4) !== HOJE.slice(0, 4)) o.year = 'numeric';
  return toD(k).toLocaleDateString('pt-BR', o);
}
const longDate = k => { const s = toD(k).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }); return s[0].toUpperCase() + s.slice(1); };
function note(msg) { document.querySelectorAll('.note').forEach(n => n.remove()); const n = document.createElement('div'); n.className = 'note'; n.textContent = msg; document.body.append(n); setTimeout(() => n.remove(), 2600); }

/* ---------- Cores ---------- */
const PALETA = ['#2563eb', '#f97316', '#e11d48', '#059669', '#7c3aed', '#0891b2', '#db2777', '#ca8a04'];
const CORES_PADRAO = { tarefas: '#2563eb', habitos: '#f97316', treino: '#e11d48', financas: '#059669', listas: '#0891b2', metas: '#7c3aed' };
// Categorias das metas: { nome, cor }. A meta guarda o nome em m.cat. "Pessoal" é fixa: recebe as metas de uma categoria excluída.
const PALETA_CAT = [...PALETA, '#65a30d', '#4f46e5', '#92400e', '#6b7280'];
const CATS_META = [['Fitness', '#e11d48'], ['Saúde', '#059669'], ['Alimentação', '#f97316'], ['Estudos', '#2563eb'], ['Finanças', '#ca8a04'], ['Trabalho', '#0891b2'], ['Família', '#db2777'], ['Lazer', '#65a30d'], ['Pessoal', '#7c3aed']];
const mesmaCat = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
// Garante que toda categoria usada numa meta (backup ou plano antigo) exista na lista
function garanteCats(o) {
  o.metas.forEach(m => { const nome = String(m.cat || '').trim() || 'Pessoal', c = o.metaCats.find(x => mesmaCat(x.nome, nome));
    if (c) m.cat = c.nome; else { o.metaCats.push({ nome, cor: PALETA_CAT[o.metaCats.length % PALETA_CAT.length] }); m.cat = nome; } });
}
const ABAS = ['tarefas', 'treino', 'financas', 'listas', 'metas']; // hábitos ficam dentro de Rotina (tarefas)
// Partes que podem ser desligadas em Ajustes (tarefas e hábitos são as duas metades de Rotina)
const PARTES = [['tarefas', 'Tarefas', 'dentro de Rotina'], ['habitos', 'Hábitos', 'dentro de Rotina'], ['treino', 'Treino'], ['financas', 'Finanças'], ['listas', 'Listas'], ['metas', 'Metas']];
const abaOn = k => !(S.abasOff || []).includes(k);
const abaVisivel = k => k === 'tarefas' ? abaOn('tarefas') || abaOn('habitos') : abaOn(k);
const abasDoMenu = () => ABAS.filter(abaVisivel);
const NOMES = { resumo: 'Resumo do dia', tarefas: 'Rotina', habitos: 'Hábitos', treino: 'Treino', financas: 'Finanças', listas: 'Listas', metas: 'Metas', ajustes: 'Ajustes' };
const REPETE = { diario: 'todo dia', semanal: 'toda semana', mensal: 'todo mês', anual: 'todo ano' };

/* ---------- Dados (salvos no aparelho) ---------- */
const CHAVE = 'organiza-dados';
const VERSAO = 1;
function vazio() {
  return {
    v: VERSAO, criado: HOJE, tema: 'auto', cores: { ...CORES_PADRAO },
    tasks: [], habits: [], treino: DIAS.map(() => ({ name: '', ex: [] })), tempos: [],
    pags: [], pagsMes: {}, fixas: [], gastos: [], invs: [], aportes: [], metas: [], metasFin: [], cartoes: [], desafios: [],
    listaTipos: [{ id: 'compras', nome: 'Compras', icone: '🛒', preco: true }], listas: [], corpo: [], corpoMeta: 0, treinoDias: [],
    metaCats: CATS_META.map(([nome, cor]) => ({ nome, cor })),
    backup: { freq: 7, last: null, adiado: null }
  };
}
const centavos = v => Math.round((Number(v) || 0) * 100) / 100; // evita 5099,9999999 ao somar e tirar valores
// Arruma dados antigos ou incompletos (de versões anteriores ou de um backup) para o app não travar
function normaliza(s) {
  const b = vazio(), lista = v => Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : [], obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  const o = { ...b, ...s, cores: { ...b.cores, ...obj(s.cores) }, backup: { ...b.backup, ...obj(s.backup) } };
  ['tasks', 'habits', 'tempos', 'pags', 'fixas', 'gastos', 'invs', 'aportes', 'metas', 'metasFin', 'cartoes', 'listas', 'corpo', 'desafios'].forEach(k => { o[k] = lista(o[k]); });
  o.desafios.forEach(d => { if (!Array.isArray(d.dias)) d.dias = []; });
  o.listaTipos = Array.isArray(s.listaTipos) ? lista(s.listaTipos) : b.listaTipos;
  o.listas.forEach(l => { l.itens = lista(l.itens); });
  o.treinoDias = Array.isArray(o.treinoDias) ? o.treinoDias.filter(d => typeof d === 'string') : [];
  o.habits.forEach(h => { if (!Array.isArray(h.dias)) h.dias = []; });
  o.abasOff = Array.isArray(o.abasOff) ? o.abasOff.filter(k => PARTES.some(([x]) => x === k)) : [];
  o.cartoes.forEach(c => { c.pagas = obj(c.pagas); });
  o.pagsMes = obj(o.pagsMes);
  if (!Array.isArray(o.treino) || o.treino.length !== 7) o.treino = b.treino;
  o.treino = o.treino.map(d => ({ name: d?.name || '', ex: lista(d?.ex) }));
  o.habits.forEach(h => { if (!Array.isArray(h.log)) h.log = []; });
  o.metas.forEach(m => { m.subs = lista(m.subs); m.mesOk = obj(m.mesOk);
    m.subs.forEach(x => { if (x.date && !/^\d{4}-\d\d-\d\d$/.test(x.date)) delete x.date; });
    m.habs = lista(m.habs).filter(x => typeof x.id === 'string'); });
  o.metaCats = lista(Array.isArray(s.metaCats) ? s.metaCats : b.metaCats).filter(c => typeof c.nome === 'string' && c.nome.trim())
    .map(c => ({ nome: c.nome.trim(), cor: /^#[0-9a-f]{6}$/i.test(c.cor) ? c.cor : '#6b7280' }));
  if (!o.metaCats.some(c => c.nome === 'Pessoal')) o.metaCats.push({ nome: 'Pessoal', cor: '#7c3aed' });
  garanteCats(o);
  o.fixas.forEach(f => { f.pagas = obj(f.pagas); f.tarefas = obj(f.tarefas); });
  o.tempos.forEach(t => { if (!Array.isArray(t.dias)) t.dias = []; if (!Array.isArray(t.feitos)) t.feitos = []; if (!Array.isArray(t.hist)) t.hist = []; });
  o.invs.forEach(i => { i.saldo = centavos(i.saldo); });
  // Uma versão de teste guardou "sal" em vez do salário: passa para o primeiro salário cadastrado
  const sal1 = [...o.pags].sort((a, c) => ((a.off || 0) - (c.off || 0)) || a.dia - c.dia)[0]?.id || '';
  [...o.fixas, ...o.gastos, ...o.aportes].forEach(x => { if (x.pag === 'sal') x.pag = sal1; });
  return o;
}
let erroAoCarregar = false;
function carregar() {
  const bruto = localStorage.getItem(CHAVE);
  if (!bruto) return vazio();
  try { const s = JSON.parse(bruto); if (s && s.v) return normaliza(s); } catch (e) { /* tratado abaixo */ }
  // Dados ilegíveis: guarda uma cópia antes de começar de novo, para não perder nada
  try { localStorage.setItem(CHAVE + '-erro-' + Date.now(), bruto); } catch (e) { /* sem espaço */ }
  erroAoCarregar = true;
  return vazio();
}
let avisouErro = false;
function salvar() {
  try { localStorage.setItem(CHAVE, JSON.stringify(S)); avisouErro = false; }
  catch (e) { if (!avisouErro) { avisouErro = true; alert('Não foi possível salvar os dados neste aparelho (pode estar sem espaço). Faça um backup em Ajustes agora.'); } }
}
let S = carregar();
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

/* ---------- Navegação ---------- */
const N = { tab: 'resumo', sub: { tarefas: 'hoje', financas: 'salario', metas: 'meses', treino: 'semana', listas: 'compras' }, det: null, mes: mesKey(HOJE), ano: Number(HOJE.slice(0, 4)) };
const SUB_INICIAL = { tarefas: 'hoje', financas: 'salario', metas: 'meses', treino: 'semana' };
// Abrir uma aba (pela barra de baixo ou tocando no título) sempre leva à tela principal dela
function go(tab) {
  if (tab !== 'resumo' && tab !== 'ajustes' && tab !== 'habitos' && !abaVisivel(tab)) tab = 'resumo'; // aba desligada em Ajustes
  if (tab === 'habitos' && !abaOn('habitos')) tab = 'resumo';
  if (tab === 'habitos') { N.tab = 'tarefas'; N.det = null; N.sub.tarefas = 'habitos'; render(); window.scrollTo(0, 0); return; } // hábitos ficam dentro de Rotina
  N.tab = tab; N.det = null;
  if (SUB_INICIAL[tab]) N.sub[tab] = SUB_INICIAL[tab];
  if (tab === 'financas') N.mes = mesKey(HOJE);
  if (tab === 'metas') { N.ano = Number(HOJE.slice(0, 4)); N.catF = ''; }
  render(); window.scrollTo(0, 0);
}

/* ---------- Regras: salário ---------- */
// Cada entrada do salário: { id, desc, dia, valor, desde, ate }. "desde/ate" = meses em que vale (vazio = sempre).
// Uma entrada "só neste mês" tem desde === ate. Ao mudar uma entrada que se repete, ela é dividida: os meses
// anteriores ficam com o valor antigo e a nova parte (mesmo id) vale a partir do mês aberto.
const pagsDo = mk => [...(S.pagsMes[mk] || S.pags.filter(p => ativa(p, mk)))].sort((a, b) => ((a.off || 0) - (b.off || 0)) || a.dia - b.dia);
const pagLabel = p => p ? `${p.desc ? p.desc + ' · ' : ''}dia ${z(p.dia)}` : '—';
const pagUnico = p => !!(p.desde && p.ate === p.desde);
// Uma parte do salário pode cair em outro mês (ex.: adiantamento dia 20 e o restante dia 05 do mês seguinte).
// "off" = quantos meses depois do mês do salário ela é paga. Ela conta no total do salário do mês, não no mês da data.
const mesDif = (a, b) => (Number(b.slice(0, 4)) - Number(a.slice(0, 4))) * 12 + Number(b.slice(5, 7)) - Number(a.slice(5, 7));
const dataPag = (p, mk) => diaNoMes(mkAdd(mk, p.off || 0), p.dia);
// Despesas e gastos podem sair de um salário (pag = id do salário) ou de um investimento (pag = "inv:<id>").
const invDe = x => typeof x?.pag === 'string' && x.pag.startsWith('inv:') ? S.invs.find(i => i.id === x.pag.slice(4)) || null : null;
const deInv = x => typeof x?.pag === 'string' && x.pag.startsWith('inv:');
const pagDe = (x, mk) => { if (deInv(x) || deCc(x)) return null; const ps = pagsDo(mk); return ps.find(p => p.id === x.pag) || ps[0]; };
const fonteLabel = (x, mk) => deInv(x) ? (invDe(x)?.nome || 'investimento') : deCc(x) ? (ccDe(x)?.nome || 'cartão') : pagLabel(pagDe(x, mk));
const fonteVal = (x, mk) => deInv(x) || deCc(x) ? x.pag : pagDe(x, mk)?.id;
// Tira (sinal 1) ou devolve (sinal -1) o valor ao investimento de onde a despesa/gasto saiu
function usaInv(x, sinal, valor = x.valor) { const inv = invDe(x); if (inv) inv.saldo = centavos((Number(inv.saldo) || 0) - sinal * (Number(valor) || 0)); }
const ativa = (f, mk) => (!f.desde || f.desde <= mk) && (!f.ate || mk <= f.ate);
const fixasDo = mk => [...S.fixas.filter(f => ativa(f, mk)), ...faturasDo(mk)]; // faturas do cartão entram como despesas
const gastosDo = mk => S.gastos.filter(g => g.mes === mk).sort((a, b) => (a.data || '').localeCompare(b.data || ''));
const aportesDo = mk => S.aportes.filter(a => a.mes === mk).sort((a, b) => (a.data || '').localeCompare(b.data || ''));
function calcPag(p, mk) {
  const de = x => pagDe(x, mk)?.id === p.id;
  const fixas = soma(fixasDo(mk).filter(de)), gastos = soma(gastosDo(mk).filter(de)), inv = soma(aportesDo(mk).filter(de));
  return { fixas, gastos, inv, sobra: (Number(p.valor) || 0) - fixas - gastos - inv };
}
// Total do mês: soma de todos os salários menos tudo o que sai deles (o que sai de investimento não entra)
function totalMes(mk) {
  const ps = pagsDo(mk), sal = x => !deInv(x) && !deCc(x) && ps.length;
  const fixas = soma(fixasDo(mk).filter(sal)), gastos = soma(gastosDo(mk).filter(sal)), inv = soma(aportesDo(mk).filter(sal)), rec = soma(ps);
  return { rec, fixas, gastos, inv, sobra: rec - fixas - gastos - inv };
}
/* ---------- Próximos salários (Finanças sem mês) ---------- */
// Cada parte do salário aparece na sua próxima data (hoje ou depois). Quando a data passa, ela avança sozinha
// para o mês seguinte. Cada despesa/gasto/aporte guarda o mês do salário que vai pagá-lo (mk).
function proxOc(pid) {
  const h = mesKey(HOJE);
  for (let k = -2; k <= 14; k++) { const mk = mkAdd(h, k), p = pagsDo(mk).find(x => x.id === pid); if (p && dataPag(p, mk) >= HOJE) return mk; }
  return null;
}
function ocorrencias() {
  const h = mesKey(HOJE), vistos = new Set(), out = [];
  for (let k = -2; k <= 14; k++) {
    const mk = mkAdd(h, k);
    pagsDo(mk).forEach(p => { if (vistos.has(p.id) || dataPag(p, mk) < HOJE) return; vistos.add(p.id); out.push({ p, mk, data: dataPag(p, mk) }); });
  }
  return out.sort((a, b) => a.data.localeCompare(b.data));
}
// De qual salário (id) ou investimento ("inv:<id>") sai um item, no mês de salário mk
const fontePagId = (x, mk) => deInv(x) || deCc(x) ? x.pag : pagDe(x, mk)?.id;
// O que entra agora: o que é dos próximos salários + o que sai de investimento a partir deste mês
function janela() {
  const h = mesKey(HOJE), ocs = ocorrencias(), fx = [], gs = [], ap = [];
  ocs.forEach(o => {
    const de = x => !deInv(x) && pagDe(x, o.mk)?.id === o.p.id;
    fixasDo(o.mk).filter(de).forEach(f => fx.push({ f, mk: o.mk }));
    gastosDo(o.mk).filter(de).forEach(g => gs.push(g));
    aportesDo(o.mk).filter(de).forEach(a => ap.push(a));
  });
  fixasDo(h).filter(deInv).forEach(f => fx.push({ f, mk: h }));
  S.gastos.filter(g => deInv(g) && g.mes >= h).forEach(g => gs.push(g));
  return { ocs, fx, gs: gs.sort((a, b) => (a.data || '').localeCompare(b.data || '')), ap: ap.sort((a, b) => (a.data || '').localeCompare(b.data || '')) };
}
function totalJanela(J = janela()) {
  const sal = x => !deInv(x);
  const rec = soma(J.ocs, o => o.p.valor), fixas = soma(J.fx.filter(x => sal(x.f)), x => x.f.valor), gastos = soma(J.gs.filter(sal)), inv = soma(J.ap);
  return { rec, fixas, gastos, inv, sobra: rec - fixas - gastos - inv };
}
// O que era de um salário que já passou (até 2 meses atrás) e ficou sem marcar como pago/gasto/feito
function pendentes() {
  const h = mesKey(HOJE), atual = {}, fx = [], gs = [], ap = [];
  ocorrencias().forEach(o => { atual[o.p.id] = o.mk; });
  for (let k = -2; k <= 0; k++) {
    const mk = mkAdd(h, k);
    pagsDo(mk).forEach(p => {
      if ((atual[p.id] && mk >= atual[p.id]) || dataPag(p, mk) >= HOJE) return;
      const de = x => !deInv(x) && pagDe(x, mk)?.id === p.id;
      fixasDo(mk).filter(f => de(f) && !f.pagas?.[mk]).forEach(f => fx.push({ f, mk }));
      gastosDo(mk).filter(g => de(g) && !g.feito).forEach(g => gs.push(g));
      aportesDo(mk).filter(a => de(a) && !aporteFeito(a)).forEach(a => ap.push(a));
    });
    if (k < 0) {
      fixasDo(mk).filter(f => deInv(f) && !f.pagas?.[mk]).forEach(f => fx.push({ f, mk }));
      gastosDo(mk).filter(g => deInv(g) && !g.feito).forEach(g => gs.push(g));
    }
  }
  return { fx, gs, ap };
}
// Em qual mês de salário entra um item com esta data, saindo deste salário: nunca antes do próximo salário dele
function refPara(pid, data) {
  if (!data) return mesKey(HOJE);
  if (typeof pid === 'string' && (pid.startsWith('inv:') || pid.startsWith('cc:'))) return mesKey(data);
  let m = mesKey(data);
  const p = pagsDo(m).find(x => x.id === pid);
  if (p && dataPag(p, m) > data) m = mkAdd(m, -1); // antes do dia do salário: ainda é o salário anterior
  const prox = proxOc(pid);
  return prox && prox > m ? prox : m;
}
// Data sugerida para um item novo deste salário: o dia do próximo salário (ou hoje, se já passou)
function dataSugerida(pid) {
  const mk = pid && proxOc(pid), p = mk && pagsDo(mk).find(x => x.id === pid);
  const d = p ? dataPag(p, mk) : HOJE;
  return d > HOJE ? d : HOJE;
}
function pagAtual() {
  const ps = pagsDo(mesKey(HOJE)); if (!ps.length) return null;
  const d = toD(HOJE).getDate();
  return [...ps].reverse().find(p => p.dia <= d) || ps[0];
}
const PAG_OPTS = () => ocorrencias().map(({ p }) => p).map(p => [p.id, p.desc ? `${p.desc} (dia ${z(p.dia)})` : `Salário dia ${z(p.dia)}`]);
const FONTE_OPTS = (cartao = false) => [...PAG_OPTS(), ...S.invs.map(i => ['inv:' + i.id, `${i.nome} (investimento)`]), ...(cartao ? S.cartoes.map(c => ['cc:' + c.id, `${c.nome} (cartão)`]) : [])];
const CATS = ['Moradia', 'Alimentação', 'Transporte', 'Saúde', 'Lazer', 'Contas', 'Pessoal', 'Educação', 'Outros'].map(c => [c, c]);

/* ---------- Cartão de crédito ---------- */
// Compras no cartão são gastos com pag "cc:<id do cartão>". Elas não saem do salário na hora:
// cada parcela entra numa fatura, e a fatura vira uma despesa do salário escolhido no cartão.
// Uma fatura é identificada pelo mês em que ela fecha (fk).
const deCc = x => typeof x?.pag === 'string' && x.pag.startsWith('cc:');
const ccDe = x => deCc(x) ? S.cartoes.find(c => c.id === x.pag.slice(3)) || null : null;
const diaC = (n, pad = 1) => Math.min(31, Math.max(1, Number(n) || pad));
const fatDaCompra = (c, data) => Number(data.slice(8)) < diaC(c.fecha) ? mesKey(data) : mkAdd(mesKey(data), 1);
const fechaFat = (c, fk) => diaNoMes(fk, diaC(c.fecha));
const vencFat = (c, fk) => diaNoMes(diaC(c.vence) > diaC(c.fecha) ? fk : mkAdd(fk, 1), diaC(c.vence));
const nParc = g => Math.min(48, Math.max(1, Math.round(Number(g.parc) || 1)));
// Valor de cada parcela (a última leva os centavos que sobram)
function valorParc(g, i) {
  const n = nParc(g), tot = Number(g.valor) || 0, base = Math.floor(tot * 100 / n) / 100;
  return i === n - 1 ? centavos(tot - base * (n - 1)) : base;
}
const comprasDo = c => S.gastos.filter(g => g.pag === 'cc:' + c.id && g.data);
function itensFatura(c, fk) {
  const out = [];
  comprasDo(c).forEach(g => { const i = mkDif(fk, fatDaCompra(c, g.data)), n = nParc(g); if (i >= 0 && i < n) out.push({ g, i, n, valor: valorParc(g, i) }); });
  return out.sort((a, b) => a.g.data.localeCompare(b.g.data));
}
// Mês do salário que paga uma conta com vencimento em "data": o último salário que cai até essa data
function salMesPara(pid, data) {
  let m = mesKey(data);
  for (let k = 0; k < 3; k++) { const p = pagsDo(m).find(x => x.id === pid); if (p && dataPag(p, m) > data) m = mkAdd(m, -1); else break; }
  return m;
}
const fatId = (c, fk) => `fat:${c.id}:${fk}`;
// Fatura como uma despesa (só para mostrar e somar; os dados ficam no cartão e nas compras)
function fatComoFixa(c, fk, mk) {
  const due = vencFat(c, fk), it = itensFatura(c, fk);
  return { id: fatId(c, fk), fat: { cid: c.id, fk }, desc: `Fatura ${c.nome}`, valor: centavos(soma(it)), dia: Number(due.slice(8)), voff: mkDif(mesKey(due), mk),
    pag: c.pag, cat: 'Contas', desde: mk, ate: mk, pagas: c.pagas?.[fk] ? { [mk]: true } : {}, tarefas: {} };
}
function faturasDo(mk) {
  const out = [];
  S.cartoes.forEach(c => { for (let k = -1; k <= 3; k++) {
    const fk = mkAdd(mk, k);
    if (salMesPara(c.pag, vencFat(c, fk)) === mk && itensFatura(c, fk).length) out.push(fatComoFixa(c, fk, mk));
  } });
  return out;
}
// Limite usado: todas as parcelas de faturas ainda não pagas
function limiteUsado(c) {
  let u = 0;
  comprasDo(c).forEach(g => { const f0 = fatDaCompra(c, g.data); for (let i = 0; i < nParc(g); i++) if (!c.pagas?.[mkAdd(f0, i)]) u += valorParc(g, i); });
  return centavos(u);
}
function marcaFatura(id) {
  const [, cid, fk] = id.split(':'), c = S.cartoes.find(x => x.id === cid); if (!c) return;
  c.pagas = c.pagas || {}; if (c.pagas[fk]) delete c.pagas[fk]; else c.pagas[fk] = true;
}
const limiteHtml = c => { if (!(Number(c.limite) > 0)) return '';
  const u = limiteUsado(c), L = Number(c.limite), pct = Math.min(100, Math.round(u / L * 100));
  return `<div class="bar"><i style="width:${pct}%;${u > L ? 'background:var(--bad)' : ''}"></i></div><div class="row mu"><span>Usado ${money(u)}</span><span class="${u > L ? 'bad' : ''}">Disponível ${money(L - u)}</span></div>`; };

const telaCartoes = top => {
  if (!S.cartoes.length) return top + `<div class="card"><b>Cartão de crédito</b><div class="mu" style="margin:4px 0 10px">Cadastre seu cartão com o dia que a fatura fecha e o dia que vence. As compras (à vista ou parceladas) vão para a fatura certa, e a fatura entra como uma conta do salário que você escolher.</div><button class="btn p" data-a="ncc">Cadastrar cartão</button></div>`;
  return top + S.cartoes.map(c => {
    const fa = fatDaCompra(c, HOJE), ant = mkAdd(fa, -1), itA = itensFatura(c, ant), itF = itensFatura(c, fa);
    const fechadaAPagar = itA.length && !c.pagas?.[ant];
    return `<div class="card click" data-a="cc" data-id="${c.id}"><div class="row"><b>${esc(c.nome)}</b><span class="mu">›</span></div>
      ${fechadaAPagar ? `<div class="ln"><span class="mu">Fatura fechada · vence ${dataBR(vencFat(c, ant))}</span><b class="bad">${money(soma(itA))}</b></div>` : ''}
      <div class="ln"><span class="mu">Fatura aberta · fecha ${dataBR(fechaFat(c, fa))}</span><b>${money(soma(itF))}</b></div>
      ${limiteHtml(c)}</div>`; }).join('') +
    '<button class="link" data-a="ncc">+ Cartão</button>';
};
const telaCartao = () => {
  const c = S.cartoes.find(x => x.id === N.det.cartao);
  if (!c) { N.det = null; return V.financas(); }
  const fa = fatDaCompra(c, HOJE), p = S.pags.find(x => x.id === c.pag);
  const fks = []; for (let k = -3; k <= 48; k++) { const fk = mkAdd(fa, k); if (itensFatura(c, fk).length && (k >= -1 || !c.pagas?.[fk])) fks.push(fk); }
  return `<button class="back" data-a="back">‹ Cartões</button><div class="big">${esc(c.nome)}</div>
    <div class="mu" style="margin-bottom:10px">Fecha dia ${z(diaC(c.fecha))} · vence dia ${z(diaC(c.vence))} · paga com ${esc(p ? pagLabel(p) : 'salário')}</div>
    ${Number(c.limite) > 0 ? `<div class="card"><div class="row"><span class="mu">Limite</span><b>${money(c.limite)}</b></div>${limiteHtml(c)}</div>` : ''}
    <div class="row" style="margin:4px 4px 0"><button class="link" style="padding:0" data-a="ecc" data-id="${c.id}">✎ Editar cartão</button><button class="link" style="padding:0" data-a="ncp" data-id="${c.id}">+ Compra</button></div>` +
    (fks.length ? fks.map(fk => {
      const it = itensFatura(c, fk), pg = !!c.pagas?.[fk], aberta = fk >= fa, late = !pg && !aberta && vencFat(c, fk) < HOJE;
      const st = pg ? '<span class="ok">Paga</span>' : aberta ? (fk === fa ? 'Aberta' : 'Próxima') : late ? '<span class="late">Atrasada</span>' : 'Fechada · a pagar';
      return `<div class="sub"><span>Fatura que vence ${dataBR(vencFat(c, fk))}</span><span>${money(soma(it))}</span></div>
        <div class="card ${pg ? 'done' : ''}"><div class="item"><button class="ck ${pg ? 'on' : ''}" data-a="pf" data-id="${fatId(c, fk)}" aria-label="Marcar fatura como paga">${pg ? '✓' : ''}</button>
        <div class="grow"><div class="ttl">${st}</div><div class="mu">${aberta ? 'fecha ' + dataBR(fechaFat(c, fk)) + ' · ' : ''}${plural(it.length, 'compra', 'compras')}</div></div></div>
        ${it.map(x => `<div class="ln click" data-a="eg" data-id="${x.g.id}"><span>${esc(x.g.desc)}<span class="mu"> · ${x.n > 1 ? `${x.i + 1}/${x.n}` : 'à vista'} · ${dataBR(x.g.data)}</span></span><span>${num(x.valor)}</span></div>`).join('')}</div>`;
    }).join('') : '<div class="mu" style="margin:10px 4px">Nenhuma compra. Toque em + Compra para lançar.</div>');
};
function cartaoForm(c) {
  const opts = PAG_OPTS();
  if (!opts.length) { alert('Cadastre primeiro o seu salário. A fatura do cartão sai dele.'); return; }
  const x = c || { nome: '', fecha: 1, vence: 10, limite: '', pag: opts[0][0] };
  form(c ? 'Editar cartão' : 'Novo cartão', [
    { k: 'nome', label: 'Nome do cartão', value: x.nome, req: true },
    { k: 'fecha', label: 'Dia que fecha', type: 'number', value: x.fecha, min: 1, max: 31, half: true },
    { k: 'vence', label: 'Dia que vence', type: 'number', value: x.vence, min: 1, max: 31, half: true },
    { k: 'limite', label: 'Limite (opcional)', type: 'money', value: x.limite },
    { k: 'pag', label: 'Pagar a fatura com qual salário', type: 'select', value: x.pag, options: opts }
  ], { extra: '<div class="mu">Compras feitas no dia que fecha ou depois vão para a fatura seguinte. A fatura entra como uma conta do salário escolhido e vira a tarefa "Pagar fatura" no dia do vencimento.</div>',
    save: o => { const d = { nome: o.nome, fecha: diaC(o.fecha), vence: diaC(o.vence, 10), limite: o.limite, pag: o.pag };
      if (c) Object.assign(c, d); else S.cartoes.push({ id: uid(), pagas: {}, ...d }); },
    del: c ? () => { S.gastos = S.gastos.filter(g => g.pag !== 'cc:' + c.id); S.cartoes = S.cartoes.filter(y => y !== c); N.det = null; } : null,
    delMsg: 'Excluir este cartão e todas as compras dele?' });
}

/* ---------- Regras: despesa fixa vira tarefa "Pagar" ---------- */
function atualizaTarefaFixa(f, t) {
  t.title = `Pagar ${f.desc}`;
  t.desc = `${money(f.valor)} · ${fonteLabel(f, t.mes)}`;
  t.date = vencFixa(f, t.mes);
  t.done = !!(f.pagas && f.pagas[t.mes]);
  t.lista = t.date <= addDays(HOJE, 7) ? 'semana' : 'mes';
}
// Gastos e investimentos com data aparecem em Tarefas. Eles são lidos direto de Finanças a cada vez,
// então qualquer mudança lá (valor, data, origem, marcar como feito) aparece aqui na hora.
function tarefasFin() {
  const de = mesKey(HOJE), ate = mkAdd(de, 1), l = [];
  const entra = (d, feito) => d && mesKey(d) >= de && mesKey(d) <= ate && (!feito || d >= HOJE);
  S.cartoes.forEach(c => { for (let k = -1; k <= 1; k++) { const fk = mkAdd(fatDaCompra(c, HOJE), k), d = vencFat(c, fk), it = itensFatura(c, fk), pg = !!c.pagas?.[fk];
    if (it.length && entra(d, pg)) l.push({ id: fatId(c, fk), rid: fatId(c, fk), ck: 'pf', ed: 'ef', tipo: 'fatura do cartão', title: `Pagar fatura ${c.nome}`, desc: `R$ ${num(soma(it))} · ${pagLabel(S.pags.find(p => p.id === c.pag))}`, date: d, done: pg }); } });
  S.gastos.forEach(g => { if (!deCc(g) && entra(g.data, g.feito)) l.push({ id: 'g' + g.id, rid: g.id, ck: 'tg', ed: 'eg', tipo: 'gasto', title: `Gastar: ${g.desc}`, desc: `${money(g.valor)} · ${fonteLabel(g, g.mes)}`, date: g.data, done: !!g.feito }); });
  S.aportes.forEach(a => { if (entra(a.data, aporteFeito(a))) l.push({ id: 'a' + a.id, rid: a.id, ck: 'tap', ed: 'ea', tipo: 'investimento', title: `Investir: ${S.invs.find(i => i.id === a.inv)?.nome || 'investimento'}`, desc: `${money(a.valor)} · de ${pagLabel(pagDe(a, a.mes))}`, date: a.data, done: aporteFeito(a) }); });
  l.forEach(t => { t.lista = t.date <= addDays(HOJE, 7) ? 'semana' : 'mes'; });
  return l;
}
// Tarefas de uma meta com data: aparecem na Rotina no dia certo. É a própria tarefa da meta (não uma cópia).
function tarefasMeta() {
  if (!abaOn('metas')) return [];
  return S.metas.flatMap(m => m.subs.filter(x => x.date && (!x.done || x.date >= HOJE)).map(x => ({ id: 'm' + x.id, rid: m.id + '|' + x.id, ck: 'tsubr', ed: 'esubr', tipo: 'meta: ' + esc(m.nome),
    title: x.n, desc: '', date: x.date, done: !!x.done, lista: x.date <= addDays(HOJE, 7) ? 'semana' : 'mes' })));
}
const subDe = rid => { const [mi, si] = rid.split('|'), m = S.metas.find(x => x.id === mi); return [m, m?.subs.find(x => x.id === si)]; };
// Com Finanças desligada, as tarefas automáticas dela (Pagar conta, Pagar fatura, Gastar, Investir) não aparecem
const todasTarefas = () => [...(abaOn('financas') ? [...S.tasks, ...tarefasFin()] : S.tasks.filter(t => !t.fixa)), ...tarefasMeta()];
function syncFixas() {
  const mks = [mesKey(HOJE), mkAdd(mesKey(HOJE), 1)];
  S.fixas.forEach(f => {
    f.pagas = f.pagas || {}; f.tarefas = f.tarefas || {};
    mks.forEach(mk => {
      if (!ativa(f, mk) || f.tarefas[mk]) return;
      f.tarefas[mk] = 1; // cria só uma vez por mês: se você apagar a tarefa, ela não volta
      const t = { id: uid(), fixa: f.id, mes: mk, repeat: 'nao', lista: 'mes', done: false };
      atualizaTarefaFixa(f, t); S.tasks.push(t);
    });
    S.tasks.filter(t => t.fixa === f.id).forEach(t => atualizaTarefaFixa(f, t));
  });
}
function marcaPaga(f, mk, v) {
  f.pagas = f.pagas || {};
  if (!!f.pagas[mk] !== !!v) usaInv(f, v ? 1 : -1); // paga com investimento: sai do saldo
  if (v) f.pagas[mk] = true; else delete f.pagas[mk];
  S.tasks.filter(t => t.fixa === f.id && t.mes === mk).forEach(t => atualizaTarefaFixa(f, t));
}

/* ---------- Regras: tarefas, hábitos, treino, metas ---------- */
function toggleTask(t) {
  if (t.fixa) { const f = S.fixas.find(x => x.id === t.fixa); if (f) { marcaPaga(f, t.mes, !t.done); return; } }
  t.done = !t.done;
  if (t.done && t.repeat && t.repeat !== 'nao') {
    const next = t.repeat === 'diario' ? addDays(t.date, 1) : t.repeat === 'semanal' ? addDays(t.date, 7) : t.repeat === 'mensal' ? addMonths(t.date, 1) : addMonths(t.date, 12);
    if (!t.prox || !S.tasks.some(x => x.id === t.prox)) {
      const n = { ...t, id: uid(), date: next, done: false, prox: null, lista: next <= addDays(HOJE, 7) ? 'semana' : 'mes' };
      t.prox = n.id; S.tasks.push(n);
    }
  }
}
// Sequência: conta os dias seguidos em que o hábito foi feito (pulando os dias em que ele não vale)
function streak(h) {
  const vale = d => !(h.dias || []).length || h.dias.includes(diaSemana(d));
  let n = 0, k = HOJE, lim = 0;
  if (!h.log.includes(k)) k = addDays(k, -1);
  while (lim++ < 3700) { if (h.inicio && k < h.inicio) break; if (!vale(k)) { k = addDays(k, -1); continue; } if (!h.log.includes(k)) break; n++; k = addDays(k, -1); }
  return n;
}
const exFeito = e => e.feito === segundaDa(HOJE); // a marca de feito vale só para a semana atual
// Meta do ano todo com "meta de cada mês" (m.mensal): aparece em cada mês a partir de m.mesIni, como uma submeta. m.mesOk[mês] = concluída naquele mês
const mesesDaMeta = m => m.mes === 'ano' && m.mensal ? Array.from({ length: 12 - (m.mesIni || 0) }, (_, k) => k + (m.mesIni || 0)) : [];
const mensaisDo = i => metasDoAno().filter(m => mesesDaMeta(m).includes(i));
const mensalCard = (m, i, past) => { const ok = !!m.mesOk?.[i], fail = past && !ok;
  return `<div class="card ${ok ? 'done' : fail ? 'fail' : ''}"><div class="item"><button class="ck ${ok ? 'on' : ''}" data-a="tmes" data-id="${m.id}" data-m="${i}" aria-label="Concluir">${ok ? '✓' : ''}</button>
  <div class="grow click" data-a="meta" data-id="${m.id}"><div class="ttl">${esc(m.mensal)}</div><div class="mu">Parte da meta do ano: ${esc(m.nome)}${fail ? ' · <span class="bad">não concluída</span>' : ''}</div></div></div></div>`; };
// Hábitos de uma meta: m.habs = [{ id, de }], "de" = dia em que começou a contar. Basta cumprir 80% dos dias planejados no período da meta.
// m.hab + m.alvo é a forma antiga (um hábito com número de vezes) e continua valendo.
const META_HAB = 80;
function habsDaMeta(m) {
  const [ini, fim] = periodoMeta(m), l = [];
  const parte = (h, de, alvo, plano) => { const f = contaHab(h, de, fim); l.push({ h, f, alvo, plano, ok: alvo > 0 && f >= alvo, frac: alvo ? Math.min(1, f / alvo) : 0 }); };
  const ant = m.hab && Number(m.alvo) > 0 ? S.habits.find(h => h.id === m.hab) : null;
  if (ant) parte(ant, ini, Number(m.alvo), 0);
  (m.habs || []).forEach(x => { const h = S.habits.find(y => y.id === x.id); if (!h || h === ant) return;
    const de = x.de > ini && x.de <= fim ? x.de : ini; let n = 0;
    for (let d = de; d <= fim; d = addDays(d, 1)) if (habNoDia(h, d)) n++;
    parte(h, de, Math.ceil(n * META_HAB / 100), n); });
  return l;
}
// Progresso: cada tarefa, cada hábito e cada mês (meta do ano) vale uma parte igual
function metaInfo(m) {
  const habs = habsDaMeta(m).filter(x => x.alvo), ms = mesesDaMeta(m);
  const fr = [...habs.map(x => x.frac), ...m.subs.map(x => x.done ? 1 : 0), ...ms.map(k => m.mesOk?.[k] ? 1 : 0)], tot = fr.length;
  if (!tot) return { tot: 0, feitos: 0, done: !!m.done, pct: m.done ? 100 : 0, txt: 'Sem tarefas ou hábitos' };
  const feitos = fr.filter(x => x >= 1).length, done = feitos === tot, pct = done ? 100 : Math.min(99, Math.round(fr.reduce((x, y) => x + y, 0) / tot * 100));
  if (tot === 1 && habs.length) { const x = habs[0], f = Math.min(x.f, x.alvo); return { tot: x.alvo, feitos: f, done, pct, txt: `Hábito "${esc(x.h.name)}" · ${f} de ${plural(x.alvo, 'dia', 'dias')}` }; }
  return { tot, feitos, done, pct, txt: `${feitos} de ${plural(tot, 'etapa', 'etapas')}` };
}
const anoAtual = () => Number(HOJE.slice(0, 4));
const mesAtual = () => Number(HOJE.slice(5, 7)) - 1;
const mesPassou = i => N.ano < anoAtual() || (N.ano === anoAtual() && i < mesAtual());
const metasDoAno = () => S.metas.filter(m => (m.ano || anoAtual()) === N.ano);

/* ---------- Backup ---------- */
const temDados = () => S.tasks.length + S.listas.length + S.corpo.length + S.habits.length + S.fixas.length + S.gastos.length + S.metas.length + S.desafios.length + S.invs.length + S.pags.length + S.tempos.length + S.treino.reduce((s, d) => s + d.ex.length, 0) > 0;
function precisaBackup() {
  const b = S.backup;
  if (!b.freq || !temDados() || (b.adiado && HOJE < b.adiado)) return false;
  const ref = b.last ? key(new Date(b.last)) : S.criado;
  return diasEntre(ref, HOJE) >= b.freq;
}
function baixar(blob, nome) {
  const u = URL.createObjectURL(blob); const l = document.createElement('a');
  l.href = u; l.download = nome; document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
}
function backupFeito() { S.backup.last = new Date().toISOString(); S.backup.adiado = null; render(); note('Backup salvo'); }
function exportar() {
  const nome = `organiza-backup-${HOJE}.json`;
  const texto = JSON.stringify(S, null, 1);
  const file = new File([texto], nome, { type: 'application/json' });
  // No iPhone abre o menu de compartilhar: escolha "Salvar em Arquivos" (iCloud Drive).
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    navigator.share({ files: [file], title: nome }).then(backupFeito).catch(e => { if (e.name === 'AbortError') note('Backup cancelado'); else { baixar(file, nome); backupFeito(); } });
  } else { baixar(file, nome); backupFeito(); }
}
// Arquivo de plano (metas, hábitos e tarefas prontos): soma ao que já existe, sem apagar nada. O que já foi somado antes não repete.
function somaPlano(d) {
  const p = normaliza({ metas: d.metas, habits: d.habits, tasks: d.tasks });
  const novos = k => p[k].filter(x => /^[\w-]{1,60}$/.test(x.id) && !S[k].some(y => y.id === x.id));
  const m = novos('metas'), h = novos('habits'), t = novos('tasks');
  if (!m.length && !h.length && !t.length) { alert('Tudo deste plano já está no app.'); return; }
  if (!confirm(`Adicionar ${plural(m.length, 'meta', 'metas')}, ${plural(h.length, 'hábito', 'hábitos')} e ${plural(t.length, 'tarefa', 'tarefas')}? Nada do que você já tem será apagado.`)) return;
  S.metas.push(...m); garanteCats(S); S.habits.push(...h); S.tasks.push(...t);
  if (m.length) N.ano = m[0].ano || N.ano;
  N.det = null; render(); note('Plano adicionado');
}
function importar(file) {
  const r = new FileReader();
  r.onload = () => {
    let d; try { d = JSON.parse(r.result); } catch (e) { alert('Este arquivo não é um backup do Organiza.'); return; }
    if (d && d.tipo === 'organiza-plano') { somaPlano(d); return; }
    if (!d || !d.v || !Array.isArray(d.tasks)) { alert('Este arquivo não é um backup do Organiza.'); return; }
    if (!confirm('Substituir todos os dados atuais pelos dados deste backup?')) return;
    try { localStorage.setItem(CHAVE + '-antes-de-restaurar', JSON.stringify(S)); } catch (e) { /* sem espaço */ }
    S = normaliza(d); N.det = null; render(); note('Backup restaurado');
  };
  r.readAsText(file);
}
function lembreteBackup() {
  const f = $('#frm');
  const quando = S.backup.last ? `Último backup: ${fmtDate(key(new Date(S.backup.last)))}.` : 'Você ainda não fez nenhum backup.';
  f.innerHTML = `<h2>Faça seu backup</h2><div class="mu">${quando} Seus dados ficam só neste iPhone. Salve uma cópia no app Arquivos ou no iCloud Drive.</div>
    <div class="acts"><button type="button" class="btn" data-x="1">Agora não</button><span class="g"></span><button type="button" class="btn p" data-s="1">Salvar agora</button></div>`;
  f.onsubmit = e => e.preventDefault();
  f.onclick = e => {
    if (e.target.dataset.x) { S.backup.adiado = addDays(HOJE, 1); $('#dlg').close(); render(); }
    if (e.target.dataset.s) { $('#dlg').close(); exportar(); }
  };
  $('#dlg').showModal();
}

/* ---------- Formulário genérico ---------- */
// Campo de tempo: os 2 últimos números são os segundos (130 → 1:30). Também aceita "1:30".
function lerTempo(t) { t = String(t || ''); if (t.includes(':')) { const [m, s] = t.split(':'); return (Number(m) || 0) * 60 + (Number(s) || 0); } const n = Number(t.replace(/\D/g, '')) || 0; return Math.floor(n / 100) * 60 + n % 100; }
const tempoCampo = s => { s = Math.round(Number(s) || 0); return `${Math.floor(s / 60)}:${z(s % 60)}`; };
const catOpcao = (c, v, k) => `<label class="catop"><input type="radio" name="${k}" value="${esc(c.nome)}" ${c.nome === v ? 'checked' : ''}><span><i class="dot" style="background:${c.cor}"></i>${esc(c.nome)}</span></label>`;
const coresHtml = (k, v) => `<div class="swatches">${PALETA_CAT.map(c => `<label class="swr"><input type="radio" name="${k}" value="${c}" aria-label="Cor ${c}" ${c === v ? 'checked' : ''}><span style="background:${c}"></span></label>`).join('')}</div>`;
function form(title, fields, { save, del, delMsg = 'Excluir este item?', extra = '' }) {
  const f = $('#frm');
  const input = x => {
    const v = x.value ?? '';
    if (x.type === 'select') return `<select name="${x.k}">${x.options.map(([ov, ol]) => `<option value="${esc(ov)}" ${String(ov) === String(v) ? 'selected' : ''}>${esc(ol)}</option>`).join('')}</select>`;
    if (x.type === 'money') return `<input name="${x.k}" type="text" inputmode="numeric" class="money" placeholder="R$ 0,00" value="${v !== '' && v != null && Number(v) ? esc(money(v)) : ''}" ${x.req ? 'required' : ''}>`;
    // número com vírgula (ex.: 12,5 kg). O campo "number" do iPhone em português perde o valor quando tem vírgula.
    if (x.type === 'dec') return `<input name="${x.k}" type="text" inputmode="decimal" value="${v === '' || v == null ? '' : esc(String(v).replace('.', ','))}" placeholder="0">`;
    // tempo em min:seg (digite 130 → 1:30)
    if (x.type === 'tempo') return `<input name="${x.k}" type="text" inputmode="numeric" class="tempo" placeholder="0:00" value="${Number(v) ? tempoCampo(v) : ''}">`;
    if (x.type === 'dias') return `<div class="chips">${DIAS.map((d, i) => `<label class="chip"><input type="checkbox" name="${x.k}" value="${i}" ${(v || []).includes(i) ? 'checked' : ''}>${d.slice(0, 3)}</label>`).join('')}</div>`;
    if (x.type === 'cats') return `<div class="cats">${x.options.map(c => catOpcao(c, v, x.k)).join('')}</div>`;
    if (x.type === 'cor') return coresHtml(x.k, v);
    if (x.type === 'textarea') return `<textarea name="${x.k}" rows="2">${esc(v)}</textarea>`;
    const nm = x.type === 'number' ? ` inputmode="${x.step ? 'decimal' : 'numeric'}"` : '';
    return `<input name="${x.k}" type="${x.type || 'text'}" value="${esc(v)}"${nm} ${x.step ? `step="${x.step}"` : ''} ${x.min != null ? `min="${x.min}"` : ''} ${x.max != null ? `max="${x.max}"` : ''} ${x.req ? 'required' : ''}>`;
  };
  const rows = [];
  for (let i = 0; i < fields.length; i++) {
    const x = fields[i];
    if (x.half && fields[i + 1]?.half) { const y = fields[++i]; rows.push(`<div class="two"><label>${x.label}${input(x)}</label><label>${y.label}${input(y)}</label></div>`); }
    else rows.push(['dias', 'cats', 'cor'].includes(x.type) ? `<div class="campo">${x.label}${input(x)}</div>` : `<label>${x.label}${input(x)}</label>`);
  }
  f.innerHTML = `<h2>${esc(title)}</h2>${rows.join('')}${extra}<div class="acts">${del ? '<button type="button" class="btn d" data-a="del">Excluir</button>' : ''}<span class="g"></span><button type="button" class="btn" data-a="x">Cancelar</button><button class="btn p">Salvar</button></div>`;
  f.onsubmit = e => {
    e.preventDefault();
    const o = {}; fields.forEach(x => { const el = f.elements[x.k]; o[x.k] = x.type === 'number' ? (el.value === '' ? 0 : Number(el.value)) : x.type === 'money' ? parseMoney(el.value) : x.type === 'dec' ? (Number(el.value.trim().replace(',', '.')) || 0) : x.type === 'tempo' ? lerTempo(el.value) : x.type === 'dias' ? [...f.querySelectorAll(`input[name="${x.k}"]:checked`)].map(c => Number(c.value)) : el.value.trim(); });
    if (save(o) !== false) { $('#dlg').close(); render(); }
  };
  f.onclick = e => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'x') $('#dlg').close();
    if (a === 'del' && confirm(delMsg)) { del(); $('#dlg').close(); render(); }
  };
  $('#dlg').showModal();
}

/* ---------- Metas financeiras: simulação com juros compostos ---------- */
// Rendimento ao ano (%) vira taxa ao mês. Valor no futuro = já tenho × (1+r)^n + aporte × ((1+r)^n − 1) / r
const taxaMes = aa => Math.pow(1 + (Number(aa) || 0) / 100, 1 / 12) - 1;
const jaTenho = m => m.usaInv === 'sim' ? soma(S.invs, i => i.saldo) : (Number(m.atual) || 0);
const mesesAte = d => { const h = toD(HOJE), a = toD(d); return Math.max(0, (a.getFullYear() - h.getFullYear()) * 12 + a.getMonth() - h.getMonth()); };
function futuro(p, a, r, n) { const f = Math.pow(1 + r, n); return p * f + (r ? a * (f - 1) / r : a * n); }
function simula(m) {
  const P = jaTenho(m), T = Number(m.alvo) || 0, r = taxaMes(m.taxa), A = Number(m.aporte) || 0, n = m.prazo ? mesesAte(m.prazo) : 0;
  const falta = Math.max(0, T - P), pct = T ? Math.min(100, Math.round(P / T * 100)) : 0;
  let precisa = null; // quanto investir por mês para chegar no prazo
  if (n > 0 && falta > 0) { const f = Math.pow(1 + r, n); precisa = Math.max(0, r ? (T - P * f) * r / (f - 1) : (T - P) / n); }
  let chega = null; // com o aporte informado, em quantos meses chega
  if (falta > 0 && (A > 0 || (r > 0 && P > 0))) { for (let k = 1; k <= 1200; k++) if (futuro(P, A, r, k) >= T) { chega = k; break; } }
  return { P, T, r, A, n, falta, pct, precisa, chega, noPrazo: n > 0 ? futuro(P, A, r, n) : null };
}
const mesesTxt = k => { const a = Math.floor(k / 12), m = k % 12; return [a ? plural(a, 'ano', 'anos') : '', m ? plural(m, 'mês', 'meses') : ''].filter(Boolean).join(' e '); };
const mesDaqui = k => { const d = toD(HOJE); d.setMonth(d.getMonth() + k); return MESES[d.getMonth()].toLowerCase() + ' de ' + d.getFullYear(); };
const telaMetasFin = () => {
  if (!S.metasFin.length) return `<div class="card"><b>Metas de dinheiro</b><div class="mu" style="margin:4px 0 10px">Ex.: juntar R$ 20.000 para uma viagem até dezembro de 2027. Você informa quanto já tem, quanto vai investir por mês e o rendimento, e o app simula quando você chega lá.</div><button class="btn p" data-a="nmf">Criar meta</button></div>`;
  return S.metasFin.map(m => { const s = simula(m), ok = s.falta <= 0;
    return `<div class="card click ${ok ? 'done' : ''}" data-a="emf" data-id="${m.id}">
      <div class="row"><b>${esc(m.nome)}</b><b>${money(s.T)}</b></div>
      <div class="row mu"><span>Já tenho ${money(s.P)}${m.usaInv === 'sim' ? ' (total investido)' : ''}</span><span>${s.pct}%</span></div>
      <div class="bar"><i style="width:${s.pct}%;${ok ? 'background:var(--ok)' : ''}"></i></div>
      ${ok ? '<div class="ok" style="margin-top:6px"><b>Meta atingida!</b></div>' : `
      <div class="ln"><span class="mu">Falta</span><span>${money(s.falta)}</span></div>
      ${m.prazo ? `<div class="ln"><span class="mu">Prazo</span><span>${dataBR(m.prazo)}${s.n ? ' · ' + mesesTxt(s.n) : ''}</span></div>` : ''}
      <div class="ln"><span class="mu">Rendimento</span><span>${num(Number(m.taxa) || 0)}% ao ano</span></div>
      <div class="sim">
        ${s.precisa != null ? `<div>Para chegar até o prazo, invista <b>${money(s.precisa)} por mês</b>.</div>` : m.prazo && !s.n ? '<div>O prazo já chegou. Escolha uma data mais à frente.</div>' : ''}
        ${s.A > 0 ? (s.chega != null ? `<div>Investindo <b>${money(s.A)} por mês</b>, você chega lá em <b>${mesesTxt(s.chega)}</b> (${mesDaqui(s.chega)})${s.n ? (s.chega <= s.n ? ' <span class="ok">· dentro do prazo</span>' : ' <span class="bad">· depois do prazo</span>') : ''}.</div>` : `<div>Investindo ${money(s.A)} por mês, leva mais de 100 anos.</div>`) : '<div class="mu">Informe quanto pode investir por mês para ver quando chega lá.</div>'}
        ${s.noPrazo != null && s.A > 0 ? `<div class="mu">No prazo você terá ${money(s.noPrazo)}.</div>` : ''}
      </div>`}
    </div>`; }).join('') + '<div class="mu" style="margin:0 4px">Simulação com rendimento fixo ao ano. É uma estimativa.</div>';
};

/* ---------- Telas ---------- */
const V = {};
const vazioMsg = t => `<p class="empty">${t}</p>`;
/* ---------- Hábitos (dentro de Rotina) ---------- */
// h.dias: dias da semana em que o hábito vale (0 = segunda). Vazio = todo dia.
// h.inicio: data em que o hábito começa (vazio = sempre valeu). Antes dela o hábito não aparece nem conta.
const habNoDia = (h, d) => (!h.inicio || d >= h.inicio) && (!(h.dias || []).length || h.dias.includes(diaSemana(d)));
const dataCurta = d => d.slice(8, 10) + '/' + d.slice(5, 7) + (d.slice(0, 4) !== HOJE.slice(0, 4) ? '/' + d.slice(0, 4) : '');
const inicioTxt = h => !h.inicio ? '' : h.inicio > HOJE ? 'Começa em ' + dataCurta(h.inicio) : 'Desde ' + dataCurta(h.inicio);
const habsDoDia = d => S.habits.filter(h => habNoDia(h, d));
const DIAS_CURTOS = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'];
function diasTxt(h) {
  const d = [...(h.dias || [])].sort((a, b) => a - b);
  if (!d.length || d.length === 7) return 'Todo dia';
  const l = d.map(i => DIAS_CURTOS[i]); const t = l.length > 1 ? l.slice(0, -1).join(', ') + ' e ' + l.at(-1) : l[0];
  return t[0].toUpperCase() + t.slice(1);
}
const streakTxt = h => { const s = streak(h); if (!s) return ''; return (h.dias || []).length && h.dias.length < 7 ? `🔥 ${plural(s, 'vez seguida', 'vezes seguidas')}` : `🔥 ${plural(s, 'dia seguido', 'dias seguidos')}`; };
function habitoForm(h) {
  const x = h || { name: '', dias: [], inicio: HOJE };
  form(h ? 'Editar hábito' : 'Novo hábito', [
    { k: 'name', label: 'Nome do hábito', value: x.name, req: true },
    { k: 'inicio', label: 'Data de início', type: 'date', value: x.inicio || '' },
    { k: 'dias', label: 'Em quais dias', type: 'dias', value: x.dias || [] }
  ], { extra: '<div class="mu">Sem dias marcados = todo dia. A partir da data de início, nos dias escolhidos, o hábito aparece em Rotina → Hoje para você marcar.</div>',
    save: o => { const d = { name: o.name, inicio: o.inicio || '', dias: o.dias.length === 7 ? [] : o.dias }; if (h) Object.assign(h, d); else S.habits.push({ id: uid(), log: [], ...d }); },
    del: h ? () => { S.habits = S.habits.filter(y => y !== h); S.metas.forEach(m => { if (m.hab === h.id) m.hab = ''; m.habs = (m.habs || []).filter(x => x.id !== h.id); }); } : null,
    delMsg: 'Excluir este hábito e todo o histórico dele?' });
}
const metasDoHab = h => S.metas.filter(m => { const [de, ate] = periodoMeta(m); return HOJE >= de && HOJE <= ate && (m.hab === h.id || (m.habs || []).some(x => x.id === h.id)); });
const habCardHoje = h => { const f = h.log.includes(HOJE), s = streakTxt(h);
  return `<div class="card ${f ? 'done' : ''}"><div class="item"><button class="ck ${f ? 'on' : ''}" data-a="th" data-id="${h.id}" data-day="${HOJE}" aria-label="Feito">${f ? '✓' : ''}</button>
  <div class="grow" data-sub="tarefas:habitos"><div class="ttl">${esc(h.name)}</div><div class="mu">Hábito${(h.dias || []).length ? ' · ' + diasTxt(h).toLowerCase() : ''}${s ? ' · ' + s : ''}${abaOn('metas') ? metasDoHab(h).map(m => ' · meta: ' + esc(m.nome)).join('') : ''}</div></div></div></div>`; };
function habitosHojeHtml() {
  const l = habsDoDia(HOJE); if (!l.length) return '';
  return `<div class="sub"><span>Hábitos de hoje</span><span>${l.filter(h => h.log.includes(HOJE)).length} de ${l.length}</span></div>` + l.map(habCardHoje).join('');
}

/* ---------- Listas ---------- */
// S.listaTipos: [{ id, nome, icone, preco }]. S.listas: [{ id, tipo, nome, itens: [{ id, n, valor, ok }] }]
const tipoDe = id => S.listaTipos.find(t => t.id === id);
const tipoAtual = () => tipoDe(N.sub.listas) || S.listaTipos[0];
const tipoNome = t => `${t.icone ? t.icone + ' ' : ''}${t.nome}`;
V.listas = () => {
  if (N.det?.lista) return telaLista();
  if (!S.listaTipos.length) return `<div class="card"><b>Listas</b><div class="mu" style="margin:4px 0 10px">Crie um tipo de lista, como Compras ou Viagens.</div><button class="btn p" data-a="ntipo">Criar tipo de lista</button></div>`;
  const t = tipoAtual(), ls = S.listas.filter(l => l.tipo === t.id);
  return `<div class="tipos">${S.listaTipos.map(x => `<button class="${x === t ? 'on' : ''}" data-a="ltipo" data-id="${x.id}">${esc(tipoNome(x))}</button>`).join('')}<button data-a="ntipo">+ Tipo</button></div>` +
    (ls.length ? ls.map(l => { const n = l.itens.length, f = l.itens.filter(i => i.ok).length, v = soma(l.itens.filter(i => i.ok));
      return `<div class="card click" data-a="lst" data-id="${l.id}"><div class="row"><b>${esc(l.nome)}</b><span class="mu">${f} de ${n}${t.preco && v ? ' · ' + money(v) : ''} ›</span></div><div class="bar"><i style="width:${n ? f / n * 100 : 0}%"></i></div></div>`; }).join('')
      : vazioMsg(t.preco ? 'Toque no + para criar uma lista (ex.: Mercado, Farmácia, Pet shop).' : `Toque no + para criar uma lista de ${esc(t.nome.toLowerCase())}.`)) +
    `<button class="link" data-a="etipo" data-id="${t.id}">✎ Editar tipo "${esc(t.nome)}"</button>`;
};
function telaLista() {
  const l = S.listas.find(x => x.id === N.det.lista); if (!l) { N.det = null; return V.listas(); }
  const t = tipoDe(l.tipo) || { nome: 'Listas', preco: false }, n = l.itens.length, ok = l.itens.filter(i => i.ok), v = centavos(soma(ok));
  const itens = [...l.itens.filter(i => !i.ok), ...ok];
  return `<button class="back" data-a="back">‹ ${esc(t.nome)}</button><div class="row"><div class="big">${esc(l.nome)}</div><button class="link" data-a="elst" data-id="${l.id}">✎ Renomear</button></div>
    ${n ? `<div class="card"><div class="row"><span class="mu">${ok.length} de ${n} ${t.preco ? 'comprados' : 'prontos'}</span>${t.preco && v ? `<b>${money(v)}</b>` : ''}</div><div class="bar"><i style="width:${ok.length / n * 100}%"></i></div></div>` : ''}
    <form id="addit" class="row" style="gap:8px;margin:8px 0"><input name="n" placeholder="Novo item" autocomplete="off" style="flex:1"><button class="btn p">+</button></form>` +
    (itens.length ? itens.map(i => `<div class="card ${i.ok ? 'done' : ''}" style="padding:10px 14px"><div class="item"><button class="ck ${i.ok ? 'on' : ''}" data-a="lit" data-id="${i.id}" aria-label="Marcar">${i.ok ? '✓' : ''}</button><div class="grow row" data-a="eit" data-id="${i.id}"><span class="ttl">${esc(i.n)}</span><span class="mu">${t.preco && i.valor ? money(i.valor) : ''}</span></div></div></div>`).join('') : vazioMsg('Lista vazia. Escreva um item acima e toque em +.')) +
    (t.preco && ok.length ? `<button class="btn p" style="width:100%;margin-top:6px" data-a="lgasto">Virar gasto${v ? ' · ' + money(v) : ''}</button><div class="mu" style="margin:8px 4px">Cria o gasto "${esc(l.nome)}" em Finanças (você escolhe de qual salário ou cartão) e tira os itens comprados da lista.</div>` : '') +
    (ok.length ? `<div class="row" style="margin:10px 4px">${t.preco ? '<span></span><button class="link del" style="padding:0" data-a="lclr">Limpar comprados</button>' : '<span></span><button class="link" style="padding:0" data-a="ldesm">Desmarcar tudo</button>'}</div>` : '') +
    (t.preco ? '<div class="mu" style="margin:6px 4px">Toque no nome de um item para pôr o preço (opcional).</div>' : '');
}
const listaAberta = () => S.listas.find(x => x.id === N.det?.lista);
function tipoForm(t) {
  form(t ? 'Editar tipo de lista' : 'Novo tipo de lista', [
    { k: 'nome', label: 'Nome', value: t?.nome || '', req: true },
    { k: 'icone', label: 'Ícone (opcional, ex.: ✈️)', value: t?.icone || '' },
    { k: 'preco', label: 'Os itens têm preço?', type: 'select', value: t ? (t.preco ? 'sim' : 'nao') : 'nao', options: [['nao', 'Não, só marcar'], ['sim', 'Sim, com preço e "Virar gasto"']] }
  ], { extra: '<div class="mu">O tipo vira um botão no topo de Listas. Dentro dele você cria quantas listas quiser (ex.: "Praia em janeiro").</div>',
    save: o => { const d = { nome: o.nome, icone: o.icone.slice(0, 4), preco: o.preco === 'sim' }; if (t) Object.assign(t, d); else { const n = { id: uid(), ...d }; S.listaTipos.push(n); N.sub.listas = n.id; } },
    del: t ? () => { S.listas = S.listas.filter(l => l.tipo !== t.id); S.listaTipos = S.listaTipos.filter(x => x !== t); N.sub.listas = S.listaTipos[0]?.id; } : null,
    delMsg: 'Excluir este tipo e todas as listas dele?' });
}
function listaForm(l) {
  form(l ? 'Renomear lista' : `Nova lista · ${tipoAtual()?.nome || ''}`, [{ k: 'nome', label: 'Nome da lista', value: l?.nome || '', req: true }], {
    save: o => { if (l) l.nome = o.nome; else { const n = { id: uid(), tipo: tipoAtual().id, nome: o.nome, itens: [] }; S.listas.push(n); N.det = { lista: n.id }; } },
    del: l ? () => { S.listas = S.listas.filter(x => x !== l); N.det = null; } : null, delMsg: 'Excluir esta lista e os itens dela?' });
}
function itemForm(l, i) {
  const t = tipoDe(l.tipo);
  form('Editar item', [{ k: 'n', label: 'Item', value: i.n, req: true }, ...(t?.preco ? [{ k: 'valor', label: 'Preço (opcional)', type: 'money', value: i.valor || '' }] : [])], {
    save: o => { i.n = o.n; if (t?.preco) i.valor = o.valor; }, del: () => { l.itens = l.itens.filter(x => x !== i); } });
}

/* ---------- Treino: evolução do corpo e das cargas ---------- */
const MEDIDAS = [['peso', 'Peso', 'kg'], ['cintura', 'Cintura', 'cm'], ['quadril', 'Quadril', 'cm'], ['braco', 'Braço', 'cm'], ['coxa', 'Coxa', 'cm'], ['gordura', '% de gordura', '%']];
const dm = k => k.slice(8) + '/' + k.slice(5, 7);
// Gráfico de linha: pts = [[data, valor], ...] em ordem de data
function grafico(pts, { meta = 0, un = '' } = {}) {
  pts = pts.slice(-12);
  if (pts.length < 2) return '';
  const W = 320, H = 110, P = 14, vs = pts.map(p => p[1]), mt = Number(meta) > 0 ? Number(meta) : null;
  let min = Math.min(...vs, mt ?? Infinity), max = Math.max(...vs, mt ?? -Infinity); if (max === min) { max += 1; min -= 1; }
  const pad = (max - min) * .12; min -= pad; max += pad;
  const x = i => P + i * (W - 2 * P) / (pts.length - 1), y = v => 12 + (H - 32) * (1 - (v - min) / (max - min));
  const rot = pts.map((p, i) => i === 0 || i === pts.length - 1 || (pts.length > 4 && i === Math.floor((pts.length - 1) / 2)) ? `<text x="${x(i)}" y="${H - 4}" text-anchor="middle">${dm(p[0])}</text>` : '').join('');
  return `<svg class="grf" viewBox="0 0 ${W} ${H}">
    ${mt != null ? `<line x1="${P}" x2="${W - P}" y1="${y(mt)}" y2="${y(mt)}" stroke="var(--ok)" stroke-dasharray="4 4"/><text x="${W - P}" y="${y(mt) - 4}" text-anchor="end" style="fill:var(--ok)">meta ${kg(mt)}${un}</text>` : ''}
    <polyline points="${pts.map((p, i) => `${x(i)},${y(p[1])}`).join(' ')}" fill="none" stroke="var(--c)" stroke-width="2.5" stroke-linejoin="round"/>
    ${pts.map((p, i) => `<circle cx="${x(i)}" cy="${y(p[1])}" r="3.5" fill="var(--c)"/>`).join('')}${rot}</svg>`;
}
const serie = k => S.corpo.filter(c => Number(c[k]) > 0).sort((a, b) => a.data.localeCompare(b.data)).map(c => [c.data, Number(c[k])]);
const difTxt = (d, un, menosEhBom) => { if (!d) return ''; const bom = menosEhBom ? d < 0 : d > 0; return ` <span class="${bom ? 'ok' : 'bad'}">${d > 0 ? '+' : '−'} ${kg(Math.abs(d))}${un === '%' ? '' : ''}</span>`; };
function telaEvolucao() {
  const sub = N.sub.treinoEvol || 'corpo';
  const seg2 = `<div class="seg" style="margin-top:-4px">${[['corpo', 'Corpo'], ['cargas', 'Cargas']].map(([k, l]) => `<button class="${sub === k ? 'on' : ''}" data-sub="treinoEvol:${k}">${l}</button>`).join('')}</div>`;
  if (sub === 'cargas') {
    const exs = S.treino.flatMap((d, i) => d.ex.map(e => ({ e, i }))).filter(({ e }) => Number(e.peso) > 0 || (e.hist || []).length);
    if (!exs.length) return seg2 + vazioMsg('Nenhum exercício com peso. Cadastre os exercícios em Semana com o peso atual.');
    return seg2 + exs.map(({ e, i }) => {
      const h = [...(e.hist || [])].filter(p => Number(p[1]) > 0).sort((a, b) => a[0].localeCompare(b[0])), ini = h[0]?.[1] ?? e.peso, d = (Number(e.peso) || 0) - (Number(ini) || 0);
      return `<div class="card click" data-a="evex" data-i="${i}" data-id="${e.id}"><div class="row"><b>${esc(e.n)}</b><span class="mu">${DIAS[i]}</span></div>
        <div class="row mu"><span>${h.length > 1 ? `Começou com ${kg(ini)} kg · hoje ${kg(e.peso)} kg` : `${kg(e.peso)} kg`}</span>${d ? `<span class="${d > 0 ? 'ok' : 'bad'}">${d > 0 ? '+' : '−'} ${kg(Math.abs(d))} kg</span>` : ''}</div>
        ${grafico(h, { meta: e.meta, un: ' kg' }) || '<div class="mu" style="margin-top:6px">O gráfico aparece quando você mudar o peso deste exercício.</div>'}</div>`; }).join('') +
      '<div class="mu" style="margin:6px 4px">Para registrar um peso novo, toque no exercício e mude o "Peso atual".</div>';
  }
  if (!S.corpo.length) return seg2 + `<div class="card"><b>Evolução do corpo</b><div class="mu" style="margin:4px 0 10px">Registre seu peso e suas medidas (cintura, quadril, braço, coxa, % de gordura) de tempos em tempos para ver a evolução.</div><button class="btn p" data-a="ncorpo">Registrar medidas</button></div>`;
  const pe = serie('peso'), meta = Number(S.corpoMeta) || 0, graf = N.sub.corpoGraf;
  const pesoCard = pe.length ? `<div class="card"><div class="row"><b>Peso</b><button class="link" style="padding:0" data-a="cmeta">${meta ? `meta ${kg(meta)} kg` : '+ meta'}</button></div>
    <div class="row mu"><span>${pe.length > 1 ? `Começo ${kg(pe[0][1])} kg · hoje ${kg(pe.at(-1)[1])} kg` : `${kg(pe[0][1])} kg`}</span>${pe.length > 1 ? difTxt(pe.at(-1)[1] - pe[0][1], 'kg', !meta || meta < pe[0][1]) : ''}</div>
    ${grafico(pe, { meta, un: ' kg' })}${meta && pe.length ? `<div class="mu" style="margin-top:4px">${pe.at(-1)[1] === meta ? '<span class="ok">Meta atingida!</span>' : `Faltam ${kg(Math.abs(pe.at(-1)[1] - meta))} kg para a meta`}</div>` : ''}</div>` : '';
  const meds = MEDIDAS.slice(1).map(([k, n, un]) => { const s = serie(k); if (!s.length) return '';
    const d = s.length > 1 ? s.at(-1)[1] - s[0][1] : 0;
    return `<div class="ln click" data-a="cgraf" data-k="${k}"><span class="mu">${n}</span><span>${kg(s.at(-1)[1])} ${un}${difTxt(d, un, k !== 'braco' && k !== 'coxa')} ›</span></div>${graf === k ? grafico(s, { un: ' ' + un }) || '<div class="mu">Registre mais uma vez para ver o gráfico.</div>' : ''}`; }).join('');
  const hist = [...S.corpo].sort((a, b) => b.data.localeCompare(a.data));
  return seg2 + pesoCard +
    `<div class="sub"><span>Medidas</span><button class="link" style="padding:0" data-a="ncorpo">+ Registrar</button></div>` +
    (meds ? `<div class="card">${meds}<div class="mu" style="margin-top:6px">Comparado com a primeira medição. Toque numa medida para ver o gráfico.</div></div>` : '<div class="mu" style="margin:0 4px">Nenhuma medida ainda.</div>') +
    `<div class="sub"><span>Histórico</span></div><div class="card">${hist.map(c => `<div class="ln click" data-a="ecorpo" data-id="${c.id}"><span>${dataBR(c.data)}</span><span class="mu">${MEDIDAS.filter(([k]) => Number(c[k]) > 0).map(([k, n, un]) => k === 'peso' ? `${kg(c[k])} kg` : `${n.replace('% de ', '').toLowerCase()} ${kg(c[k])}`).join(' · ')} ›</span></div>`).join('')}</div>`;
}
function corpoForm(c) {
  const x = c || { data: HOJE };
  form(c ? 'Editar medidas' : 'Registrar medidas', [
    { k: 'data', label: 'Data', type: 'date', value: x.data, req: true },
    ...MEDIDAS.map(([k, n, un]) => ({ k, label: `${n} (${un})`, type: 'dec', value: x[k] || '', half: true }))
  ], { extra: '<div class="mu">Preencha só o que você mediu. Os campos vazios ficam de fora.</div>',
    save: o => { if (!o.data) return false; if (!MEDIDAS.some(([k]) => o[k] > 0)) { alert('Preencha pelo menos uma medida.'); return false; }
      const d = { data: o.data }; MEDIDAS.forEach(([k]) => { d[k] = o[k] > 0 ? o[k] : 0; });
      if (c) Object.assign(c, d); else S.corpo.push({ id: uid(), ...d }); },
    del: c ? () => { S.corpo = S.corpo.filter(y => y !== c); } : null, delMsg: 'Excluir este registro de medidas?' });
}
// Dias em que você treinou (para o resumo do mês)
const marcaTreino = () => { if (!S.treinoDias.includes(HOJE)) S.treinoDias.push(HOJE); };

/* ---------- Metas: ligadas a hábito e resumo do mês ---------- */
function periodoMeta(m) {
  const a = m.ano || anoAtual();
  return m.mes === 'ano' ? [`${a}-01-01`, `${a}-12-31`] : [`${a}-${z(m.mes + 1)}-01`, diaNoMes(`${a}-${z(m.mes + 1)}`, 31)];
}
const contaHab = (h, de, ate) => h ? h.log.filter(d => d >= de && d <= ate).length : 0;
function resumoMes(i) {
  const mk = `${N.ano}-${z(i + 1)}`, de = mk + '-01', fim = diaNoMes(mk, 31), ate = fim < HOJE ? fim : HOJE;
  if (de > HOJE) return '';
  const ts = [...S.tasks, ...S.metas.flatMap(m => m.subs.filter(x => x.date))].filter(t => t.date >= de && t.date <= fim), tOk = ts.filter(t => t.done).length;
  let prev = 0, feitos = 0; const melhores = [];
  S.habits.forEach(h => { let p = 0; for (let d = de; d <= ate; d = addDays(d, 1)) if (habNoDia(h, d)) p++; const f = contaHab(h, de, ate); prev += p; feitos += Math.min(f, p); melhores.push([h, f]); });
  const best = melhores.sort((a, b) => b[1] - a[1])[0];
  const tr = S.treinoDias.filter(d => d >= de && d <= fim).length;
  const ms0 = metasDoAno().filter(m => m.mes === i), mens = mensaisDo(i), ms = [...ms0, ...mens], mOk = ms0.filter(m => metaInfo(m).done).length + mens.filter(m => m.mesOk?.[i]).length;
  const tm = pagsDo(mk).length ? totalMes(mk) : null;
  const box = (t, v) => `<div><span class="mu">${t}</span><b>${v}</b></div>`;
  return `<div class="card"><b>Resumo do mês</b><div class="mini">${box('Tarefas', ts.length ? `${tOk} de ${ts.length}` : '—')}${box('Hábitos', prev ? Math.round(feitos / prev * 100) + '%' : '—')}${box('Treinos', plural(tr, 'dia', 'dias'))}${box('Metas', ms.length ? `${mOk} de ${ms.length}` : '—')}</div>
    ${tm ? `<div class="ln" style="margin-top:8px"><span class="mu">Sobra do salário</span><span class="${tm.sobra < 0 ? 'bad' : 'ok'}">${money(tm.sobra)}</span></div>` : ''}
    ${best && best[1] ? `<div class="ln"><span class="mu">Melhor hábito</span><span>${esc(best[0].name)} · ${plural(best[1], 'vez', 'vezes')}</span></div>` : ''}
    ${!S.treinoDias.length ? '<div class="mu" style="margin-top:4px">Os treinos contam a partir de agora, quando você marca um exercício como feito.</div>' : ''}</div>`;
}


V.resumo = () => {
  const hoje = todasTarefas().filter(t => t.date <= HOJE);
  const pend = hoje.filter(t => !t.done).sort((a, b) => a.date.localeCompare(b.date));
  const habsH = habsDoDia(HOJE), habOk = habsH.filter(h => h.log.includes(HOJE)).length;
  const di = diaSemana(HOJE), tr = S.treino[di], tpH = temposDoDia(di), nomesTr = [...tr.ex.map(e => e.n), ...tpH.map(t => t.n)];
  const J = janela(), p = J.ocs[0], c = p ? totalJanela(J) : null;
  const prox = J.fx.filter(x => !x.f.pagas?.[x.mk]).sort((a, b) => vencFixa(a.f, a.mk).localeCompare(vencFixa(b.f, b.mk)))[0]?.f;
  return `${precisaBackup() ? '<div class="alert" data-a="lemb">Faz tempo que você não salva um backup. <b>Toque para salvar.</b></div>' : ''}
  <div class="tiles">
    ${abaOn('tarefas') ? `<div class="tile" style="background:${S.cores.tarefas}" data-go="tarefas">${svg('tarefas')}<b>${hoje.length - pend.length} de ${hoje.length}</b><span>tarefas de hoje</span></div>` : ''}
    ${abaOn('habitos') ? `<div class="tile" style="background:${S.cores.habitos}" data-go="habitos">${svg('habitos')}<b>${habOk} de ${habsH.length}</b><span>hábitos de hoje</span></div>` : ''}
    ${abaOn('treino') ? `<div class="tile" style="background:${S.cores.treino}" data-go="treino">${svg('treino')}<b>${nomesTr.length ? esc(DIAS[di]) : 'Descanso'}</b><span>${nomesTr.length ? esc(tr.name || plural(nomesTr.length, 'exercício', 'exercícios')) : 'treino de hoje'}</span></div>` : ''}
    ${abaOn('financas') ? `<div class="tile" style="background:${S.cores.financas}" data-go="financas">${svg('financas')}<b>${c ? moneyIni(c.sobra) : '—'}</b><span>${p ? 'sobra do salário' : 'cadastre seu salário'}</span></div>` : ''}
  </div>
  ${mesesNoVermelho().slice(0, 1).map(m => `<div class="alert vermelho" data-a="mzir" data-mk="${m.mk}">${mkNome(m.mk)} está previsto para fechar ${moneyIni(-m.sobra)} no negativo. <b>Toque para ver.</b></div>`).join('')}
  ${desafiosResumo()}
  ${!abaOn('tarefas') ? '' : `<div class="card"><div class="row"><b>Tarefas de hoje</b><span class="mu">${plural(pend.length, 'pendente', 'pendentes')}</span></div>
    ${pend.length ? pend.map(t => `<div class="item" style="margin-top:10px"><button class="ck" data-a="${t.ck || 'tt'}" data-id="${t.rid || t.id}" aria-label="Concluir"></button><div class="grow" data-a="${t.ed || 'et'}" data-id="${t.rid || t.id}">${esc(t.title)}${t.date < HOJE ? ' <span class="late">· atrasada</span>' : ''}</div></div>`).join('') : `<div class="mu" style="margin-top:8px">${hoje.length ? 'Tudo feito por hoje.' : 'Nenhuma tarefa para hoje.'}</div>`}</div>`}
  ${habsH.length && abaOn('habitos') ? `<div class="card"><b>Hábitos de hoje</b><div class="chips">${habsH.map(h => `<button class="chip ${h.log.includes(HOJE) ? 'on' : ''}" data-a="th" data-id="${h.id}" data-day="${HOJE}">${h.log.includes(HOJE) ? '✓ ' : ''}${esc(h.name)}</button>`).join('')}</div></div>` : ''}
  ${nomesTr.length && abaOn('treino') ? `<div class="card click" data-a="tday" data-i="${di}" data-tab="treino"><div class="row"><b>Treino de hoje</b><span class="mu">${tr.ex.filter(exFeito).length + tpH.filter(t => tempoFeito(t, di)).length} de ${nomesTr.length} feitos ›</span></div><div class="mu" style="margin-top:4px">${esc(nomesTr.join(' · '))}</div></div>` : ''}
  ${p && abaOn('financas') ? `<div class="card click" data-go="financas"><div class="row"><b>Salário</b><span class="mu">${moneyIni(c.rec)}</span></div>
    <div class="ln"><span class="mu">Sobra</span><b class="${S.ocultarValores ? '' : c.sobra < 0 ? 'bad' : 'ok'}">${moneyIni(c.sobra)}</b></div>
    ${prox ? `<div class="ln"><span class="mu">Próxima conta</span><span>${esc(prox.desc)} · dia ${z(prox.dia)} · ${moneyIni(prox.valor)}</span></div>` : ''}</div>` : ''}
  ${!temDados() ? '<div class="card"><b>Bem-vindo ao Organiza!</b><div class="mu" style="margin-top:4px">Comece pelas abas lá embaixo: crie tarefas, hábitos, seu treino da semana, o salário em Finanças e suas metas do ano. Tudo fica salvo só neste aparelho.</div></div>' : ''}`;
};

// Rotina › Mês: mostra as metas do mês atual. É a própria meta (não uma cópia): marcar aqui vale também em Metas.
function metasNaRotina() {
  if (!abaOn('metas')) return '';
  const mi = mesAtual(), doAno = S.metas.filter(m => (m.ano || anoAtual()) === anoAtual());
  const itens = [...doAno.filter(m => m.mes === mi).map(m => { const i = metaInfo(m);
    return { m, nome: m.nome, ok: i.done, auto: i.tot > 0, pct: i.pct, sub: i.tot ? i.txt : 'toque para adicionar tarefa ou hábito' }; }),
    ...doAno.filter(m => mesesDaMeta(m).includes(mi)).map(m => ({ m, nome: m.mensal, ok: !!m.mesOk?.[mi], mensal: true, sub: `da meta do ano: ${esc(m.nome)}` }))].sort((a, b) => a.ok - b.ok);
  if (!itens.length) return '';
  return `<div class="sub"><span>Metas de ${MESES[mi].toLowerCase()}</span><span>${itens.filter(x => x.ok).length} de ${itens.length}</span></div>` + itens.map(x => `<div class="card ${x.ok ? 'done' : ''}"><div class="item">
    ${x.auto ? `<button class="ck ${x.ok ? 'on' : ''}" data-a="metar" data-id="${x.m.id}" aria-label="Abrir meta, ${x.pct}%">${x.ok ? '✓' : '<span class="mu">›</span>'}</button>` : `<button class="ck ${x.ok ? 'on' : ''}" ${x.mensal ? `data-a="tmes" data-m="${mi}"` : 'data-a="metaok"'} data-id="${x.m.id}" aria-label="Concluir">${x.ok ? '✓' : ''}</button>`}
    <div class="grow" data-a="metar" data-id="${x.m.id}"><div class="ttl">${esc(x.nome)}</div><div class="mu">${catTag(x.m.cat)}${x.sub ? ' · ' + x.sub : ''}</div>${x.auto ? `<div class="bar" style="height:6px"><i style="width:${x.pct}%;background:${x.ok ? 'var(--ok)' : S.cores.metas}"></i></div>` : ''}</div></div></div>`).join('');
}

V.tarefas = () => {
  // Tarefas e Hábitos podem ser desligados em Ajustes; com só um ligado, a Rotina mostra só ele
  if (!abaOn('tarefas')) return V.habitos();
  if (!abaOn('habitos') && N.sub.tarefas === 'habitos') N.sub.tarefas = 'hoje';
  const sub = N.sub.tarefas;
  const seg = `<div class="seg">${[['hoje', 'Hoje'], ['semanal', 'Semanal'], ['mes', 'Mês'], ...(abaOn('habitos') ? [['habitos', 'Hábitos']] : [])].map(([k, l]) => `<button class="${sub === k ? 'on' : ''}" data-sub="tarefas:${k}">${l}</button>`).join('')}</div>`;
  if (sub === 'habitos') return seg + V.habitos();
  const card = (t, extra = '') => { const ck = t.ck || 'tt', ed = t.ed || 'et', id = t.rid || t.id;
    return `<div class="card ${t.done ? 'done' : ''}"><div class="item"><button class="ck ${t.done ? 'on' : ''}" data-a="${ck}" data-id="${id}" aria-label="Concluir">${t.done ? '✓' : ''}</button>
    <div class="grow" data-a="${ed}" data-id="${id}"><div class="ttl">${esc(t.title)}</div>
    ${t.desc ? `<div class="mu">${esc(t.desc)}</div>` : ''}
    <div class="mu">${t.done ? '<span class="ok">Concluída</span>' : t.date < HOJE ? `<span class="late">Atrasada · ${fmtDate(t.date)}</span>` : fmtDate(t.date)}${t.fixa ? ' · despesa fixa' : t.tipo ? ' · ' + t.tipo : t.repeat && t.repeat !== 'nao' ? ' · ↻ ' + REPETE[t.repeat] : ''}</div>${extra}</div>
    <button class="edit" data-a="${ed}" data-id="${id}" aria-label="Alterar">✎</button></div></div>`; };
  const todas = todasTarefas();
  const clr = l => l.some(t => t.done && !t.rid) ? `<button class="link del" data-a="clr" data-sub2="${sub}">Apagar concluídas</button>` : '';
  if (sub === 'hoje') {
    const l = todas.filter(t => t.date <= HOJE).sort((a, b) => (a.done - b.done) || a.date.localeCompare(b.date));
    const habs = abaOn('habitos') ? habitosHojeHtml() : '';
    return seg + (l.length ? l.map(t => card(t)).join('') : habs ? '<div class="mu" style="margin:8px 4px">Nenhuma tarefa para hoje. Toque no + para criar.</div>' : vazioMsg('Nada para hoje. Toque no + para criar uma tarefa.')) + clr(l) + habs;
  }
  if (sub === 'semanal') {
    const l = todas.filter(t => t.lista === 'semana' && t.date > HOJE).sort((a, b) => a.date.localeCompare(b.date));
    if (!l.length) return seg + vazioMsg('Nenhuma tarefa na semana.');
    let out = seg, last = '';
    l.forEach(t => { if (t.date !== last) { out += `<div class="sub"><span>${longDate(t.date)}</span></div>`; last = t.date; } out += card(t); });
    return out + clr(l);
  }
  const l = todas.filter(t => t.lista === 'mes' && t.date > HOJE).sort((a, b) => a.date.localeCompare(b.date));
  const mt = metasNaRotina();
  return seg + mt + (mt && l.length ? '<div class="sub"><span>Tarefas</span></div>' : '') + (l.length ? l.map(t => card(t, t.done || t.rid ? '' : `<button class="pill" data-a="toweek" data-id="${t.id}">→ Adicionar ao semanal</button>`)).join('') : mt ? '' : vazioMsg('Nenhuma tarefa no mês.')) + clr(l);
};

V.habitos = () => {
  if (!S.habits.length) return linhaDes('habitos') + vazioMsg('Toque no + para criar seu primeiro hábito.');
  const days = Array.from({ length: 7 }, (_, i) => addDays(HOJE, i - 6));
  return linhaDes('habitos') + S.habits.map(h => `<div class="card"><div class="row click" data-a="eh" data-id="${h.id}"><b>${esc(h.name)}</b><span class="streak">${streakTxt(h)}</span></div><div class="mu click" data-a="eh" data-id="${h.id}">${diasTxt(h)}${h.inicio ? ' · ' + inicioTxt(h).toLowerCase() : ''}</div>
    <div class="week">${days.map(d => `<button class="day ${h.log.includes(d) ? 'on' : ''} ${d === HOJE ? 'today' : ''}" ${h.inicio && d < h.inicio ? 'disabled' : ''} data-a="th" data-id="${h.id}" data-day="${d}">${toD(d).toLocaleDateString('pt-BR', { weekday: 'narrow' })}<b>${toD(d).getDate()}</b></button>`).join('')}</div></div>`).join('') +
    '<div class="mu" style="margin:10px 4px">Toque no nome para editar ou escolher os dias. Toque num dia para marcar ou desmarcar.</div>';
};

V.treino = () => {
  const di = diaSemana(HOJE);
  if (N.det) {
    const d = S.treino[N.det.i];
    const tp = temposDoDia(N.det.i), feitos = d.ex.filter(exFeito).length + tp.filter(t => tempoFeito(t, N.det.i)).length;
    return `<button class="back" data-a="back">‹ Treino</button>
      <div class="row" style="margin-bottom:8px"><div><div class="big">${DIAS[N.det.i]}</div><div class="mu">${esc(d.name || 'Sem nome')} · ${feitos} de ${d.ex.length + tp.length} feitos</div></div><button class="link" data-a="dname">Renomear</button></div>
      ${tp.length ? `<div class="sub"><span>Musculação</span><button class="link" style="padding:0" data-a="nex">+ Adicionar</button></div>` : ''}
      ${d.ex.length ? d.ex.map(e => {
        const ok = e.meta > 0 && e.peso >= e.meta, pct = e.meta > 0 ? Math.min(100, Math.round(e.peso / e.meta * 100)) : 0, f = exFeito(e);
        return `<div class="card ${f ? 'done' : ''}"><div class="item"><button class="ck ${f ? 'on' : ''}" data-a="tex" data-id="${e.id}" aria-label="Feito">${f ? '✓' : ''}</button>
        <div class="grow" data-a="eex" data-id="${e.id}"><div class="row"><span class="ttl">${esc(e.n)}</span><span class="mu">${e.series} × ${e.reps}</span></div>
        ${e.meta > 0 ? `<div class="row mu"><span>Atual ${kg(e.peso)} kg</span>${ok ? '<span class="ok"><b>Meta atingida</b></span>' : `<span>Meta ${kg(e.meta)} kg</span>`}</div><div class="bar"><i style="width:${pct}%;${ok ? 'background:var(--ok)' : ''}"></i></div>` : e.peso ? `<div class="mu">${kg(e.peso)} kg</div>` : ''}</div></div></div>`; }).join('')
        : (tp.length ? '<div class="mu" style="margin:0 4px">Nenhum neste dia</div>' : vazioMsg('Descanso. Toque no + para adicionar um exercício.'))}
      ${['abd', 'cardio'].map(tp => { const l = temposDoDia(N.det.i).filter(t => t.tipo === tp);
        return `<div class="sub"><span>${TIPO_T[tp]}</span><button class="link" style="padding:0" data-a="ntp" data-t="${tp}">+ Adicionar</button></div>` + (l.length ? l.map(t => tempoCard(t, N.det.i)).join('') : `<div class="mu" style="margin:0 4px">Nenhum neste dia</div>`); }).join('')}`;
  }
  const sub = N.sub.treino || 'semana';
  const seg = `<div class="seg">${[['semana', 'Semana'], ['abd', 'Abdominais'], ['cardio', 'Cardio'], ['evol', 'Evolução']].map(([k, l]) => `<button class="${sub === k ? 'on' : ''}" data-sub="treino:${k}">${l}</button>`).join('')}</div>`;
  if (sub === 'evol') return seg + telaEvolucao();
  if (sub !== 'semana') {
    const l = S.tempos.filter(t => t.tipo === sub);
    return seg + (l.length ? l.map(t => tempoCard(t)).join('') : vazioMsg(sub === 'abd' ? 'Nenhum abdominal. Toque no + para adicionar, com o tempo atual, a meta e os dias do treino.' : 'Nenhum cardio. Toque no + para adicionar, com o tempo atual, a meta e os dias do treino.'));
  }
  return seg + linhaDes('treino') + DIAS.map((n, i) => { const d = S.treino[i], tp = temposDoDia(i);
    const extras = ['abd', 'cardio'].map(k => { const l = tp.filter(t => t.tipo === k); return l.length ? `${TIPO_T[k]}: ${l.map(t => esc(t.n)).join(', ')}` : ''; }).filter(Boolean);
    return `<div class="card click row" data-a="tday" data-i="${i}" style="${i === di ? 'box-shadow:inset 0 0 0 2px var(--c)' : ''}"><div style="min-width:0"><b>${n}</b>${i === di ? ' <span class="pill" style="margin:0">hoje</span>' : ''}<div class="mu">${d.ex.length ? `${esc(d.name || 'Treino')} · ${plural(d.ex.length, 'exercício', 'exercícios')}` : extras.length ? esc(d.name || 'Treino') : 'Descanso'}</div>${extras.map(x => `<div class="mu">${x}</div>`).join('')}</div><span class="mu">›</span></div>`; }).join('')
    + '<div class="mu" style="text-align:center;margin-top:10px">As marcas de feito recomeçam toda segunda-feira.</div>';
};
// Abdominais e cardio: medidos por tempo, com meta, histórico e os dias da semana em que entram no treino
const TIPO_T = { abd: 'Abdominais', cardio: 'Cardio' };
const temposDoDia = i => S.tempos.filter(t => (t.dias || []).includes(i));
const dataDoDia = i => addDays(segundaDa(HOJE), i);
const tempoFeito = (t, i) => (t.feitos || []).includes(dataDoDia(i));
const tempoTxt = s => { s = Math.round(Number(s) || 0); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), ss = s % 60;
  if (h) return `${h} h${m ? ' ' + m + ' min' : ''}`; if (!m) return `${ss} s`; return ss ? `${m}:${z(ss)} min` : `${m} min`; };
const porReps = t => t.tipo === 'abd' && t.med === 'reps';
const medTxt = (t, v) => porReps(t) ? plural(Math.round(Number(v) || 0), 'repetição', 'repetições') : tempoTxt(v);
const tempoCard = (t, i) => {
  const ok = t.meta > 0 && t.atual >= t.meta, pct = t.meta > 0 ? Math.min(100, Math.round(t.atual / t.meta * 100)) : 0, f = i != null && tempoFeito(t, i);
  const dias = (t.dias || []).length ? (t.dias.length === 7 ? 'Todo dia' : [...t.dias].sort().map(d => DIAS[d].slice(0, 3)).join(' · ')) : 'Sem dia no treino';
  return `<div class="card ${f ? 'done' : ''}"><div class="item">${i != null ? `<button class="ck ${f ? 'on' : ''}" data-a="ttp" data-id="${t.id}" data-i="${i}" aria-label="Feito">${f ? '✓' : ''}</button>` : ''}
  <div class="grow" data-a="etp" data-id="${t.id}"><div class="row"><span class="ttl">${esc(t.n)}</span><span class="mu">${t.series > 1 ? t.series + ' × ' : ''}${porReps(t) ? Math.round(t.atual || 0) : tempoTxt(t.atual)}</span></div>
  ${i == null ? `<div class="mu">${dias}</div>` : ''}
  ${t.meta > 0 ? `<div class="row mu"><span>Atual ${medTxt(t, t.atual)}</span>${ok ? '<span class="ok"><b>Meta atingida</b></span>' : `<span>Meta ${medTxt(t, t.meta)}</span>`}</div><div class="bar"><i style="width:${pct}%;${ok ? 'background:var(--ok)' : ''}"></i></div>` : ''}</div></div></div>`; };

V.financas = () => {
  if (!S.pags.length) return `<div class="card"><b>Comece pelo salário</b><div class="mu" style="margin:4px 0 10px">Cadastre os dias em que você recebe e o valor de cada um. Pode ser um dia só ou vários.</div><button class="btn p" data-a="sal">Cadastrar salário</button></div>`;
  if (N.det?.cartao) return telaCartao();
  if (N.det) return V.pag();
  const sub = N.sub.financas, J = janela(), P = pendentes();
  const top = `<div class="seg">${[['salario', 'Salário'], ['despesas', 'Despesas'], ['gastos', 'Gastos'], ['investir', 'Investir'], ['cartao', 'Cartão'], ['meses', 'Meses']].map(([k, l]) => `<button class="${sub === k ? 'on' : ''}" data-sub="financas:${k}">${l}</button>`).join('')}</div>`.replace('<div class="seg">', '<div class="seg s6">');
  if (sub === 'cartao') return telaCartoes(top);
  if (sub === 'meses') return telaMeses(top);
  if (!J.ocs.length && sub !== 'investir') return top + `<div class="card"><b>Nenhum salário pela frente</b><div class="mu" style="margin:4px 0 10px">Cadastre os dias e valores do seu salário para lançar despesas, gastos e investimentos.</div><button class="btn p" data-a="sal">Cadastrar salário</button></div>`;
  if (sub === 'salario') {
    // Todos os próximos salários somados num total só; despesas, gastos e investimentos saem desse total
    const c = totalJanela(J);
    return top + linhaDes('financas') + ocultaNums(`<div class="card"><div class="ln"><span class="mu">Salário</span><b>${money(c.rec)}</b></div>
      <div class="ln"><span class="mu">Despesas fixas</span><span class="bad">− ${num(c.fixas)}</span></div>
      <div class="ln"><span class="mu">Gastos</span><span class="bad">− ${num(c.gastos)}</span></div>
      <div class="ln"><span class="mu">Investimento</span><span class="inv">− ${num(c.inv)}</span></div>
      <div class="ln tot"><span>Sobra</span><span class="big ${c.sobra < 0 ? 'bad' : 'ok'}" style="font-size:22px">${money(c.sobra)}</span></div>
      ${c.sobra < 0 ? `<div class="mu bad" style="margin-top:4px">Passou ${money(-c.sobra)} do salário</div>` : ''}</div>` +
      pendHtml(P) +
      `<div class="sub"><span>Salários</span><span>${money(c.rec)}</span></div>` +
      J.ocs.map(({ p, mk }) => { const c = calcPag(p, mk); return `<div class="card click" data-a="pag" data-id="${p.id}"><div class="row"><b>${esc(p.desc || 'Salário')}</b><b>${money(p.valor)}</b></div>
        <div class="mu">dia ${z(p.dia)}</div>
        <div class="ln"><span class="mu">Despesas fixas</span><span class="bad">− ${num(c.fixas)}</span></div>
        <div class="ln"><span class="mu">Gastos</span><span class="bad">− ${num(c.gastos)}</span></div>
        <div class="ln"><span class="mu">Investimento</span><span class="inv">− ${num(c.inv)}</span></div>
        <div class="ln tot"><span>Sobra</span><span class="${c.sobra < 0 ? 'bad' : 'ok'}">${money(c.sobra)}</span></div>
        ${c.sobra < 0 ? `<div class="mu bad" style="margin-top:4px">Passou ${money(-c.sobra)} de ${esc(pagLabel(p))}</div>` : ''}</div>`; }).join('') +
      '<button class="link" data-a="sal">✎ Editar dias e valores do salário</button>');
  }
  if (sub === 'despesas') {
    const fx = J.fx;
    const pend = pendHtml({ fx: P.fx, gs: [], ap: [] });
    if (!fx.length) return top + pend + vazioMsg('Nenhuma despesa fixa. Toque no + para cadastrar contas como aluguel, internet e academia.');
    const pg = x => !!x.f.pagas?.[x.mk];
    return top + `<div class="card"><div class="row"><span class="mu">Despesas fixas</span><b>${money(soma(fx, x => x.f.valor))}</b></div><div class="row mu" style="margin-top:4px"><span>Pagas ${money(soma(fx.filter(pg), x => x.f.valor))}</span><span>A pagar ${money(soma(fx.filter(x => !pg(x)), x => x.f.valor))}</span></div></div>` +
      pend + grupos(J, fx.sort((a, b) => a.f.dia - b.f.dia), x => fontePagId(x.f, x.mk), x => x.f.valor, x => fixaCard(x.f, x.mk));
  }
  if (sub === 'gastos') {
    const gs = J.gs, pend = pendHtml({ fx: [], gs: P.gs, ap: [] });
    if (!gs.length) return top + pend + vazioMsg('Nenhum gasto planejado. Toque no + para anotar o que você quer gastar.');
    const plan = soma(gs), feito = soma(gs.filter(g => g.feito));
    return top + `<div class="card"><div class="row"><span class="mu">Quero gastar</span><b>${money(plan)}</b></div><div class="bar"><i style="width:${plan ? feito / plan * 100 : 0}%;background:var(--warn)"></i></div><div class="row mu"><span>Já gastei ${money(feito)}</span><span>Falta ${money(plan - feito)}</span></div></div>` +
      pend + grupos(J, gs, g => fontePagId(g, g.mes), g => g.valor, gastoCard);
  }
  const h = mesKey(HOJE), tot = soma(S.invs, i => i.saldo), ap = J.ap, plan = soma(ap), feito = soma(ap.filter(aporteFeito));
  const usados = [...fixasDo(h).filter(f => deInv(f) && f.pagas?.[h]), ...J.gs.filter(g => deInv(g) && g.feito)];
  return top + `<div class="card inv-card click" data-a="tot"><div class="row"><span class="mu inv">${esc(S.invTitulo || 'Total investido')}</span><span class="inv" style="font-size:13px">✎ alterar</span></div><div class="big inv">${money(tot)}</div><div class="inv" style="font-size:13px">Aportes: ${money(feito)} feitos de ${money(plan)}</div>
    ${usados.length ? `<div class="inv" style="font-size:13px">Usado: − ${money(soma(usados))}</div>` : ''}</div>
    <div class="sub"><span>Onde está o dinheiro</span><button class="link" style="padding:0" data-a="ni">+ Investimento</button></div>` +
    (S.invs.length ? S.invs.map(i => `<div class="card row click" data-a="ei" data-id="${i.id}"><div><div class="ttl">${esc(i.nome)}</div><div class="mu">${esc(i.tipo)}</div></div><b>${money(i.saldo)}</b></div>`).join('') : '<div class="mu" style="margin:0 4px">Nenhum investimento cadastrado.</div>') +
    `<div class="sub"><span>Metas</span>${S.metasFin.length ? '<button class="link" style="padding:0" data-a="nmf">+ Meta</button>' : ''}</div>` + telaMetasFin() +
    pendHtml({ fx: [], gs: [], ap: P.ap }) +
    `<div class="sub"><span>Aportes</span><span>${money(plan)}</span></div>` +
    (ap.length ? ap.map(aporteCard).join('') : '<div class="mu" style="margin:0 4px">Nenhum aporte. Toque no + para registrar.</div>') +
    (usados.length ? `<div class="sub"><span>Usado dos investimentos</span><span>− ${money(soma(usados))}</span></div>` +
      usados.map(x => `<div class="card row"><div style="min-width:0"><div class="ttl">${esc(x.desc)}</div><div class="mu">de ${esc(fonteLabel(x, h))}</div></div><span class="bad">− ${num(x.valor)}</span></div>`).join('') : '');
};
// Agrupa pela origem do dinheiro: cada próximo salário e cada investimento
function grupos(J, l, chave, val, card) {
  const out = J.ocs.map(({ p }) => [pagLabel(p), l.filter(x => chave(x) === p.id)]);
  S.invs.forEach(i => out.push([`${i.nome} (investimento)`, l.filter(x => chave(x) === 'inv:' + i.id)]));
  const conhecidos = new Set([...J.ocs.map(o => o.p.id), ...S.invs.map(i => 'inv:' + i.id)]);
  out.push(['outra origem', l.filter(x => !conhecidos.has(chave(x)))]);
  return out.filter(([, it]) => it.length).map(([nome, it]) => `<div class="sub"><span>De ${esc(nome)}</span><span>${money(soma(it, val))}</span></div>` + it.map(card).join('')).join('');
}
// O que é de um salário que já passou e não foi marcado: fica aqui até você marcar
function pendHtml(P) {
  const it = [...P.fx.map(x => [x.f.valor, fixaCard(x.f, x.mk)]), ...P.gs.map(g => [g.valor, gastoCard(g)]), ...P.ap.map(a => [a.valor, aporteCard(a)])];
  if (!it.length) return '';
  return `<div class="sub"><span class="bad">Ficou sem pagar</span><span class="bad">${money(soma(it, x => x[0]))}</span></div>` + it.map(x => x[1]).join('');
}
// Toque no círculo para marcar como paga: o cartão fica verde. Toque no texto para editar.
const fixaCard = (f, mk) => { const pg = !!f.pagas?.[mk]; const late = !pg && vencFixa(f, mk) < HOJE;
  return `<div class="card ${pg ? 'done' : ''}"><div class="item"><button class="ck ${pg ? 'on' : ''}" data-a="pf" data-id="${f.id}" data-mk="${mk}" aria-label="Marcar como paga">${pg ? '✓' : ''}</button>
  <div class="grow row" data-a="ef" data-id="${f.id}"><div style="min-width:0"><div class="ttl">${esc(f.desc)}</div><div class="mu">${pg ? '<span class="ok">Paga</span>' : late ? '<span class="late">Atrasada</span>' : 'A pagar'} · vence dia ${z(f.dia)} · ${f.fat ? 'fatura do cartão' : f.ate && f.ate === f.desde ? 'só uma vez' : 'todo mês'}</div></div><span>${num(f.valor)}</span></div></div></div>`; };
const aporteFeito = a => a.feito !== false; // aportes antigos (sem a marca) contam como feitos
const gastoCard = g => `<div class="card ${g.feito ? 'done' : ''}"><div class="item"><button class="ck ${g.feito ? 'on' : ''}" data-a="tg" data-id="${g.id}" aria-label="Gastei">${g.feito ? '✓' : ''}</button><div class="grow row" data-a="eg" data-id="${g.id}"><div><div class="ttl">${esc(g.desc)}</div><div class="mu">${g.data ? 'dia ' + g.data.slice(8) + ' · ' : ''}${esc(g.cat)}${g.feito ? ' · gasto' : ' · planejado'}${deInv(g) ? ' · da ' + esc(invDe(g)?.nome || 'reserva') : ''}</div></div><span>${num(g.valor)}</span></div></div></div>`;
const aporteCard = a => { const ok = aporteFeito(a);
  return `<div class="card ${ok ? 'done' : ''}"><div class="item"><button class="ck ${ok ? 'on' : ''}" data-a="tap" data-id="${a.id}" aria-label="Marcar aporte como feito">${ok ? '✓' : ''}</button>
  <div class="grow row" data-a="ea" data-id="${a.id}"><div style="min-width:0"><div class="ttl">${esc(S.invs.find(i => i.id === a.inv)?.nome || '—')}</div><div class="mu">${ok ? '<span class="ok">Feito</span>' : 'Planejado'}${a.data ? ' · dia ' + a.data.slice(8) : ''} · de ${esc(pagLabel(pagDe(a, a.mes)))}</div></div><span class="inv">+ ${num(a.valor)}</span></div></div></div>`; };

/* ---------- Meses: histórico (meses que passaram) e previsão (próximos meses) ---------- */
// O "mês" aqui é o mês do salário (mk), como no resto de Finanças. O mês atual (o do próximo salário) é mexido nas
// outras abas de Finanças; os meses que já passaram ficam só para ver; os próximos meses podem ser planejados aqui.
function mesesAtuais() {
  const ocs = ocorrencias(), lim = addDays(HOJE, 31);
  const mks = ocs.filter((o, i) => i === 0 || o.data <= lim).map(o => o.mk);
  if (!mks.length) { const h = mesKey(HOJE); return [h, h]; }
  return [mks.reduce((a, b) => a < b ? a : b), mks.reduce((a, b) => a > b ? a : b)];
}
const estadoMes = (mk, [ini, fim] = mesesAtuais()) => mk < ini ? 'passado' : mk > fim ? 'futuro' : 'atual';
const doSal = x => !deInv(x) && !deCc(x);
const planoDe = x => Number(x.plan ?? x.valor) || 0; // quanto foi planejado (dados antigos: o próprio valor)
function dadosMes(mk) {
  const ps = pagsDo(mk), fx = fixasDo(mk), gs = gastosDo(mk).filter(g => !deCc(g)), ap = aportesDo(mk);
  const rec = soma(ps), fxS = fx.filter(doSal), gsS = gs.filter(doSal), pg = f => !!f.pagas?.[mk];
  const prev = { fixas: soma(fxS), gastos: soma(gsS), inv: soma(ap) };
  const plan = { fixas: prev.fixas, gastos: soma(gsS, planoDe), inv: soma(ap, planoDe) };
  const real = { fixas: soma(fxS.filter(pg)), gastos: soma(gsS.filter(g => g.feito)), inv: soma(ap.filter(aporteFeito)) };
  [prev, plan, real].forEach(c => { c.sobra = centavos(rec - c.fixas - c.gastos - c.inv); });
  return { mk, ps, fx, gs, ap, rec, prev, plan, real, vazio: !ps.length && !fx.length && !gs.length && !ap.length };
}
// Sobra de um mês: real nos meses que passaram, prevista nos outros
const sobraMes = (mk, at) => { const d = dadosMes(mk); return d.vazio ? null : estadoMes(mk, at) === 'passado' ? d.real.sobra : d.prev.sobra; };
const porCat = (l, f = x => x.valor) => l.reduce((o, x) => { const c = x.cat || 'Outros'; o[c] = centavos((o[c] || 0) + (Number(f(x)) || 0)); return o; }, {});
const gastoReal = mk => porCat(gastosDo(mk).filter(g => doSal(g) && g.feito));
// Média do que você gastou de verdade nos últimos 3 meses que já passaram, por categoria
function mediaGastos(at) {
  const ms = [1, 2, 3].map(k => mkAdd(at[0], -k)).filter(m => gastosDo(m).some(g => doSal(g) && g.feito));
  if (!ms.length) return {};
  const tot = {}; ms.forEach(m => Object.entries(gastoReal(m)).forEach(([c, v]) => { tot[c] = (tot[c] || 0) + v; }));
  Object.keys(tot).forEach(c => { tot[c] = centavos(tot[c] / ms.length); });
  return tot;
}
function sugestoes(mk, at) {
  const med = mediaGastos(at), plan = porCat(gastosDo(mk).filter(doSal));
  return Object.entries(med).filter(([c, v]) => v > 0 && !plan[c]).map(([cat, valor]) => ({ cat, valor }));
}
// Quanto você terá investido até o fim do mês mk: o saldo de hoje + aportes planejados − o que vai sair dos investimentos
function guardadoAte(mk, at) {
  let t = soma(S.invs, i => i.saldo);
  for (let m = at[0], n = 0; m <= mk && n < 240; m = mkAdd(m, 1), n++) {
    t += soma(aportesDo(m).filter(a => !aporteFeito(a)));
    t -= soma(fixasDo(m).filter(f => deInv(f) && !f.pagas?.[m]));
    t -= soma(gastosDo(m).filter(g => deInv(g) && !g.feito));
  }
  return centavos(t);
}
// Em que mês cada meta de dinheiro (que usa o total investido) é atingida com o que está planejado
function metasNoPlano(at) {
  return S.metasFin.filter(m => m.usaInv === 'sim' && Number(m.alvo) > 0 && jaTenho(m) < Number(m.alvo)).map(m => {
    let chega = null; for (let k = 0; k < 36; k++) { const mk = mkAdd(at[0], k); if (guardadoAte(mk, at) >= Number(m.alvo)) { chega = mk; break; } }
    return { m, chega };
  });
}
// Próximos meses previstos para fechar no negativo (aviso no Resumo do dia)
function mesesNoVermelho() {
  if (!S.pags.length || !abaOn('financas')) return [];
  const at = mesesAtuais(), out = [];
  for (let k = 1; k <= 12; k++) { const mk = mkAdd(at[1], k), d = dadosMes(mk); if (!d.vazio && d.prev.sobra < 0) out.push({ mk, sobra: d.prev.sobra }); }
  return out;
}
const fonteOptsMes = mk => [...pagsDo(mk).map(p => [p.id, p.desc ? `${p.desc} (dia ${z(p.dia)})` : `Salário dia ${z(p.dia)}`]), ...S.invs.map(i => ['inv:' + i.id, `${i.nome} (investimento)`])];
const pct = (a, b) => b ? Math.round((a - b) / b * 100) : null;
const linhaMes = (titulo, sub, valor, attrs = '', cls = '') => `<div class="ln mzl ${attrs ? 'click' : ''}" ${attrs}><span style="min-width:0"><span class="${cls}">${titulo}</span>${sub ? `<br><span class="mu">${sub}</span>` : ''}</span><span style="white-space:nowrap">${valor}</span></div>`;

// Gráfico do ano: a sobra de cada mês (cinza = já passou, cor da aba = este mês, azul = previsão, vermelho = negativo)
function graficoAno(at) {
  const ano = N.mes.slice(0, 4), ms = MESES.map((_, i) => `${ano}-${z(i + 1)}`), vs = ms.map(m => sobraMes(m, at));
  const max = Math.max(1, ...vs.map(v => Math.abs(v || 0))), neg = vs.some(v => v < 0);
  return `<div class="card"><div class="row"><b>${ano}</b><span class="mu">sobra de cada mês</span></div><div class="anog">${ms.map((m, i) => {
    const v = vs[i], e = estadoMes(m, at), h = v == null ? 0 : Math.max(3, Math.round(Math.abs(v) / max * 56));
    const cor = v < 0 ? 'var(--bad)' : e === 'passado' ? 'var(--mu)' : e === 'atual' ? 'var(--c)' : '#3b82f6';
    return `<button data-a="mzir" data-mk="${m}" class="${m === N.mes ? 'on' : ''}" aria-label="${mkNome(m)}"><span class="pos">${v >= 0 && v != null ? `<i style="height:${h}px;background:${cor}"></i>` : ''}</span>${neg ? `<span class="neg">${v < 0 ? `<i style="height:${Math.round(h / 2)}px;background:${cor}"></i>` : ''}</span>` : ''}<small>${MESES[i][0]}</small></button>`;
  }).join('')}</div><div class="mu" style="margin-top:6px"><span class="dot" style="background:var(--mu)"></span>já passou <span class="dot" style="background:var(--c);margin-left:8px"></span>este mês <span class="dot" style="background:#3b82f6;margin-left:8px"></span>previsão</div></div>`;
}

const telaMeses = top => {
  const at = mesesAtuais(), mk = N.mes, e = estadoMes(mk, at), d = dadosMes(mk), ant = mkAdd(mk, -1);
  const tag = { passado: ['Já aconteceu', 'var(--mu)'], atual: ['Este mês', 'var(--c)'], futuro: ['Previsão', '#3b82f6'] }[e];
  let h = top + graficoAno(at) + `<div class="mznav"><button class="ib" data-a="mes" data-d="-1" aria-label="Mês anterior">‹</button>
    <div><b>${mkNome(mk)}</b><br><span class="et" style="background:${tag[1]}">${tag[0]}</span></div>
    <button class="ib" data-a="mes" data-d="1" aria-label="Próximo mês">›</button></div>`;
  if (d.vazio) return h + `<div class="card mu">Nenhum salário, conta, gasto ou investimento neste mês.</div>`;
  const pagaTxt = f => f.pagas?.[mk] ? '<span class="ok">paga</span>' : '<span class="bad">ficou sem pagar</span>';
  const origem = x => deInv(x) ? ` · da ${esc(invDe(x)?.nome || 'reserva')} (não entra na conta)` : '';

  if (e === 'passado') {
    const r = d.real, p = d.plan, cel = (a, b, cls = '') => `<span class="mu">${num(a)}</span><span class="${cls}">${num(b)}</span>`;
    h += `<div class="card"><div class="pxr"><span></span><span class="mu">Planejado</span><span class="mu">Real</span>
      <span>Recebi</span>${cel(d.rec, d.rec)}
      <span>Despesas</span>${cel(p.fixas, r.fixas, 'bad')}
      <span>Gastos</span>${cel(p.gastos, r.gastos, r.gastos > p.gastos ? 'bad' : '')}
      <span>Investi</span>${cel(p.inv, r.inv, 'inv')}
      <b class="tt">Sobrou</b><b class="tt mu">${money(p.sobra)}</b><b class="tt ${r.sobra < 0 ? 'bad' : 'ok'}">${money(r.sobra)}</b></div>
      ${r.gastos > p.gastos ? `<div class="mu" style="margin-top:6px">Você gastou ${money(r.gastos - p.gastos)} a mais do que planejou.</div>` : r.gastos < p.gastos ? `<div class="mu" style="margin-top:6px">Você gastou ${money(p.gastos - r.gastos)} a menos do que planejou.</div>` : ''}</div>`;
    const cr = gastoReal(mk), cp = porCat(d.gs.filter(doSal), planoDe), ca = gastoReal(ant), cats = [...new Set([...Object.keys(cr), ...Object.keys(cp)])].sort((a, b) => (cr[b] || 0) - (cr[a] || 0));
    if (cats.length) h += `<div class="sub"><span>Gastos por categoria</span><span>${money(r.gastos)}</span></div><div class="card">${cats.map(c => {
      const v = cr[c] || 0, pl = cp[c] || 0, x = pct(v, ca[c] || 0), info = [];
      if (pl !== v) info.push(pl ? `planejou ${money(pl)}` : 'não planejado');
      if (x != null && x !== 0) info.push(`<span class="${x > 0 ? 'bad' : 'ok'}">${x > 0 ? '+' : ''}${x}% que ${MESES[Number(ant.slice(5)) - 1].toLowerCase()}</span>`);
      return linhaMes(esc(c), info.join(' · '), money(v)); }).join('')}</div>`;
    if (d.fx.length) h += `<div class="sub"><span>Despesas</span><span>${money(soma(d.fx.filter(doSal)))}</span></div><div class="card">${d.fx.map(f => linhaMes(esc(f.desc), pagaTxt(f) + origem(f), money(f.valor))).join('')}</div>`;
    if (d.gs.length) h += `<div class="sub"><span>Gastos</span></div><div class="card">${d.gs.map(g => {
      const pl = planoDe(g), st = !g.feito ? '<span class="bad">não aconteceu</span>' : g.plan === 0 ? 'não planejado' : pl !== g.valor ? `planejou ${money(pl)}` : 'como planejado';
      return linhaMes(esc(g.desc), `${esc(g.cat)} · ${st}${origem(g)}`, g.feito ? money(g.valor) : `<s class="mu">${money(g.valor)}</s>`); }).join('')}</div>`;
    if (d.ap.length) h += `<div class="sub"><span>Investimentos</span><span>${money(d.real.inv)}</span></div><div class="card">${d.ap.map(a => linhaMes(esc(S.invs.find(i => i.id === a.inv)?.nome || '—'), aporteFeito(a) ? '<span class="ok">feito</span>' : '<span class="bad">não feito</span>', `<span class="inv">+ ${num(a.valor)}</span>`)).join('')}</div>`;
    return h + '<div class="mu" style="margin:10px 4px">Meses que já passaram ficam guardados assim e não podem ser alterados.</div>';
  }

  // Este mês e os próximos: a previsão
  const p = d.prev, ed = e === 'futuro';
  h += `<div class="card"><div class="ln"><span class="mu">Vou receber</span><b>${money(d.rec)}</b></div>
    <div class="ln"><span class="mu">Contas fixas</span><span class="bad">− ${num(p.fixas)}</span></div>
    <div class="ln"><span class="mu">Gastos planejados</span><span class="bad">− ${num(p.gastos)}</span></div>
    <div class="ln"><span class="mu">Vou investir</span><span class="inv">− ${num(p.inv)}</span></div>
    <div class="ln tot"><span>Vai sobrar</span><span class="big ${p.sobra < 0 ? 'bad' : 'ok'}" style="font-size:22px">${money(p.sobra)}</span></div>
    ${p.sobra < 0 ? `<div class="mu bad" style="margin-top:4px">Previsto para fechar ${money(-p.sobra)} no negativo</div>` : ''}</div>`;
  if (!ed) h += `<div class="alert" style="cursor:default">Para mudar este mês, use as abas acima: Salário, Despesas, Gastos e Investir.</div>`;
  if (ed) {
    const g = guardadoAte(mk, at), mts = metasNoPlano(at);
    h += `<div class="card inv-card"><div class="row"><span class="inv">Guardado até aqui</span><b class="inv">${money(g)}</b></div><div class="inv" style="font-size:13px">o que você tem investido hoje + os investimentos planejados até ${MESES[Number(mk.slice(5)) - 1].toLowerCase()}</div>
      ${mts.map(({ m, chega }) => { const pc = Math.min(100, Math.round(g / Number(m.alvo) * 100));
        return `<div class="ln" style="margin-top:10px"><span>${esc(m.nome)}</span><span class="inv">${pc}%</span></div><div class="bar"><i style="width:${pc}%;background:var(--inv)"></i></div>
        <div class="mu">${chega ? (chega <= mk ? `Neste mês você já terá o valor da meta (${money(m.alvo)}).` : `Com esse planejamento, você chega na meta em ${mkNome(chega).toLowerCase()}.`) : `Com o que está planejado, ainda não chega em ${money(m.alvo)}. Planeje mais investimentos.`}</div>`; }).join('')}</div>`;
  }
  // Salário
  h += `<div class="sub"><span>Salário</span><span>${money(d.rec)}</span></div><div class="card">${d.ps.map(x => linhaMes(esc(x.desc || 'Salário'), `dia ${z(x.dia)}${pagUnico(x) ? ' · só neste mês' : ''}`, money(x.valor), ed ? `data-a="mzpag" data-id="${x.id}"` : '')).join('')}
    ${ed ? '<button class="link" data-a="mzrenda">+ Renda extra neste mês</button>' : ''}</div>`;
  // Contas
  h += `<div class="sub"><span>Contas</span><span>${money(p.fixas)}</span></div><div class="card">${d.fx.length ? d.fx.map(f => f.fat
      ? linhaMes(esc(f.desc), `vence dia ${z(f.dia)} · parcelas do cartão`, money(f.valor), ed ? `data-a="ef" data-id="${f.id}"` : '')
      : linhaMes(esc(f.desc), `vence dia ${z(f.dia)} · ${pagUnico(f) ? 'só neste mês' : 'todo mês'}${origem(f)}`, money(f.valor), ed ? `data-a="mzfx" data-id="${f.id}"` : '')).join('') : '<div class="mu">Nenhuma conta.</div>'}
    ${ed ? '<button class="link" data-a="mznf">+ Conta só deste mês</button>' : ''}</div>`;
  // Gastos planejados + sugestões pela média
  h += `<div class="sub"><span>Gastos planejados</span><span>${money(p.gastos)}</span></div><div class="card">${d.gs.length ? d.gs.map(g => linhaMes(esc(g.desc), `${esc(g.cat)}${g.data ? ' · dia ' + g.data.slice(8) : ''}${origem(g)}`, money(g.valor), ed ? `data-a="eg" data-id="${g.id}"` : '')).join('') : '<div class="mu">Nada planejado ainda.</div>'}
    ${ed ? '<button class="link" data-a="mzng">+ Gasto planejado</button>' : ''}</div>`;
  if (ed) { const sg = sugestoes(mk, at);
    if (sg.length) h += `<div class="sub"><span>Pela sua média dos últimos meses</span><button class="link" style="padding:0" data-a="mzsugall">Adicionar todos</button></div><div class="card">${sg.map(s =>
      `<div class="ln mzl"><span>${esc(s.cat)}<br><span class="mu">você costuma gastar ${money(s.valor)}</span></span><button class="pill" style="margin:0" data-a="mzsug" data-cat="${esc(s.cat)}">+ Adicionar</button></div>`).join('')}</div>`; }
  // Investimentos
  h += `<div class="sub"><span>Investimentos</span><span>${money(p.inv)}</span></div><div class="card">${d.ap.length ? d.ap.map(a => linhaMes(esc(S.invs.find(i => i.id === a.inv)?.nome || '—'), a.data ? 'dia ' + a.data.slice(8) : '', `<span class="inv">+ ${num(a.valor)}</span>`, ed ? `data-a="ea" data-id="${a.id}"` : '')).join('') : '<div class="mu">Nenhum investimento planejado.</div>'}
    ${ed ? '<button class="link" data-a="mzna">+ Investimento</button>' : ''}</div>`;
  if (ed) h += `<button class="btn" style="width:100%;margin-top:6px" data-a="mzcopia">Copiar gastos e investimentos de ${MESES[Number(ant.slice(5)) - 1].toLowerCase()}</button>
    <div class="mu" style="margin:8px 4px">Toque em um item para mudar ou tirar. Nas contas e no salário você escolhe se vale só para este mês ou deste mês em diante.</div>`;
  return h;
};
// Divide uma conta fixa ou parte do salário no mês mk: "so" = só neste mês, "diante" = deste mês em diante.
// novo = os dados novos (null = tirar). Os meses antes de mk continuam exatamente como estavam.
function mudaPorMes(tipo, o, mk, novo, modo) {
  const L = tipo === 'fixa' ? S.fixas : S.pags;
  const ini = o.desde && o.desde >= mk ? null : { ...o, ate: mkAdd(mk, -1) };
  const meio = novo ? { ...o, ...novo, desde: mk, ate: modo === 'so' ? mk : o.ate || null } : null;
  const fim = modo === 'so' && !(o.ate && o.ate <= mk) ? { ...o, desde: mkAdd(mk, 1) } : null;
  const partes = [ini, meio, fim].filter(Boolean);
  if (tipo === 'fixa') {
    const filtra = (m, p) => Object.fromEntries(Object.entries(m || {}).filter(([k]) => ativa(p, k)));
    partes.forEach((p, i) => { p.id = i ? uid() : o.id; p.pagas = filtra(o.pagas, p); p.tarefas = filtra(o.tarefas, p); });
    Object.keys(o.pagas || {}).forEach(m => { const p = partes.find(x => ativa(x, m)); if (!p) usaInv(o, -1); else if (p === meio) { usaInv(o, -1); usaInv(meio, 1); } });
    S.tasks = S.tasks.filter(t => { if (t.fixa !== o.id) return true; const p = partes.find(x => ativa(x, t.mes)); if (p) { t.fixa = p.id; return true; } return t.done; });
  }
  L.splice(L.indexOf(o), 1, ...partes);
}
const modoCampo = (o, mk) => pagUnico(o) ? [] : [{ k: 'modo', label: 'Valer para', type: 'select', value: 'so', options: [['so', `Só em ${mkNome(mk).toLowerCase()}`], ['diante', `De ${mkNome(mk).toLowerCase()} em diante`]] }];
const modoDe = o => pagUnico(o) ? 'so' : $('#frm').elements.modo?.value || 'so';
function fixaMesForm(f, mk) {
  form(`${f.desc} · ${mkNome(mk)}`, [
    { k: 'desc', label: 'Descrição', value: f.desc, req: true },
    { k: 'valor', label: 'Valor', type: 'money', value: f.valor, half: true, req: true },
    { k: 'dia', label: 'Dia do vencimento', type: 'number', value: f.dia, min: 1, max: 31, half: true },
    { k: 'cat', label: 'Categoria', type: 'select', value: f.cat, options: CATS, half: true },
    { k: 'pag', label: 'Tirar de onde', type: 'select', value: fonteVal(f, mk), options: fonteOptsMes(mk), half: true },
    ...modoCampo(f, mk)
  ], { extra: '<div class="mu">Os meses que já passaram não mudam.</div>',
    save: o => { mudaPorMes('fixa', f, mk, { desc: o.desc, valor: o.valor, dia: diaC(o.dia), cat: o.cat, pag: o.pag }, modoDe(f)); note('Planejamento salvo'); },
    del: () => { mudaPorMes('fixa', f, mk, null, modoDe(f)); }, delMsg: 'Tirar esta conta? Vale o que estiver escolhido em "Valer para". Os meses que já passaram não mudam.' });
}
function pagMesForm(p, mk) {
  const ajuste = S.pagsMes[mk];
  form(`${p.desc || 'Salário'} · ${mkNome(mk)}`, [
    { k: 'desc', label: 'Descrição', value: p.desc || '' },
    { k: 'valor', label: 'Valor', type: 'money', value: p.valor, half: true, req: true },
    { k: 'dia', label: 'Dia', type: 'number', value: p.dia, min: 1, max: 31, half: true },
    ...(ajuste ? [] : modoCampo(p, mk))
  ], { extra: '<div class="mu">Ex.: um aumento a partir de março, ou um mês com valor diferente. Os meses que já passaram não mudam.</div>',
    save: o => { const n = { desc: o.desc, valor: o.valor, dia: diaC(o.dia) };
      if (ajuste) Object.assign(p, n); else mudaPorMes('pag', p, mk, n, modoDe(p)); note('Planejamento salvo'); },
    del: () => { if (pagsDo(mk).length === 1) { alert('O mês precisa ter pelo menos um salário.'); return; }
      if (ajuste) S.pagsMes[mk] = ajuste.filter(x => x !== p); else mudaPorMes('pag', p, mk, null, modoDe(p)); },
    delMsg: 'Tirar esta parte do salário? Vale o que estiver escolhido em "Valer para".' });
}
const novoGastoMes = (mk, cat, valor) => { const p = pagsDo(mk)[0];
  S.gastos.push({ id: uid(), desc: cat, cat, valor, pag: p?.id || '', data: p ? dataPag(p, mk) : diaNoMes(mk, 1), mes: mk, feito: false, plan: valor, parc: 1 }); };
function copiaMes(mk) {
  const src = mkAdd(mk, -1), mv = d => d ? addMonths(d, 1) : '';
  const gs = gastosDo(src).filter(g => !deCc(g)), ap = aportesDo(src), fx = S.fixas.filter(f => f.desde === src && f.ate === src);
  const n = gs.length + ap.length + fx.length;
  if (!n) { alert(`${mkNome(src)} não tem gastos, investimentos ou contas só daquele mês para copiar.`); return; }
  if (!confirm(`Copiar ${plural(n, 'item', 'itens')} de ${mkNome(src)} para ${mkNome(mk)}? Entram como planejados: gastos, investimentos e contas só daquele mês. Depois você pode mudar ou tirar.`)) return;
  gs.forEach(g => S.gastos.push({ id: uid(), desc: g.desc, cat: g.cat, pag: g.pag, valor: g.valor, plan: g.valor, data: mv(g.data), mes: mk, feito: false, parc: 1 }));
  ap.forEach(a => S.aportes.push({ id: uid(), inv: a.inv, pag: a.pag, valor: a.valor, plan: a.valor, data: mv(a.data), mes: mk, feito: false }));
  fx.forEach(f => S.fixas.push({ id: uid(), desc: f.desc, valor: f.valor, cat: f.cat, pag: f.pag, dia: f.dia, voff: f.voff || 0, desde: mk, ate: mk, pagas: {}, tarefas: {} }));
  render(); note('Planejamento copiado');
}

V.pag = () => {
  const mk = proxOc(N.det.id), p = mk && pagsDo(mk).find(x => x.id === N.det.id);
  if (!p) { N.det = null; return V.financas(); }
  const c = calcPag(p, mk), de = x => fontePagId(x, mk) === p.id;
  const fx = fixasDo(mk).filter(de), gs = gastosDo(mk).filter(de), ap = aportesDo(mk).filter(de);
  const P = pendentes(), daqui = x => fontePagId(x, x.mes) === p.id;
  return `<button class="back" data-a="back">‹ Finanças</button><div class="big">${esc(p.desc || 'Salário')}</div><div class="mu" style="margin-bottom:10px">dia ${z(p.dia)}${pagUnico(p) ? ' · só uma vez' : ''}</div>
    <div class="card"><div class="ln"><span class="mu">Recebido</span><span>${money(p.valor)}</span></div><div class="ln"><span class="mu">Usado</span><span class="bad">− ${money(c.fixas + c.gastos + c.inv)}</span></div>
    <div class="ln tot"><span>Sobra</span><span class="${c.sobra < 0 ? 'bad' : 'ok'}">${money(c.sobra)}</span></div>${c.sobra < 0 ? `<div class="mu bad" style="margin-top:4px">Passou ${money(-c.sobra)} de ${esc(pagLabel(p))}</div>` : ''}</div>
    ${pendHtml({ fx: P.fx.filter(x => fontePagId(x.f, x.mk) === p.id), gs: P.gs.filter(daqui), ap: P.ap.filter(daqui) })}
    <div class="sub"><span>Despesas fixas · ${money(c.fixas)}</span><button class="link" style="padding:0" data-a="nf">+ Adicionar</button></div>${fx.map(f => fixaCard(f, mk)).join('') || '<div class="mu" style="margin:0 4px">Nenhuma</div>'}
    <div class="sub"><span>Gastos · ${money(c.gastos)}</span><button class="link" style="padding:0" data-a="ng">+ Adicionar</button></div>${gs.map(gastoCard).join('') || '<div class="mu" style="margin:0 4px">Nenhum</div>'}
    <div class="sub"><span>Investimento · ${money(c.inv)}</span><button class="link" style="padding:0" data-a="na">+ Adicionar</button></div>${ap.map(aporteCard).join('') || '<div class="mu" style="margin:0 4px">Nenhum</div>'}`;
};

/* ---------- Desafios do mês (Metas → Desafios) ---------- */
// S.desafios: [{ id, mes: 'AAAA-MM', area, tipo, nome, alvo, cat, hab, dias: [datas marcadas] }]
// tipo: treino (dias de treino), gasto (gastar no máximo numa categoria), investir (investir pelo menos), habito (dias de um hábito), dias (você marca)
const AREAS_DES = { treino: 'Treino', financas: 'Finanças', habitos: 'Hábitos', pessoal: 'Pessoal' };
const TIPOS_DES = [['treino', 'Treino: contar sozinho os dias de treino'], ['gasto', 'Finanças: gastar no máximo (uma categoria)'], ['investir', 'Finanças: investir pelo menos'], ['habito', 'Hábitos: contar os dias de um hábito'], ['dias', 'Eu marco os dias (qualquer desafio)']];
const areaDes = d => ({ treino: 'treino', gasto: 'financas', investir: 'financas', habito: 'habitos' })[d.tipo] || d.area || 'pessoal';
const corDes = d => { const a = areaDes(d); return a === 'pessoal' ? S.cores.metas : S.cores[a]; };
const mesNome = mk => MESES[Number(mk.slice(5, 7)) - 1];
const desafiosDoMes = mk => S.desafios.filter(d => d.mes === mk);
function desInfo(d) {
  const de = d.mes + '-01', ate = diaNoMes(d.mes, 31), noMes = x => !!x && x >= de && x <= ate, alvo = Number(d.alvo) || 0;
  const passou = ate < HOJE, dinheiro = d.tipo === 'gasto' || d.tipo === 'investir';
  let v = 0;
  if (d.tipo === 'treino') v = S.treinoDias.filter(noMes).length;
  else if (d.tipo === 'gasto') v = centavos(S.gastos.filter(g => g.cat === d.cat && noMes(g.data || g.mes + '-01')).reduce((s, g) => s + (Number(g.valor) || 0), 0));
  else if (d.tipo === 'investir') v = centavos(S.aportes.filter(a => aporteFeito(a) && noMes(a.data || a.mes + '-01')).reduce((s, a) => s + (Number(a.valor) || 0), 0));
  else if (d.tipo === 'habito') v = (S.habits.find(h => h.id === d.hab)?.log || []).filter(noMes).length;
  else v = d.dias.filter(noMes).length;
  const pct = alvo ? Math.min(100, Math.round(v / alvo * 100)) : 0;
  const ok = d.tipo === 'gasto' ? passou && v <= alvo : v >= alvo && alvo > 0;
  const falhou = d.tipo === 'gasto' ? v > alvo : passou && !ok;
  const un = { treino: ['treino', 'treinos'], habito: ['dia', 'dias'], dias: ['dia', 'dias'] }[d.tipo];
  const txt = dinheiro ? `${moneyIni(v)} de ${moneyIni(alvo)}` : `${v} de ${plural(alvo, ...un)}`;
  const curto = dinheiro ? moneyIni(v) : `${v}/${alvo}`;
  const lado = d.tipo === 'gasto' ? (v <= alvo ? (S.ocultarValores ? 'dentro do limite' : 'sobram ' + money(alvo - v)) : (S.ocultarValores ? 'passou do limite' : 'passou ' + money(v - alvo))) : pct + '%';
  return { v, alvo, pct, ok, falhou, txt, curto, lado, conta: d.tipo === 'dias' ? 'você marca os dias' : 'conta sozinho' };
}
const desCard = d => { const i = desInfo(d), cor = corDes(d);
  return `<div class="card click ${i.ok ? 'done' : i.falhou ? 'fail' : ''}" data-a="des" data-id="${d.id}"><div class="row"><span class="et" style="background:${cor}">${AREAS_DES[areaDes(d)]}</span><span class="mu" style="font-size:12px">${i.ok ? '🏆 Concluído' : i.falhou ? 'Não deu' : i.conta}</span></div>
  <div style="margin-top:8px"><b>${esc(d.nome)}</b></div><div class="bar"><i style="width:${d.tipo === 'gasto' ? Math.min(100, i.alvo ? i.v / i.alvo * 100 : 0) : i.pct}%;background:${d.tipo === 'gasto' && i.falhou ? 'var(--bad)' : cor}"></i></div>
  <div class="row"><span class="mu">${i.txt}</span><span class="mu ${d.tipo === 'gasto' ? (i.falhou ? 'bad' : 'ok') : ''}">${i.lado}</span></div></div>`; };
// Linha fina no topo de Treino, Finanças e Hábitos com o desafio do mês daquela área
const linhaDes = area => !abaOn('metas') ? '' : desafiosDoMes(mesKey(HOJE)).filter(d => areaDes(d) === area).map(d => { const i = desInfo(d);
  return `<div class="linha click" data-a="des" data-id="${d.id}" style="border-left-color:${corDes(d)}">🏆 <span class="nm">${esc(d.nome)}</span><span class="mini"><i style="width:${i.pct}%;background:${corDes(d)}"></i></span><b>${i.ok ? '✓' : i.curto}</b></div>`; }).join('');
function calendarioDes(d) {
  const [y, m] = d.mes.split('-').map(Number), n = new Date(y, m, 0).getDate(), ini = diaSemana(d.mes + '-01');
  return `<div class="mesd">${['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map(x => `<span class="cab">${x}</span>`).join('')}${'<span class="vz"></span>'.repeat(ini)}${Array.from({ length: n }, (_, i) => { const k = `${d.mes}-${z(i + 1)}`, on = d.dias.includes(k);
    return `<button class="${on ? 'on' : ''} ${k === HOJE ? 'hj' : ''}" ${k > HOJE ? 'disabled' : ''} data-a="desdia" data-id="${d.id}" data-day="${k}" style="--dc:${corDes(d)}">${on ? '✓' : i + 1}</button>`; }).join('')}</div>`;
}
function telaDesafio() {
  const d = S.desafios.find(x => x.id === N.det.id); if (!d) { N.det = null; return V.metas(); }
  const i = desInfo(d), cor = corDes(d), hab = d.tipo === 'habito' ? S.habits.find(h => h.id === d.hab) : null;
  const como = { treino: 'Conta sozinho cada dia em que você marca um exercício no Treino.', gasto: `Soma sozinho os gastos da categoria ${esc(d.cat || '')} lançados no mês.`, investir: 'Soma sozinho o que você investiu no mês (aportes feitos).', habito: hab ? `Conta sozinho os dias em que você marcou o hábito "${esc(hab.name)}".` : 'O hábito deste desafio foi excluído.', dias: 'Toque num dia para marcar ou desmarcar.' }[d.tipo];
  return `<button class="back" data-a="back">‹ Desafios</button><div class="card" style="margin-top:8px"><span class="et" style="background:${cor}">${AREAS_DES[areaDes(d)]}</span>
    <div class="big" style="margin:8px 0 2px">${esc(d.nome)}</div><div class="mu">Desafio de ${mesNome(d.mes).toLowerCase()}${d.mes.slice(0, 4) !== HOJE.slice(0, 4) ? ' de ' + d.mes.slice(0, 4) : ''} · ${i.conta}</div>
    ${d.tipo === 'dias' ? calendarioDes(d) : `<div class="bar" style="height:12px;margin-top:14px"><i style="width:${d.tipo === 'gasto' ? Math.min(100, i.alvo ? i.v / i.alvo * 100 : 0) : i.pct}%;background:${d.tipo === 'gasto' && i.falhou ? 'var(--bad)' : cor}"></i></div>`}
    <div class="row" style="margin-top:12px"><b>${i.txt}</b>${d.tipo === 'dias' && d.mes === mesKey(HOJE) && !d.dias.includes(HOJE) ? `<button class="btn p" style="background:${cor};padding:8px 14px" data-a="desdia" data-id="${d.id}" data-day="${HOJE}">✓ Marcar hoje</button>` : `<span class="mu ${i.ok ? 'ok' : i.falhou ? 'bad' : ''}">${i.ok ? '🏆 Concluído' : i.falhou ? 'Não deu' : i.lado}</span>`}</div>
    <div class="mu" style="margin-top:8px">${como}</div></div>
    <button class="btn" style="width:100%" data-a="edes" data-id="${d.id}">✎ Editar ou excluir</button>`;
}
function telaDesafios(seg) {
  const mk = mesKey(HOJE), l = desafiosDoMes(mk), falta = Number(diaNoMes(mk, 31).slice(8)) - Number(HOJE.slice(8));
  const antes = [...new Set(S.desafios.map(d => d.mes).filter(m => m < mk))].sort().reverse();
  return seg + `<div class="row" style="margin:4px 4px 10px"><b style="font-size:18px">Desafios de ${mesNome(mk).toLowerCase()}</b><span class="mu">${falta ? 'faltam ' + plural(falta, 'dia', 'dias') : 'último dia'}</span></div>` +
    (l.length ? l.map(desCard).join('') : vazioMsg('Nenhum desafio este mês. Toque no + para criar: treinar X vezes, gastar no máximo X com delivery, 30 dias sem açúcar...')) +
    (antes.length ? '<div class="sub"><span>Meses anteriores</span></div>' + antes.map(m => { const ds = desafiosDoMes(m), ok = ds.filter(d => desInfo(d).ok).length;
      return `<div class="card"><b>${mesNome(m)}${m.slice(0, 4) !== HOJE.slice(0, 4) ? ' de ' + m.slice(0, 4) : ''}</b><span class="mu"> · ${ok} de ${ds.length} concluídos</span>${ds.map(d => { const i = desInfo(d);
        return `<div class="dr click" data-a="des" data-id="${d.id}"><span>${i.ok ? '🏆 ' : ''}${esc(d.nome)}</span><span class="${i.ok ? 'ok' : 'mu'}">${i.ok ? '✓ ' : ''}${i.txt}</span></div>`; }).join('')}</div>`; }).join('') : '');
}
function desafioForm(d) {
  if (!d) { // 1º passo: como medir
    form(`Novo desafio de ${mesNome(mesKey(HOJE)).toLowerCase()}`, [{ k: 'tipo', label: 'Como medir', type: 'select', value: 'treino', options: TIPOS_DES.filter(([k]) => k !== 'habito' || S.habits.length) }],
      { extra: '<div class="mu">Os que contam sozinhos usam o que você já marca no app. No "Eu marco os dias", você marca cada dia que conseguiu.</div>', save: o => { setTimeout(() => desafioForm2({ tipo: o.tipo }), 0); } });
    return;
  }
  desafioForm2(d);
}
function desafioForm2(d) {
  const novo = !d.id, mk = d.mes || mesKey(HOJE), n = Number(diaNoMes(mk, 31).slice(8));
  const sug = { treino: 'Treinar 16 vezes no mês', gasto: 'Gastar pouco com Alimentação', investir: 'Guardar dinheiro', habito: S.habits[0] ? S.habits[0].name + ' todo dia' : '', dias: '' }[d.tipo];
  const campos = [{ k: 'nome', label: 'Nome do desafio', value: d.nome || sug, req: true }];
  if (d.tipo === 'treino') campos.push({ k: 'alvo', label: 'Quantas vezes treinar no mês', type: 'number', value: d.alvo || 16, min: 1, req: true });
  if (d.tipo === 'gasto') campos.push({ k: 'cat', label: 'Categoria', type: 'select', value: d.cat || 'Alimentação', options: CATS, half: true }, { k: 'alvo', label: 'Gastar no máximo', type: 'money', value: d.alvo || '', req: true, half: true });
  if (d.tipo === 'investir') campos.push({ k: 'alvo', label: 'Investir pelo menos', type: 'money', value: d.alvo || '', req: true });
  if (d.tipo === 'habito') campos.push({ k: 'hab', label: 'Qual hábito', type: 'select', value: d.hab || S.habits[0]?.id, options: S.habits.map(h => [h.id, h.name]) }, { k: 'alvo', label: 'Quantos dias no mês', type: 'number', value: d.alvo || n, min: 1, req: true });
  if (d.tipo === 'dias') campos.push({ k: 'area', label: 'Área', type: 'select', value: d.area || 'habitos', options: Object.entries(AREAS_DES), half: true }, { k: 'alvo', label: 'Quantos dias', type: 'number', value: d.alvo || n, min: 1, max: n, req: true, half: true });
  form(novo ? `Novo desafio de ${mesNome(mk).toLowerCase()}` : 'Editar desafio', campos, {
    extra: `<div class="mu">${{ treino: 'Conta sozinho cada dia em que você marca um exercício no Treino.', gasto: 'Soma sozinho os gastos dessa categoria lançados no mês. Concluído se, no fim do mês, ficar dentro do limite.', investir: 'Soma sozinho os aportes feitos no mês, em Finanças → Investir.', habito: 'Conta sozinho os dias em que você marcar esse hábito no mês.', dias: 'Depois de salvar, marque cada dia que conseguir (no desafio ou na tela inicial).' }[d.tipo]}</div>`,
    save: o => { if (!(o.alvo > 0)) { alert('Informe a meta do desafio.'); return false; }
      if (novo) { const x = { id: uid(), mes: mk, tipo: d.tipo, dias: [], ...o }; S.desafios.push(x); N.tab = 'metas'; N.sub.metas = 'desafios'; N.det = null; } else Object.assign(d, o); },
    del: novo ? null : () => { S.desafios = S.desafios.filter(x => x !== d); N.det = null; }, delMsg: 'Excluir este desafio?' });
}
const desafiosResumo = () => { if (!abaOn('metas')) return ''; const l = desafiosDoMes(mesKey(HOJE)); if (!l.length) return '';
  const marcar = l.filter(d => d.tipo === 'dias' && !d.dias.includes(HOJE));
  return `<div class="card"><div class="row click" data-a="vdes"><b>🏆 Desafios de ${mesNome(mesKey(HOJE)).toLowerCase()}</b><span class="mu">ver todos ›</span></div>
    ${l.map(d => { const i = desInfo(d); return `<div class="click" data-a="des" data-id="${d.id}" style="margin-top:12px"><div class="row" style="font-size:14px;gap:10px"><span>${i.ok ? '🏆 ' : ''}${esc(d.nome)}</span><span class="mu" style="white-space:nowrap">${i.curto}</span></div><div class="bar" style="height:6px"><i style="width:${i.pct}%;background:${corDes(d)}"></i></div></div>`; }).join('')}
    ${marcar.map(d => `<div class="row" style="margin-top:12px;gap:10px"><span class="mu" style="font-size:14px">${esc(d.nome)}: fez hoje?</span><button class="btn p" style="background:${corDes(d)};padding:8px 14px;white-space:nowrap" data-a="desdia" data-id="${d.id}" data-day="${HOJE}">✓ Marcar</button></div>`).join('')}</div>`; };

const corCat = n => S.metaCats.find(c => c.nome === n)?.cor || '#6b7280';
const catTag = n => `<span class="cattag"><i class="dot" style="background:${corCat(n)}"></i>${esc(n)}</span>`;
// Filtro por categoria: só aparece quando a tela tem metas de mais de uma categoria
function filtroCat(l) {
  const usadas = S.metaCats.filter(c => l.some(m => m.cat === c.nome)), sel = usadas.length > 1 && usadas.some(c => c.nome === N.catF) ? N.catF : '';
  return { f: x => sel ? x.filter(m => m.cat === sel) : x,
    html: usadas.length < 2 ? '' : `<div class="tipos" style="margin-top:10px"><button class="${sel ? '' : 'on'}" data-a="catf" data-c="">Todas</button>${usadas.map(c => `<button class="${sel === c.nome ? 'on' : ''}" data-a="catf" data-c="${esc(c.nome)}"><i class="dot" style="background:${c.cor}"></i>${esc(c.nome)}</button>`).join('')}</div>` };
}
const corLivre = () => PALETA_CAT.find(c => !S.metaCats.some(x => x.cor === c)) || PALETA_CAT[0];
function catForm(c) {
  const fixa = c?.nome === 'Pessoal', usos = c ? S.metas.filter(m => m.cat === c.nome).length : 0;
  form(c ? 'Editar categoria' : 'Nova categoria', [
    ...(fixa ? [] : [{ k: 'nome', label: 'Nome', value: c?.nome || '', req: true }]),
    { k: 'cor', label: 'Cor', type: 'cor', value: c?.cor || corLivre() }
  ], { extra: fixa ? '<div class="mu">"Pessoal" é a categoria padrão: dá para mudar a cor, mas não o nome.</div>' : '',
    save: o => {
      if (!fixa && (!o.nome || S.metaCats.some(x => x !== c && mesmaCat(x.nome, o.nome)))) { alert(o.nome ? 'Já existe uma categoria com esse nome.' : 'Escreva o nome da categoria.'); return false; }
      if (!c) { S.metaCats.push({ nome: o.nome, cor: o.cor }); return; }
      if (!fixa) { S.metas.forEach(m => { if (m.cat === c.nome) m.cat = o.nome; }); c.nome = o.nome; }
      c.cor = o.cor; },
    del: c && !fixa ? () => { S.metas.forEach(m => { if (m.cat === c.nome) m.cat = 'Pessoal'; }); S.metaCats = S.metaCats.filter(x => x !== c); } : null,
    delMsg: usos ? `Excluir esta categoria? ${plural(usos, 'meta passa', 'metas passam')} para "Pessoal".` : 'Excluir esta categoria?' });
}

V.metas = () => {
  if (N.det?.type === 'meta') return V.meta();
  if (N.det?.type === 'desafio') return telaDesafio();
  if (N.sub.metas === 'desafios') return telaDesafios(`<div class="seg">${[['ano', 'Ano'], ['meses', 'Meses'], ['desafios', 'Desafios']].map(([k, l]) => `<button class="${N.sub.metas === k ? 'on' : ''}" data-sub="metas:${k}">${l}</button>`).join('')}</div>`);
  const all = metasDoAno();
  if (N.det?.type === 'mes') {
    const l = all.filter(m => m.mes === N.det.m), mens = mensaisDo(N.det.m), past = mesPassou(N.det.m), fc = filtroCat([...l, ...mens]), lf = fc.f(l), mf = fc.f(mens);
    const ok = l.filter(m => metaInfo(m).done).length + mens.filter(m => m.mesOk?.[N.det.m]).length, tot = l.length + mens.length;
    return `<button class="back" data-a="back">‹ Meses</button><div class="big">${MESES[N.det.m]}</div><div class="mu" style="margin-bottom:10px">${plural(tot, 'meta', 'metas')} · ${plural(ok, 'concluída', 'concluídas')}</div>` + resumoMes(N.det.m) + fc.html +
      (lf.length || !mf.length ? (lf.length ? `<div class="sub"><span>Metas de ${MESES[N.det.m].toLowerCase()}</span></div>` : '') + metaCards(lf, past) : '') +
      (mf.length ? '<div class="sub"><span>Das metas do ano</span></div>' + mf.map(m => mensalCard(m, N.det.m, past)).join('') : '');
  }
  const sub = N.sub.metas, ok = all.filter(m => metaInfo(m).done).length;
  const top = `<div class="row" style="margin-bottom:6px"><button class="link" data-a="ano" data-d="-1">‹ ${N.ano - 1}</button><b>${N.ano}</b><button class="link" data-a="ano" data-d="1">${N.ano + 1} ›</button></div>
    <div class="seg">${[['ano', 'Ano'], ['meses', 'Meses'], ['desafios', 'Desafios']].map(([k, l]) => `<button class="${sub === k ? 'on' : ''}" data-sub="metas:${k}">${l}</button>`).join('')}</div>`;
  const doAno = all.filter(m => m.mes === 'ano'), fa = filtroCat(doAno);
  if (sub === 'ano') return top + `<div class="card"><div class="row"><span class="mu">Progresso do ano</span><b>${ok} de ${plural(all.length, 'meta', 'metas')}</b></div><div class="bar"><i style="width:${all.length ? ok / all.length * 100 : 0}%"></i></div></div><div class="sub"><span>Metas para o ano todo</span></div>` + fa.html + metaCards(fa.f(doAno), N.ano < anoAtual());
  const cur = N.ano === anoAtual() ? mesAtual() : -1;
  return top + MESES.map((n, i) => { const l0 = all.filter(m => m.mes === i), mens = mensaisDo(i), past = mesPassou(i);
    const l = { length: l0.length + mens.length }, d = l0.filter(m => metaInfo(m).done).length + mens.filter(m => m.mesOk?.[i]).length;
    const cls = l.length && d === l.length ? 'done' : (past && d < l.length ? 'fail' : '');
    const txt = !l.length ? 'Nenhuma meta' : d === l.length ? `${d} de ${l.length} ✓` : past ? `${plural(l.length - d, 'não concluída', 'não concluídas')}` : `${d} de ${l.length}`;
    return `<div class="card row click ${cls}" data-a="mesd" data-m="${i}" style="${i === cur ? 'box-shadow:inset 0 0 0 2px var(--c)' : ''}"><b class="ttl">${n}${i === cur ? ' <span class="pill" style="margin:0">atual</span>' : ''}</b><span class="mu ${cls === 'fail' ? 'bad' : cls === 'done' ? 'ok' : ''}">${txt} ›</span></div>`; }).join('');
};
function metaCards(l, past) {
  if (!l.length) return vazioMsg('Nenhuma meta. Toque no + para criar.');
  return l.map(m => { const i = metaInfo(m), fail = past && !i.done; return `<div class="card click ${i.done ? 'done' : fail ? 'fail' : ''}" data-a="meta" data-id="${m.id}"><div class="row"><span class="ttl">${esc(m.nome)}</span><span class="mu ${i.done ? 'ok' : fail ? 'bad' : ''}">${i.done ? '✓ Concluída' : fail ? 'Não concluída' : catTag(m.cat)}</span></div>
    <div class="bar"><i style="width:${i.pct}%;${i.done ? 'background:var(--ok)' : fail ? 'background:var(--bad)' : ''}"></i></div><div class="row mu"><span>${i.done || fail ? catTag(m.cat) + ' · ' : ''}${i.txt}</span><span>${i.pct}%</span></div></div>`; }).join('');
}
const metaHabCard = x => { const hj = habNoDia(x.h, HOJE), f = x.h.log.includes(HOJE);
  return `<div class="card ${x.ok ? 'done' : ''}"><div class="item">${hj ? `<button class="ck ${f ? 'on' : ''}" data-a="th" data-id="${x.h.id}" data-day="${HOJE}" aria-label="Feito hoje">${f ? '✓' : ''}</button>` : ''}
    <div class="grow" data-a="eh" data-id="${x.h.id}"><div class="ttl">${esc(x.h.name)}</div><div class="mu">${diasTxt(x.h)}${x.alvo ? ` · ${x.f} de ${plural(x.alvo, 'dia', 'dias')}` : ' · sem dias neste período'}${hj ? (f ? ' · feito hoje' : ' · fez hoje?') : ''}</div>
    <div class="bar" style="height:6px"><i style="width:${Math.round(x.frac * 100)}%;${x.ok ? 'background:var(--ok)' : ''}"></i></div></div></div>
    <div class="row" style="margin-top:4px"><span class="mu" style="font-size:12px">${x.plano ? `${META_HAB}% dos ${plural(x.plano, 'dia planejado', 'dias planejados')}` : ''}</span><button class="link" style="padding:4px 0" data-a="mdhab" data-id="${x.h.id}">Tirar da meta</button></div></div>`; };
function subForm(m, x) {
  const [ini, fim] = periodoMeta(m);
  form(x ? 'Editar tarefa' : 'Nova tarefa da meta', [
    { k: 'n', label: 'O que fazer', value: x?.n || '', req: true },
    { k: 'date', label: 'Data (opcional)', type: 'date', value: x ? x.date || '' : HOJE < ini ? ini : HOJE > fim ? '' : HOJE }
  ], { extra: `<div class="mu">Da meta: ${esc(m.nome)}</div><div class="mu">Com data, aparece na Rotina no dia certo. Sem data, fica só dentro da meta.</div>`,
    save: o => { const d = { n: o.n, date: o.date || '' }; if (x) Object.assign(x, d); else { m.subs.push({ id: uid(), done: false, ...d }); note('Tarefa adicionada'); } },
    del: x ? () => { m.subs = m.subs.filter(y => y !== x); } : null, delMsg: 'Excluir esta tarefa da meta?' });
}
function metaHabForm(m) {
  const [ini, fim] = periodoMeta(m), livres = S.habits.filter(h => h.id !== m.hab && !(m.habs || []).some(x => x.id === h.id)), comeca = HOJE > ini && HOJE <= fim ? HOJE : ini;
  form('Hábito para a meta', [
    ...(livres.length ? [{ k: 'qual', label: 'Hábito', type: 'select', value: '', options: [['', '+ Criar um hábito novo'], ...livres.map(h => [h.id, h.name])] }] : []),
    { k: 'name', label: 'Nome do hábito' },
    { k: 'dias', label: 'Em quais dias', type: 'dias', value: [] }
  ], { extra: `<div class="mu" id="dicaDias">Sem dias marcados = todo dia.</div><div class="mu">Da meta: ${esc(m.nome)}. Ela avança cada vez que você marca o hábito. Basta cumprir ${META_HAB}% dos dias planejados.</div>`,
    save: o => { let h = o.qual ? S.habits.find(x => x.id === o.qual) : null, de = comeca;
      if (!h) { if (!o.name) { alert('Escreva o nome do hábito.'); return false; }
        h = { id: uid(), log: [], name: o.name, inicio: comeca, dias: o.dias.length === 7 ? [] : o.dias }; S.habits.push(h); }
      else { const ja = h.log.filter(d => d >= ini && d <= fim).sort()[0]; if (ja && ja < de) de = ja; } // hábito que já vinha sendo marcado no período conta desde a primeira marca
      m.habs = [...(m.habs || []), { id: h.id, de }]; note('Hábito ligado à meta'); } });
  const f = $('#frm'), q = f.elements.qual;
  if (q) q.addEventListener('change', () => { const v = q.value ? 'none' : ''; f.elements.name.closest('label').style.display = v; f.querySelector('.campo').style.display = v; $('#dicaDias').style.display = v; });
}
V.meta = () => {
  const m = S.metas.find(x => x.id === N.det.id); if (!m) { N.det = null; return V.metas(); }
  const i = metaInfo(m);
  return `<button class="back" data-a="back">‹ ${N.det.volta ? 'Rotina' : m.mes === 'ano' ? 'Ano' : MESES[m.mes]}</button><div class="big">${esc(m.nome)}</div><div class="mu" style="margin-bottom:10px">${catTag(m.cat)} · ${m.mes === 'ano' ? 'ano todo de ' + (m.ano || N.ano) : MESES[m.mes].toLowerCase() + ' de ' + (m.ano || N.ano)}</div>
    <div class="card ${i.done ? 'done' : ''}"><div class="row"><span class="mu">${i.txt}</span><b>${i.pct}%</b></div><div class="bar"><i style="width:${i.pct}%;${i.done ? 'background:var(--ok)' : ''}"></i></div>${m.desc ? `<div class="mu" style="margin-top:6px">${esc(m.desc)}</div>` : ''}${i.done ? '<div class="mu" style="margin-top:6px"><span class="ok"><b>Meta atingida!</b></span></div>' : ''}</div>
    <div class="two" style="margin:10px 0 4px"><button class="btn p" style="flex:1" data-a="nsub">+ Tarefa</button>${abaOn('habitos') ? '<button class="btn p" style="flex:1" data-a="mnhab">+ Hábito</button>' : ''}</div>
    ${mesesDaMeta(m).length ? `<div class="sub"><span>Cada mês: ${esc(m.mensal)}</span><span>${mesesDaMeta(m).filter(k => m.mesOk?.[k]).length} de ${mesesDaMeta(m).length}</span></div>` + mesesDaMeta(m).map(k => { const ok = !!m.mesOk?.[k], fail = (m.ano || N.ano) < anoAtual() || ((m.ano || N.ano) === anoAtual() && k < mesAtual());
      return `<div class="card ${ok ? 'done' : fail ? 'fail' : ''}" style="padding:10px 14px"><div class="item"><button class="ck ${ok ? 'on' : ''}" data-a="tmes" data-id="${m.id}" data-m="${k}" aria-label="Concluir">${ok ? '✓' : ''}</button><div class="grow"><span class="ttl">${MESES[k]}</span>${fail && !ok ? ' <span class="mu bad">· não concluída</span>' : ''}</div></div></div>`; }).join('') : ''}
    ${m.subs.length ? `<div class="sub"><span>Tarefas</span><span>${m.subs.filter(x => x.done).length} de ${m.subs.length}</span></div>` + m.subs.map(x => `<div class="card ${x.done ? 'done' : ''}"><div class="item"><button class="ck ${x.done ? 'on' : ''}" data-a="tsub" data-id="${x.id}" aria-label="Concluir">${x.done ? '✓' : ''}</button><div class="grow" data-a="esub" data-id="${x.id}"><div class="ttl">${esc(x.n)}</div><div class="mu">${!x.date ? 'Sem data' : !x.done && x.date < HOJE ? `<span class="late">Atrasada · ${fmtDate(x.date)}</span>` : fmtDate(x.date)}</div></div></div></div>`).join('') : ''}
    ${habsDaMeta(m).length ? '<div class="sub"><span>Hábitos</span></div>' + habsDaMeta(m).map(x => metaHabCard(x)).join('') : ''}
    ${i.tot ? '' : `<div class="card"><div class="mu">Adicione <b>tarefas</b> (o que se faz uma vez) ou <b>hábitos</b> (o que se repete) para a meta avançar sozinha. Se preferir, marque a meta direto.</div><button class="btn" style="margin-top:10px" data-a="mdone">${m.done ? 'Desmarcar conclusão' : 'Marcar como concluída'}</button></div>`}
    <div class="row" style="margin-top:12px"><button class="link" data-a="emeta">✎ Editar meta</button><button class="link del" style="margin:0" data-a="dmeta">Excluir meta</button></div>`;
};

V.ajustes = () => {
  const b = S.backup;
  const ult = b.last ? new Date(b.last).toLocaleString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'nunca';
  return `<div class="card"><b>Abas do app</b><div class="mu">Desligue o que você não usa. A aba some do menu, mas os dados ficam guardados. Ligando de novo, volta tudo como estava.</div>
    ${PARTES.map(([k, n, o]) => `<button class="tg ${abaOn(k) ? '' : 'off'}" data-a="aba" data-k="${k}" role="switch" aria-checked="${abaOn(k)}"><span><span class="dot" style="background:${S.cores[k]}"></span>${n}${o ? ` <span class="mu" style="font-size:12px">· ${o}</span>` : ''}</span><span class="sw2 ${abaOn(k) ? 'on' : ''}"></span></button>`).join('')}
    <div class="mu" style="margin-top:10px">Precisa ter pelo menos uma ligada.</div></div>
  <div class="card"><b>Aparência</b><div class="mu">Automático segue o modo claro/escuro do iPhone.</div>
    <div class="seg" style="margin:10px 0 0">${[['auto', 'Automático'], ['claro', '☀ Claro'], ['escuro', '☾ Escuro']].map(([v, l]) => `<button class="${(S.tema || 'auto') === v ? 'on' : ''}" data-a="tema" data-v="${v}">${l}</button>`).join('')}</div></div>
  <div class="card"><b>Cores das abas</b><div class="mu">Toque numa cor para trocar a cor da aba.</div>
  ${abasDoMenu().map(k => `<div style="margin-top:12px"><span class="dot" style="background:${S.cores[k]}"></span>${NOMES[k]}<div class="swatches">${PALETA.map(c => `<button class="sw ${S.cores[k] === c ? 'on' : ''}" style="background:${c}" data-a="cor" data-k="${k}" data-c="${c}" aria-label="Cor ${c}"></button>`).join('')}</div></div>`).join('')}
  <button class="link" style="margin-top:10px" data-a="corp">Restaurar cores</button></div>
  ${abaOn('metas') ? `<div class="card"><b>Categorias das metas</b><div class="mu">Toque numa categoria para mudar o nome ou a cor, ou excluir.</div>
  <div class="cats" style="margin:10px 0 4px">${S.metaCats.map(c => `<button class="chip" data-a="ecat" data-c="${esc(c.nome)}"><i class="dot" style="background:${c.cor}"></i>${esc(c.nome)}</button>`).join('')}</div>
  <button class="link" data-a="ncat">+ Nova categoria</button></div>` : ''}
  <div class="card"><b>Backup</b><div class="mu" style="margin:4px 0 10px">Seus dados ficam só neste iPhone. Se apagar o app, eles somem. Salve um backup no app Arquivos ou no iCloud Drive.</div>
    <div class="ln" style="margin-bottom:10px"><span class="mu">Último backup</span><span>${ult}</span></div>
    <label style="margin-bottom:10px">Lembrar de fazer backup<select data-a="freq">${[[1, 'Todo dia'], [3, 'A cada 3 dias'], [7, 'Toda semana'], [0, 'Nunca lembrar']].map(([v, l]) => `<option value="${v}" ${b.freq === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    <div class="btns"><button class="btn p" data-a="exp">Salvar backup agora</button><button class="btn" data-a="imp">Restaurar backup</button></div></div>
  <div class="card"><b>Seus dados</b><div class="mu" style="margin-top:4px">${plural(S.tasks.length, 'tarefa', 'tarefas')} · ${plural(S.habits.length, 'hábito', 'hábitos')} · ${plural(S.treino.reduce((s, d) => s + d.ex.length, 0), 'exercício', 'exercícios')} · ${plural(S.fixas.length, 'despesa fixa', 'despesas fixas')} · ${plural(S.gastos.length, 'gasto', 'gastos')} · ${plural(S.invs.length, 'investimento', 'investimentos')} · ${plural(S.metas.length, 'meta', 'metas')}</div>
    <button class="btn d" style="margin-top:10px" data-a="zerar">Apagar todos os dados</button></div>
  <div class="mu" style="text-align:center;margin:14px 0">Organiza · funciona sem internet</div>`;
};

/* ---------- Tema claro / escuro ---------- */
const sistemaEscuro = matchMedia('(prefers-color-scheme: dark)');
function aplicaTema() {
  const escuro = S.tema === 'escuro' || (S.tema !== 'claro' && sistemaEscuro.matches);
  document.documentElement.dataset.tema = escuro ? 'escuro' : 'claro';
  document.querySelector('meta[name="theme-color"]').content = escuro ? '#0f0f12' : '#f5f5f7';
  return escuro;
}
sistemaEscuro.addEventListener?.('change', () => render());

/* ---------- Render ---------- */
function render() {
  HOJE = key(new Date());
  try { syncFixas(); } catch (e) { console.error(e); }
  salvar();
  if (!['resumo', 'ajustes'].includes(N.tab) && !abaVisivel(N.tab)) { N.tab = 'resumo'; N.det = null; }
  const t = N.tab;
  const escuro = aplicaTema();
  const cor = t === 'resumo' || t === 'ajustes' ? (escuro ? '#e5e7eb' : '#111827') : S.cores[t];
  document.documentElement.style.setProperty('--c', cor);
  let sub = longDate(HOJE);
  if (t === 'financas') sub = 'Salário, despesas, gastos e investimentos';
  if (t === 'metas') { const all = metasDoAno(); sub = `${all.filter(m => metaInfo(m).done).length} de ${plural(all.length, 'meta concluída', 'metas concluídas')} em ${N.ano}`; }
  if (t === 'ajustes') sub = 'Aparência, cores, backup e dados';
  if (t === 'listas') sub = 'Compras, viagens e o que mais quiser';
  const titulo = t === 'metas' ? `Metas de ${N.ano}` : NOMES[t];
  $('#hd').innerHTML = `<div class="t"><h1 data-go="${t}" style="cursor:pointer">${titulo}</h1><small>${sub}</small></div>
    ${t === 'financas' ? `<button class="ib" data-a="olho" aria-label="${S.ocultarValores ? 'Mostrar valores' : 'Esconder valores'}">${svg(S.ocultarValores ? 'olhoX' : 'olho')}</button>` : ''}
    ${t === 'resumo' ? `<button class="ib" data-a="olho" aria-label="${S.ocultarValores ? 'Mostrar valores' : 'Esconder valores'}">${svg(S.ocultarValores ? 'olhoX' : 'olho')}</button>` : `<button class="ib" data-go="resumo" aria-label="Resumo do dia">${svg('home')}</button>`}
    <button class="ib" data-go="ajustes" aria-label="Ajustes">${svg('gear')}</button>`;
  // Se uma tela der erro, mostra um aviso em vez de deixar o app em branco (os dados continuam salvos)
  // Finanças: com o olho fechado, todos os valores de todas as telas ficam escondidos
  try { $('#view').innerHTML = t === 'financas' ? ocultaNums(V[t]()) : V[t](); }
  catch (e) { console.error(e); $('#view').innerHTML = `<div class="card"><b>Algo deu errado nesta tela</b><div class="mu" style="margin:4px 0 10px">Seus dados continuam salvos. Faça um backup e me conte o que você estava fazendo.</div><button class="btn p" data-a="exp">Fazer backup</button></div>`; }
  $('#nav').innerHTML = `<div class="in">${abasDoMenu().map(k => `<button data-go="${k}" style="${t === k ? `color:${S.cores[k]};font-weight:600` : ''}">${svg(k)}${NOMES[k]}</button>`).join('')}</div>`;
  const fs = N.sub.financas;
  const ts = N.sub.treino || 'semana';
  const fabOn = t === 'tarefas' || (t === 'listas' && !N.det && S.listaTipos.length) ||
    (t === 'treino' && (N.det || (ts !== 'semana' && !(ts === 'evol' && N.sub.treinoEvol === 'cargas')))) ||
    (t === 'financas' && S.pags.length && (N.det?.cartao || (!N.det && fs === 'cartao')) ) ||
    (t === 'financas' && S.pags.length && !N.det && (fs === 'investir' || (ocorrencias().length && fs !== 'salario' && fs !== 'meses'))) ||
    (t === 'metas' && N.det?.type !== 'meta' && N.det?.type !== 'desafio' && !(N.sub.metas === 'meses' && !N.det));
  $('#fab').hidden = !fabOn;
}

/* ---------- Cliques ---------- */
// Campo de valor: formata em reais enquanto digita (1 → R$ 0,01, 1234 → R$ 12,34)
document.addEventListener('input', e => {
  const el = e.target;
  if (el.classList?.contains('tempo')) { const d = el.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 5); el.value = d ? `${Math.floor(Number(d) / 100)}:${d.slice(-2).padStart(2, '0')}` : ''; return; }
  if (!el.classList?.contains('money')) return;
  const dig = el.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 11);
  el.value = dig ? money(Number(dig) / 100) : '';
});
document.addEventListener('change', e => {
  if (e.target.matches('select[data-a="freq"]')) { S.backup.freq = Number(e.target.value); S.backup.adiado = null; render(); note('Lembrete atualizado'); }
});
// Listas: campo "Novo item" adiciona sem abrir janela e continua pronto para o próximo
document.addEventListener('submit', e => {
  if (e.target.id !== 'addit') return;
  e.preventDefault();
  const l = listaAberta(), n = e.target.elements.n.value.trim(); if (!l || !n) return;
  l.itens.push({ id: uid(), n, valor: 0, ok: false }); render();
  $('#addit input')?.focus();
});
$('#importFile').addEventListener('change', e => { const f = e.target.files[0]; if (f) importar(f); e.target.value = ''; });

document.addEventListener('click', e => {
  if (e.target.closest('dialog')) return;
  const g = e.target.closest('[data-go]'); if (g) { go(g.dataset.go); return; }
  const s = e.target.closest('[data-sub]'); if (s) { const [tab, k] = s.dataset.sub.split(':'); N.sub[tab] = k; if (tab === 'financas' && k === 'meses') N.mes = mesesAtuais()[0]; render(); return; }
  const el = e.target.closest('[data-a]'); if (!el || el.tagName === 'SELECT') return;
  const a = el.dataset.a, id = el.dataset.id;
  const T = () => S.tasks.find(x => x.id === id);
  switch (a) {
    case 'back':
      if (N.det?.volta) { N.tab = 'tarefas'; N.sub.tarefas = 'mes'; N.det = null; render(); window.scrollTo(0, 0); break; }
      if (N.tab === 'metas' && N.det?.type === 'meta') { const m = S.metas.find(x => x.id === N.det.id); if (!m || m.mes === 'ano') { N.det = null; N.sub.metas = 'ano'; } else N.det = { type: 'mes', m: m.mes }; }
      else N.det = null;
      render(); break;
    case 'lemb': lembreteBackup(); break;
    case 'tt': toggleTask(T()); render(); break;
    case 'et': taskForm(T()); break;
    case 'clr': {
      const sub = el.dataset.sub2;
      const noView = t => sub === 'hoje' ? t.date <= HOJE : t.date > HOJE && t.lista === (sub === 'semanal' ? 'semana' : 'mes');
      if (confirm('Apagar as tarefas concluídas desta lista?')) { S.tasks = S.tasks.filter(t => !(t.done && noView(t))); render(); }
      break;
    }
    case 'toweek': { const t = T(); form('Adicionar ao semanal', [{ k: 'date', label: 'Em qual dia vou fazer?', type: 'date', value: addDays(HOJE, 1), min: HOJE, req: true }],
      { save: o => { if (!o.date) return false; t.date = o.date; t.lista = 'semana'; note(o.date <= HOJE ? 'Tarefa movida para Hoje' : 'Tarefa movida para o Semanal'); } }); break; }
    case 'th': { const h = S.habits.find(x => x.id === id), d = el.dataset.day; h.log = h.log.includes(d) ? h.log.filter(x => x !== d) : [...h.log, d]; render(); break; }
    case 'olho': S.ocultarValores = !S.ocultarValores; render(); break;
    case 'aba': { const k = el.dataset.k, off = S.abasOff || [];
      if (abaOn(k) && PARTES.filter(([x]) => abaOn(x)).length === 1) { alert('Deixe pelo menos uma parte do app ligada.'); break; }
      S.abasOff = abaOn(k) ? [...off, k] : off.filter(x => x !== k); render(); break; }
    case 'eh': habitoForm(S.habits.find(x => x.id === id)); break;
    // Listas
    case 'ltipo': N.sub.listas = id; render(); break;
    case 'ntipo': tipoForm(null); break;
    case 'etipo': tipoForm(tipoDe(id)); break;
    case 'lst': N.det = { lista: id }; render(); window.scrollTo(0, 0); break;
    case 'elst': listaForm(S.listas.find(x => x.id === id)); break;
    case 'lit': { const l = listaAberta(), i = l?.itens.find(x => x.id === id); if (i) { i.ok = !i.ok; render(); } break; }
    case 'eit': { const l = listaAberta(), i = l?.itens.find(x => x.id === id); if (i) itemForm(l, i); break; }
    case 'lclr': { const l = listaAberta(); if (l && confirm('Tirar da lista os itens já comprados?')) { l.itens = l.itens.filter(i => !i.ok); render(); } break; }
    case 'ldesm': { const l = listaAberta(); if (l) { l.itens.forEach(i => { i.ok = false; }); render(); } break; }
    case 'lgasto': { const l = listaAberta(); if (!l) break; if (!S.pags.length && !S.invs.length && !S.cartoes.length) { alert('Cadastre primeiro o seu salário em Finanças.'); break; }
      gastoForm(null, null, { desc: l.nome, valor: centavos(soma(l.itens.filter(i => i.ok))), feito: true, depois: () => { l.itens = l.itens.filter(i => !i.ok); note('Gasto criado em Finanças'); } }); break; }
    // Treino: evolução
    case 'ncorpo': corpoForm(null); break;
    case 'ecorpo': corpoForm(S.corpo.find(x => x.id === id)); break;
    case 'cgraf': N.sub.corpoGraf = N.sub.corpoGraf === el.dataset.k ? '' : el.dataset.k; render(); break;
    case 'cmeta': form('Meta de peso', [{ k: 'meta', label: 'Meta de peso (kg)', type: 'dec', value: S.corpoMeta || '' }], { extra: '<div class="mu">Deixe vazio para tirar a meta.</div>', save: o => { S.corpoMeta = o.meta > 0 ? o.meta : 0; } }); break;
    case 'evex': { const i = Number(el.dataset.i), ex = S.treino[i]?.ex.find(x => x.id === id); if (ex) { N.det = { i }; render(); exForm(ex); } break; }
    case 'tday': if (el.dataset.tab) N.tab = el.dataset.tab; N.det = { i: Number(el.dataset.i) }; render(); window.scrollTo(0, 0); break;
    case 'dname': { const d = S.treino[N.det.i]; form(`Nome do treino de ${DIAS[N.det.i].toLowerCase()}`, [{ k: 'name', label: 'Nome (opcional)', value: d.name }], { save: o => { d.name = o.name; } }); break; }
    case 'tex': { const ex = S.treino[N.det.i].ex.find(x => x.id === id); ex.feito = exFeito(ex) ? null : segundaDa(HOJE); if (ex.feito) marcaTreino(); render(); break; }
    case 'eex': exForm(S.treino[N.det.i].ex.find(x => x.id === id)); break;
    case 'nex': exForm(null); break;
    case 'ntp': tempoForm(null, el.dataset.t, N.det?.i); break;
    case 'etp': tempoForm(S.tempos.find(x => x.id === id)); break;
    case 'ttp': { const tp = S.tempos.find(x => x.id === id), d = dataDoDia(Number(el.dataset.i)), seg = segundaDa(HOJE);
      tp.feitos = (tp.feitos || []).filter(x => x >= seg); tp.feitos = tp.feitos.includes(d) ? tp.feitos.filter(x => x !== d) : [...tp.feitos, d]; if (tp.feitos.includes(d)) marcaTreino(); render(); break; }
    case 'mes': N.mes = mkAdd(N.mes, Number(el.dataset.d)); render(); break;
    // Finanças › Meses
    case 'mzir': N.tab = 'financas'; N.sub.financas = 'meses'; N.det = null; N.mes = el.dataset.mk; render(); if (!el.closest('.anog')) window.scrollTo(0, 0); break;
    case 'mzpag': { const p = pagsDo(N.mes).find(x => x.id === id); if (p) pagMesForm(p, N.mes); break; }
    case 'mzfx': { const f = S.fixas.find(x => x.id === id); if (f) fixaMesForm(f, N.mes); break; }
    case 'mzrenda': { const mk = N.mes; form(`Renda extra · ${mkNome(mk)}`, [{ k: 'desc', label: 'Descrição', value: '', req: true }, { k: 'valor', label: 'Valor', type: 'money', half: true, req: true }, { k: 'dia', label: 'Dia', type: 'number', value: 20, min: 1, max: 31, half: true }],
      { extra: '<div class="mu">Ex.: 13º, férias, um trabalho extra. Entra só neste mês.</div>', save: o => { const n = { id: uid(), desc: o.desc, valor: o.valor, dia: diaC(o.dia), off: 0, desde: mk, ate: mk }; if (S.pagsMes[mk]) S.pagsMes[mk].push(n); else S.pags.push(n); } }); break; }
    case 'mznf': { const p = pagsDo(N.mes)[0]; fixaForm(null, p?.id, { venc: p ? dataPag(p, N.mes) : diaNoMes(N.mes, 10), rep: 'nao' }); break; }
    case 'mzng': { const p = pagsDo(N.mes)[0]; gastoForm(null, p?.id, { data: p ? dataPag(p, N.mes) : diaNoMes(N.mes, 1) }); break; }
    case 'mzna': { const p = pagsDo(N.mes)[0]; aporteForm(null, p?.id, { data: p ? dataPag(p, N.mes) : diaNoMes(N.mes, 1) }); break; }
    case 'mzsug': { const s = sugestoes(N.mes, mesesAtuais()).find(x => x.cat === el.dataset.cat); if (s) { novoGastoMes(N.mes, s.cat, s.valor); render(); note(`${s.cat} adicionado`); } break; }
    case 'mzsugall': sugestoes(N.mes, mesesAtuais()).forEach(s => novoGastoMes(N.mes, s.cat, s.valor)); render(); note('Gastos adicionados'); break;
    case 'mzcopia': copiaMes(N.mes); break;
    case 'ano': N.ano += Number(el.dataset.d); N.det = null; render(); break;
    case 'pag': N.det = { id }; render(); window.scrollTo(0, 0); break;
    case 'sal': salForm(); break;
    case 'pf': if (id.startsWith('fat:')) { marcaFatura(id); render(); break; } { const f = S.fixas.find(x => x.id === id), mk = el.dataset.mk || N.mes; marcaPaga(f, mk, !f.pagas?.[mk]); render(); break; }
    case 'ef': if (id.startsWith('fat:')) { N.tab = 'financas'; N.sub.financas = 'cartao'; N.det = { cartao: id.split(':')[1] }; render(); window.scrollTo(0, 0); break; } fixaForm(S.fixas.find(x => x.id === id)); break;
    case 'cc': N.det = { cartao: id }; render(); window.scrollTo(0, 0); break;
    case 'ncc': cartaoForm(null); break;
    case 'ecc': cartaoForm(S.cartoes.find(x => x.id === id)); break;
    case 'ncp': gastoForm(null, 'cc:' + id); break;
    case 'nf': fixaForm(null, N.det?.id); break;
    case 'tg': { const g = S.gastos.find(x => x.id === id); g.feito = !g.feito; usaInv(g, g.feito ? 1 : -1); render(); break; }
    case 'eg': gastoForm(S.gastos.find(x => x.id === id)); break;
    case 'ng': gastoForm(null, N.det?.id); break;
    case 'na': aporteForm(null, N.det?.id); break;
    case 'ni': invForm(); break;
    case 'tot': totForm(); break;
    case 'nmf': metaFinForm(null); break;
    case 'emf': metaFinForm(S.metasFin.find(x => x.id === id)); break;
    case 'ei': invForm(S.invs.find(x => x.id === id)); break;
    case 'tap': { const ap = S.aportes.find(x => x.id === id); aplicaAporte(ap, -1); ap.feito = !aporteFeito(ap); aplicaAporte(ap, 1); render(); break; }
    case 'ea': aporteForm(S.aportes.find(x => x.id === id)); break;
    case 'mesd': N.det = { type: 'mes', m: Number(el.dataset.m) }; render(); window.scrollTo(0, 0); break;
    case 'meta': N.det = { type: 'meta', id }; render(); window.scrollTo(0, 0); break;
    case 'des': N.tab = 'metas'; N.sub.metas = 'desafios'; N.det = { type: 'desafio', id }; render(); window.scrollTo(0, 0); break;
    case 'vdes': N.tab = 'metas'; N.sub.metas = 'desafios'; N.det = null; render(); window.scrollTo(0, 0); break;
    case 'edes': desafioForm(S.desafios.find(x => x.id === id)); break;
    case 'desdia': { const d = S.desafios.find(x => x.id === id), k = el.dataset.day; if (d && k <= HOJE) { d.dias = d.dias.includes(k) ? d.dias.filter(x => x !== k) : [...d.dias, k]; render(); } break; }
    case 'tsub': { const m = S.metas.find(x => x.id === N.det.id), s = m.subs.find(x => x.id === id); s.done = !s.done; render(); break; }
    case 'esub': { const m = S.metas.find(x => x.id === N.det.id); subForm(m, m.subs.find(x => x.id === id)); break; }
    case 'nsub': subForm(S.metas.find(x => x.id === N.det.id)); break;
    case 'tsubr': { const x = subDe(id)[1]; if (x) { x.done = !x.done; render(); } break; }
    case 'esubr': { const [m, x] = subDe(id); if (x) subForm(m, x); break; }
    case 'mnhab': metaHabForm(S.metas.find(x => x.id === N.det.id)); break;
    case 'mdhab': { const m = S.metas.find(x => x.id === N.det.id); if (confirm('Tirar este hábito da meta? Ele continua em Rotina → Hábitos.')) { if (m.hab === id) { m.hab = ''; m.alvo = 0; } m.habs = (m.habs || []).filter(x => x.id !== id); render(); } break; }
    case 'tmes': { const m = S.metas.find(x => x.id === id), k = Number(el.dataset.m); if (m) { m.mesOk = { ...m.mesOk }; if (m.mesOk[k]) delete m.mesOk[k]; else m.mesOk[k] = true; render(); } break; }
    case 'metar': N.tab = 'metas'; N.ano = anoAtual(); N.sub.metas = 'meses'; N.det = { type: 'meta', id, volta: true }; render(); window.scrollTo(0, 0); break;
    case 'metaok': { const m = S.metas.find(x => x.id === id); if (m) { m.done = !m.done; render(); } break; }
    case 'mdone': { const m = S.metas.find(x => x.id === N.det.id); m.done = !m.done; render(); break; }
    case 'catf': N.catF = el.dataset.c; render(); break;
    case 'ncat': catForm(null); break;
    case 'ecat': catForm(S.metaCats.find(c => c.nome === el.dataset.c)); break;
    case 'emeta': metaForm(S.metas.find(x => x.id === N.det.id)); break;
    case 'dmeta': { const m = S.metas.find(x => x.id === N.det.id); if (confirm('Excluir esta meta e as tarefas dela? Os hábitos ligados continuam em Rotina.')) { S.metas = S.metas.filter(x => x !== m); if (m.mes === 'ano') { N.det = null; N.sub.metas = 'ano'; } else N.det = { type: 'mes', m: m.mes }; render(); } break; }
    case 'cor': S.cores[el.dataset.k] = el.dataset.c; render(); break;
    case 'tema': S.tema = el.dataset.v; render(); break;
    case 'corp': S.cores = { ...CORES_PADRAO }; render(); break;
    case 'exp': exportar(); break;
    case 'imp': $('#importFile').click(); break;
    case 'zerar':
      if (confirm('Apagar TODOS os dados deste aparelho? Isso não pode ser desfeito.') && confirm('Tem certeza? Faça um backup antes se quiser guardar seus dados.')) {
        localStorage.removeItem(CHAVE); S = vazio(); go('resumo'); note('Dados apagados');
      }
      break;
  }
});

$('#fab').onclick = () => {
  const t = N.tab;
  if (t === 'tarefas') { if (N.sub.tarefas === 'habitos' || !abaOn('tarefas')) habitoForm(null); else taskForm(null); }
  else if (t === 'listas') listaForm(null);
  else if (t === 'treino') { if (N.det) exForm(null); else if (N.sub.treino === 'evol') corpoForm(null); else tempoForm(null, N.sub.treino); }
  else if (t === 'financas' && N.det?.cartao) gastoForm(null, 'cc:' + N.det.cartao);
  else if (t === 'financas' && N.sub.financas === 'cartao') { if (S.cartoes.length) gastoForm(null, 'cc:' + S.cartoes[0].id); else cartaoForm(null); }
  else if (t === 'financas') ({ despesas: () => fixaForm(null), gastos: () => gastoForm(null), investir: () => aporteForm(null) })[N.sub.financas]?.();
  else if (t === 'metas') { if (N.sub.metas === 'desafios' && !N.det) desafioForm(null); else metaForm(null); }
};

/* ---------- Formulários específicos ---------- */
function taskForm(t) {
  const sub = N.sub.tarefas;
  const def = { title: '', desc: '', date: sub === 'hoje' ? HOJE : addDays(HOJE, sub === 'semanal' ? 1 : 8), lista: sub === 'mes' ? 'mes' : 'semana', repeat: 'nao' };
  const x = t || def;
  if (t?.fixa) { form(t.title, [], { extra: `<div class="mu">${esc(t.desc)} · ${fmtDate(t.date)}</div><div class="mu">Esta tarefa vem de uma despesa fixa. Para mudar o valor ou o dia, edite em Finanças › Despesas.</div>`, save: () => {}, del: () => { S.tasks = S.tasks.filter(y => y !== t); }, delMsg: 'Apagar esta tarefa? A despesa fixa continua em Finanças.' }); return; }
  form(t ? 'Alterar tarefa' : 'Nova tarefa', [
    { k: 'title', label: 'Título', value: x.title, req: true },
    { k: 'desc', label: 'Descrição', type: 'textarea', value: x.desc },
    { k: 'date', label: 'Data', type: 'date', value: x.date, req: true },
    { k: 'lista', label: 'Lista', type: 'select', value: x.lista, options: [['semana', 'Semanal'], ['mes', 'Mês']], half: true },
    { k: 'repeat', label: 'Repetir', type: 'select', value: x.repeat || 'nao', options: [['nao', 'Não repete'], ['diario', 'Todo dia'], ['semanal', 'Toda semana'], ['mensal', 'Todo mês'], ['anual', 'Todo ano']], half: true }
  ], { save: o => { if (!o.date) return false; if (t) Object.assign(t, o); else S.tasks.push({ id: uid(), done: false, ...o }); }, del: t ? () => { S.tasks = S.tasks.filter(y => y !== t); } : null, delMsg: 'Excluir esta tarefa?' });
}
function exForm(ex) {
  const d = S.treino[N.det.i];
  const x = ex || { n: '', series: 3, reps: 12, peso: 0, meta: 0 };
  const hist = ex && ex.hist?.length ? `<div class="hist"><b>Histórico de peso</b><br>${ex.hist.map(([dt, p]) => `${toD(dt).toLocaleDateString('pt-BR')} · ${kg(p)} kg`).join('<br>')}</div>` : '';
  form(ex ? 'Editar exercício' : `Novo exercício · ${DIAS[N.det.i]}`, [
    { k: 'n', label: 'Nome do exercício', value: x.n, req: true },
    { k: 'series', label: 'Séries', type: 'number', value: x.series, half: true, min: 1 },
    { k: 'reps', label: 'Repetições', type: 'number', value: x.reps, half: true, min: 1 },
    { k: 'peso', label: 'Peso atual (kg)', type: 'dec', value: x.peso, half: true },
    { k: 'meta', label: 'Meta de peso (kg)', type: 'dec', value: x.meta, half: true }
  ], { extra: hist, save: o => {
      if (ex) { ex.hist = ex.hist || []; if (o.peso !== ex.peso) { if (ex.hist[0]?.[0] === HOJE) ex.hist[0][1] = o.peso; else ex.hist.unshift([HOJE, o.peso]); } Object.assign(ex, o); }
      else d.ex.push({ id: uid(), feito: null, hist: [[HOJE, o.peso]], ...o });
    }, del: ex ? () => { d.ex = d.ex.filter(y => y !== ex); } : null, delMsg: 'Excluir este exercício?' });
}
function tempoForm(t, tipo, dia) {
  tipo = t ? t.tipo : (tipo === 'cardio' ? 'cardio' : 'abd');
  const x = t || { n: '', series: tipo === 'abd' ? 3 : 1, atual: 0, meta: 0, med: 'tempo', dias: dia != null ? [dia] : [] };
  const reps = porReps(x);
  const hist = t && t.hist?.length ? `<div class="hist"><b>Histórico</b><br>${t.hist.map(([dt, s]) => `${toD(dt).toLocaleDateString('pt-BR')} · ${medTxt(t, s)}`).join('<br>')}</div>` : '';
  form(t ? `Editar ${tipo === 'abd' ? 'abdominal' : 'cardio'}` : `Novo ${tipo === 'abd' ? 'abdominal' : 'cardio'}`, [
    { k: 'n', label: tipo === 'abd' ? 'Nome do exercício' : 'Nome (ex.: esteira, bike)', value: x.n, req: true },
    ...(tipo === 'abd' ? [{ k: 'med', label: 'Medir por', type: 'select', value: reps ? 'reps' : 'tempo', options: [['tempo', 'Tempo'], ['reps', 'Repetições']], half: true },
      { k: 'series', label: 'Séries', type: 'number', value: x.series, min: 1, half: true }] : []),
    { k: 'atual', label: 'Tempo atual (min:seg)', type: 'tempo', value: reps ? 0 : x.atual, half: true },
    { k: 'meta', label: 'Meta de tempo (min:seg)', type: 'tempo', value: reps ? 0 : x.meta, half: true },
    ...(tipo === 'abd' ? [{ k: 'ratual', label: 'Repetições atuais', type: 'number', value: reps ? x.atual || '' : '', min: 0, half: true },
      { k: 'rmeta', label: 'Meta de repetições', type: 'number', value: reps ? x.meta || '' : '', min: 0, half: true }] : []),
    { k: 'dias', label: 'Em quais treinos entra', type: 'dias', value: x.dias }
  ], { extra: `<div class="mu"><span class="so-tempo">Tempo: digite só os números: 45 = 0:45, 130 = 1:30, 3000 = 30:00. </span>O nome aparece no treino dos dias marcados.</div>${hist}`,
    save: o => {
      if (tipo === 'abd' && o.med === 'reps') { o.atual = o.ratual; o.meta = o.rmeta; }
      delete o.ratual; delete o.rmeta;
      if (t && (t.med || 'tempo') !== (o.med || 'tempo')) t.hist = []; // mudou a medida: o histórico antigo não se compara
      if (t) { t.hist = t.hist || []; if (o.atual !== t.atual) { if (t.hist[0]?.[0] === HOJE) t.hist[0][1] = o.atual; else t.hist.unshift([HOJE, o.atual]); } Object.assign(t, o); }
      else S.tempos.push({ id: uid(), tipo, feitos: [], hist: o.atual ? [[HOJE, o.atual]] : [], series: 1, ...o });
    }, del: t ? () => { S.tempos = S.tempos.filter(y => y !== t); } : null, delMsg: 'Excluir este exercício e o histórico dele?' });
  // mostra só os campos da medida escolhida
  const f = $('#frm'), sel = f.elements.med;
  const mostra = () => { const r = sel?.value === 'reps';
    f.elements.atual.closest('.two').hidden = r; f.querySelector('.so-tempo').hidden = r;
    if (f.elements.ratual) f.elements.ratual.closest('.two').hidden = !r; };
  if (sel) sel.onchange = mostra; mostra();
}
function metaFinForm(m) {
  const x = m || { nome: '', alvo: '', prazo: addMonths(HOJE, 12), usaInv: S.invs.length ? 'sim' : 'nao', atual: '', aporte: '', taxa: 10 };
  form(m ? 'Editar meta' : 'Nova meta de dinheiro', [
    { k: 'nome', label: 'Nome da meta', value: x.nome, req: true },
    { k: 'alvo', label: 'Quanto quero juntar', type: 'money', value: x.alvo, req: true },
    { k: 'prazo', label: 'Até quando', type: 'date', value: x.prazo },
    { k: 'usaInv', label: 'Quanto já tenho', type: 'select', value: x.usaInv, options: [['sim', `Usar o total investido (${money(soma(S.invs, i => i.saldo))})`], ['nao', 'Informar um valor']] },
    { k: 'atual', label: 'Valor que já tenho', type: 'money', value: x.atual },
    { k: 'aporte', label: 'Vou investir por mês', type: 'money', value: x.aporte, half: true },
    { k: 'taxa', label: 'Rendimento (% ao ano)', type: 'dec', value: x.taxa, half: true }
  ], { extra: '<div class="mu">Rendimento: a poupança rende perto de 6% ao ano e o CDI perto de 10% a 14% ao ano. Use 0 para ver sem rendimento.</div>',
    save: o => { if (m) Object.assign(m, o); else S.metasFin.push({ id: uid(), ...o }); },
    del: m ? () => { S.metasFin = S.metasFin.filter(y => y !== m); } : null, delMsg: 'Excluir esta meta?' });
  const f = $('#frm'), mostra = () => { f.elements.atual.closest('label').hidden = f.elements.usaInv.value === 'sim'; };
  f.elements.usaInv.onchange = mostra; mostra();
}
function salForm() {
  const f = $('#frm'), mk = mesKey(HOJE);
  const ajuste = S.pagsMes[mk]; // ajuste antigo "só este mês" (versões anteriores do app)
  const orig = pagsDo(mk);
  let draft = (orig.length ? orig.map(p => ({ ...p, novo: false })) : [{ id: uid(), dia: 5, valor: '', desc: 'Salário', novo: true }])
    .map(p => ({ ...p, data: dataPag(p, mk), rep: pagUnico(p) ? 'mes' : 'todo' }));
  const linhas = () => draft.map(p => `<div class="salrow" data-id="${p.id}">
    <label>Descrição<input type="text" class="ds" value="${esc(p.desc || '')}" placeholder="Ex.: Salário, Adiantamento, 13º"></label>
    <label>Data<input type="date" value="${p.data}" class="dt" required></label>
    <div class="two"><label>Valor<input type="text" inputmode="numeric" class="val money" placeholder="R$ 0,00" value="${p.valor ? esc(money(p.valor)) : ''}" required></label>
    ${ajuste ? '' : `<label>Repetir<select class="rp"><option value="todo" ${p.rep === 'todo' ? 'selected' : ''}>Todo mês</option><option value="mes" ${p.rep === 'mes' ? 'selected' : ''}>Só uma vez</option></select></label>`}</div>
    <button type="button" class="link del" style="margin:0;align-self:flex-end;padding:0" data-r="${p.id}">Remover</button></div>`).join('');
  const paint = () => {
    f.innerHTML = `<h2>Salário</h2><div class="mu">Cadastre cada parte do seu salário, com descrição, dia e valor. Tudo soma no mesmo total. <b>Todo mês</b>: repete sempre no mesmo dia. <b>Só uma vez</b>: só na data escolhida, como o 13º.</div>
      <div id="rows" style="display:flex;flex-direction:column;gap:8px">${linhas()}</div>
      <button type="button" class="link" data-add="1" style="align-self:flex-start">+ Adicionar data</button>
      ${ajuste ? `<div class="mu">Este mês tem um ajuste feito antes. <button type="button" class="link" data-reset="1" style="padding:0">Voltar ao padrão</button></div>` : ''}
      <div class="acts"><span class="g"></span><button type="button" class="btn" data-x="1">Cancelar</button><button class="btn p">Salvar</button></div>`;
  };
  const sync = () => {
    [...f.querySelectorAll('#rows .salrow')].forEach(r => {
      const p = draft.find(x => x.id === r.dataset.id);
      p.desc = r.querySelector('.ds').value.trim();
      p.data = r.querySelector('.dt').value || p.data; p.dia = Number(p.data.slice(8)) || 1; p.off = mesDif(mk, mesKey(p.data));
      p.valor = parseMoney(r.querySelector('.val').value);
      const rp = r.querySelector('.rp'); if (rp) p.rep = rp.value;
    });
  };
  paint();
  f.onclick = e => {
    const d = e.target.dataset;
    if (d.x) $('#dlg').close();
    if (d.add) { sync(); draft.push({ id: uid(), dia: 20, valor: '', desc: '', novo: true, rep: 'todo', data: diaNoMes(mk, 20) }); paint(); }
    if (d.r) { sync(); if (draft.length === 1) { alert('Precisa ter pelo menos uma data.'); return; } draft = draft.filter(p => p.id !== d.r); paint(); }
    if (d.reset) { delete S.pagsMes[mk]; $('#dlg').close(); render(); note('Voltou ao salário padrão'); }
  };
  f.onsubmit = e => {
    e.preventDefault(); sync();
    const base = p => ({ id: p.id, desc: p.desc, dia: p.dia, valor: p.valor, off: p.off || 0 });
    if (ajuste) { S.pagsMes[mk] = draft.map(base); $('#dlg').close(); render(); note('Salário salvo'); return; }
    const remove = o => { S.pags = S.pags.filter(x => x !== o); };
    const encerra = (o, m) => { if (o.desde && o.desde >= m) remove(o); else o.ate = mkAdd(m, -1); }; // termina antes do mês m
    orig.forEach(o => { if (!draft.some(d => !d.novo && d.id === o.id)) { if (pagUnico(o)) remove(o); else encerra(o, mk); } });
    draft.forEach(d => {
      const vm = mk, b = base(d); // vale para o salário deste mês, mesmo se a data for em outro mês
      if (d.novo) { S.pags.push({ ...b, desde: vm, ate: d.rep === 'mes' ? vm : null }); return; }
      const o = orig.find(x => x.id === d.id), unico = pagUnico(o);
      const mudou = (o.desc || '') !== d.desc || o.dia !== d.dia || o.valor !== d.valor || (o.off || 0) !== (d.off || 0) || (unico ? 'mes' : 'todo') !== d.rep || (unico && vm !== o.desde);
      if (!mudou) return;
      if (unico) { Object.assign(o, b, { desde: vm, ate: d.rep === 'mes' ? vm : null }); return; }
      if (d.rep === 'mes') { encerra(o, vm); S.pags.push({ ...b, desde: vm, ate: vm }); return; }
      if (!o.desde || o.desde < vm) { const fim = o.ate || null; o.ate = mkAdd(vm, -1); S.pags.push({ ...b, desde: vm, ate: fim }); }
      else Object.assign(o, b, { desde: vm });
    });
    $('#dlg').close(); render(); note('Salário salvo');
  };
  $('#dlg').showModal();
}
function fixaForm(f, pag, pre = {}) {
  const h = mesKey(HOJE), fid = f ? (deInv(f) ? null : pagDe(f, h)?.id) : null;
  const mk = f ? (fid ? proxOc(fid) || h : h) : h; // mês do próximo salário que paga esta despesa
  const umaVez = !!(f && f.ate && f.ate === f.desde);
  const pag0 = pag || ocorrencias()[0]?.p.id;
  const x = f ? { ...f, venc: vencFixa(f, umaVez ? f.desde : (f.desde && f.desde > mk ? f.desde : mk)), rep: umaVez ? 'nao' : 'mes' }
    : { desc: '', valor: '', venc: pre.venc || dataSugerida(pag0), rep: pre.rep || 'mes', cat: 'Contas', pag: pag0 };
  form(f ? 'Editar despesa fixa' : 'Nova despesa fixa', [
    { k: 'desc', label: 'Descrição', value: x.desc, req: true },
    { k: 'venc', label: 'Vencimento', type: 'date', value: x.venc, req: true },
    { k: 'valor', label: 'Valor', type: 'money', value: x.valor, half: true, req: true },
    { k: 'rep', label: 'Repetir', type: 'select', value: x.rep, options: [['mes', 'Todo mês'], ['nao', 'Só uma vez']], half: true },
    { k: 'cat', label: 'Categoria', type: 'select', value: x.cat, options: CATS, half: true },
    { k: 'pag', label: 'Tirar de onde', type: 'select', value: fonteVal(x, mk), options: FONTE_OPTS(), half: true }
  ], { extra: '<div class="mu">"Todo mês": repete sempre no mesmo dia e entra em cada próximo salário escolhido. Cria a tarefa "Pagar" no dia do vencimento. Se sair de um investimento, o valor é tirado do saldo dele quando você marcar como paga.</div>',
    save: o => {
      if (!o.venc) return false;
      const vm = refPara(o.pag, o.venc); // mês do salário que vai pagar
      const dados = { desc: o.desc, valor: o.valor, cat: o.cat, pag: o.pag, dia: Number(o.venc.slice(8)), voff: mkDif(mesKey(o.venc), vm) };
      if (f) {
        const unica = o.rep === 'nao';
        const mudou = ['desc', 'valor', 'cat', 'pag', 'dia'].some(k => f[k] !== dados[k]) || unica !== umaVez || o.venc !== x.venc;
        if (!mudou) return;
        // A nova versão vale a partir do mês da data escolhida. Os meses anteriores ficam como estavam (histórico).
        const antigo = { ...f, pagas: { ...(f.pagas || {}) }, tarefas: { ...(f.tarefas || {}) } };
        const corte = vm < mk ? vm : mk; // meses antes do mês aberto (ou da nova data) ficam com os dados antigos
        const divide = !umaVez && (!f.desde || f.desde < corte);
        const doVelho = m => divide && m < corte;
        Object.keys(antigo.pagas).filter(m => !doVelho(m)).forEach(() => usaInv(antigo, -1)); // devolve com o valor/origem antigos
        if (divide) {
          const velho = { ...antigo, id: uid(), ate: mkAdd(corte, -1), pagas: {}, tarefas: {} };
          Object.keys(antigo.pagas).filter(doVelho).forEach(m => { velho.pagas[m] = true; });
          Object.keys(antigo.tarefas).filter(m => m < corte).forEach(m => { velho.tarefas[m] = 1; });
          S.fixas.push(velho);
          S.tasks.forEach(t => { if (t.fixa === f.id && t.mes < corte) t.fixa = velho.id; });
        }
        Object.assign(f, dados, { desde: vm, ate: unica ? vm : null, pagas: {} });
        Object.keys(antigo.pagas).filter(m => !doVelho(m) && ativa(f, m)).forEach(m => { f.pagas[m] = true; usaInv(f, 1); }); // tira de novo com os novos
        S.tasks = S.tasks.filter(t => !(t.fixa === f.id && !ativa(f, t.mes)));
      } else S.fixas.push({ id: uid(), desde: vm, ate: o.rep === 'nao' ? vm : null, pagas: {}, tarefas: {}, ...dados });
    },
    del: f ? () => {
      const antes = mkAdd(mk, -1);
      if (f.desde && f.desde <= antes) { // mantém o histórico dos meses anteriores
        Object.keys(f.pagas || {}).filter(m => m > antes).forEach(m => { usaInv(f, -1); delete f.pagas[m]; });
        f.ate = antes;
      } else { Object.keys(f.pagas || {}).forEach(() => usaInv(f, -1)); S.fixas = S.fixas.filter(y => y !== f); }
      S.tasks = S.tasks.filter(t => !(t.fixa === f.id && t.mes >= mk && !t.done));
    } : null, delMsg: 'Excluir esta despesa fixa? O que já passou fica como está.' });
}
function gastoForm(g, pag, pre = {}) {
  const mk = g ? g.mes : mesKey(HOJE), pag0 = pag || ocorrencias()[0]?.p.id;
  const x = g ? { ...g, data: g.data || dataSugerida(fonteVal(g, mk)) } : { desc: pre.desc || '', valor: pre.valor || '', cat: 'Alimentação', pag: pag0, data: pre.data || (pre.feito ? HOJE : dataSugerida(pag0)) };
  const noCartao = deCc(x);
  form(g ? (noCartao ? 'Editar compra' : 'Editar gasto') : (noCartao ? 'Nova compra no cartão' : 'Novo gasto'), [
    { k: 'desc', label: 'O que quero gastar', value: x.desc, req: true },
    { k: 'data', label: 'Data', type: 'date', value: x.data, req: true },
    { k: 'valor', label: 'Valor', type: 'money', value: x.valor, half: true, req: true },
    { k: 'cat', label: 'Categoria', type: 'select', value: x.cat, options: CATS, half: true },
    { k: 'pag', label: 'Tirar de onde', type: 'select', value: fonteVal(x, mk), options: FONTE_OPTS(true) },
    { k: 'parc', label: 'Parcelas', type: 'select', value: nParc(x), options: Array.from({ length: 24 }, (_, i) => [i + 1, i ? `${i + 1}x` : 'À vista']) }
  ], { extra: '<div class="mu">Entra como planejado. Marque quando gastar. Se sair de um investimento, o valor é tirado do saldo dele quando você marcar. <b>No cartão:</b> informe o valor total e a data da compra; o app divide nas parcelas e coloca cada uma na fatura certa.</div>',
    save: o => {
      if (!o.data) return false;
      // mês do salário que paga: só muda se você mudar a data ou de onde sai
      o.parc = deCc(o) ? Number(o.parc) || 1 : 1;
      const dados = { ...o, mes: g && g.data === o.data && fonteVal(g, g.mes) === o.pag ? g.mes : refPara(o.pag, o.data) };
      // plan = quanto foi planejado (para comparar com o que foi gasto de verdade). Gasto já feito sem planejar: 0.
      if (g) { const plan0 = g.plan ?? g.valor; if (g.feito) usaInv(g, -1); Object.assign(g, dados); if (g.feito) usaInv(g, 1); g.plan = g.feito ? plan0 : g.valor; }
      else { const n = { id: uid(), feito: !!pre.feito, ...dados }; n.plan = n.feito ? 0 : n.valor; S.gastos.push(n); if (n.feito) usaInv(n, 1); pre.depois?.(); }
      if (deCc(o) && !(N.det?.cartao && o.pag === 'cc:' + N.det.cartao)) note(`Compra salva no cartão ${ccDe(o)?.nome || ''}`);
    },
    del: g ? () => { if (g.feito) usaInv(g, -1); S.gastos = S.gastos.filter(y => y !== g); } : null, delMsg: 'Excluir este gasto? Se saiu de um investimento, o valor volta para o saldo dele.' });
  // Parcelas só aparecem quando a compra é no cartão
  const fm = $('#frm'), lb = fm.elements.parc.closest('label'), mostra = () => { lb.hidden = !fm.elements.pag.value.startsWith('cc:'); };
  fm.elements.pag.onchange = mostra; mostra();
}
function invForm(i) {
  const x = i || { nome: '', tipo: 'Poupança', saldo: '' };
  form(i ? 'Editar investimento' : 'Novo investimento', [
    { k: 'nome', label: 'Nome', value: x.nome, req: true },
    { k: 'tipo', label: 'Tipo', type: 'select', value: x.tipo, options: ['Poupança', 'Tesouro Direto', 'CDB', 'Banco', 'Ações', 'Fundos', 'Cripto', 'Outros'].map(v => [v, v]), half: true },
    { k: 'saldo', label: 'Saldo atual', type: 'money', value: x.saldo, half: true }
  ], { save: o => { if (i) Object.assign(i, o); else S.invs.push({ id: uid(), ...o }); },
    del: i ? () => {
      S.invs = S.invs.filter(y => y !== i); S.aportes = S.aportes.filter(a => a.inv !== i.id);
      const sal = S.pags[0]?.id || ''; // despesas e gastos que saíam dele passam a sair do salário
      [...S.fixas, ...S.gastos].forEach(x => { if (x.pag === 'inv:' + i.id) x.pag = sal; });
    } : null, delMsg: 'Excluir este investimento e os aportes dele? Despesas e gastos que saíam dele passam a sair do salário.' });
}
// Card "Total investido": nome à sua escolha e valor. Com um investimento só, o valor é o saldo dele.
function totForm() {
  const um = S.invs.length <= 1, inv = S.invs[0];
  form('Total investido', [
    { k: 'titulo', label: 'Descrição', value: S.invTitulo || 'Total investido' },
    ...(um ? [{ k: 'valor', label: 'Valor investido hoje', type: 'money', value: inv?.saldo || '' }] : [])
  ], { extra: um ? '<div class="mu">Ex.: "Reserva de emergência". Os aportes marcados como feitos somam neste valor, e as despesas e gastos pagos com ele diminuem.</div>'
      : '<div class="mu">O total é a soma dos seus investimentos. Para mudar o valor, toque em cada investimento na lista.</div>',
    save: o => {
      S.invTitulo = o.titulo || 'Total investido';
      if (um) { if (inv) inv.saldo = o.valor; else S.invs.push({ id: uid(), nome: S.invTitulo, tipo: 'Poupança', saldo: o.valor }); }
    } });
}
function aporteForm(a, pag, pre = {}) {
  if (!S.invs.length) { alert('Cadastre primeiro onde o dinheiro vai ficar (ex.: Poupança, Tesouro). Depois registre o aporte.'); invForm(); return; }
  const mk = a ? a.mes : mesKey(HOJE), pag0 = pag || ocorrencias()[0]?.p.id, dataDef = pre.data || dataSugerida(pag0);
  const x = a ? { ...a, data: a.data || diaNoMes(a.mes, 1), st: aporteFeito(a) ? 'feito' : 'plan' }
    : { inv: S.invs[0].id, valor: '', data: dataDef, st: dataDef <= HOJE ? 'feito' : 'plan', pag: pag0 };
  form(a ? 'Editar aporte' : 'Novo aporte', [
    { k: 'inv', label: 'Investimento', type: 'select', value: x.inv, options: S.invs.map(i => [i.id, i.nome]) },
    { k: 'data', label: 'Data do investimento', type: 'date', value: x.data, req: true },
    { k: 'valor', label: 'Valor', type: 'money', value: x.valor, half: true, req: true },
    { k: 'st', label: 'Situação', type: 'select', value: x.st, options: [['feito', 'Já investi'], ['plan', 'Planejado']], half: true },
    { k: 'pag', label: 'Tirar de qual salário', type: 'select', value: pagDe(x, mk)?.id, options: PAG_OPTS() }
  ], { extra: '<div class="mu">O valor é descontado da sobra do salário escolhido. Quando estiver como "Já investi", ele também entra no saldo do investimento.</div>',
    save: o => {
      if (!o.data) return false;
      const dados = { inv: o.inv, valor: o.valor, data: o.data, mes: a && a.data === o.data && pagDe(a, a.mes)?.id === o.pag ? a.mes : refPara(o.pag, o.data), pag: o.pag, feito: o.st === 'feito' };
      if (a) { const plan0 = a.plan ?? a.valor, eraFeito = aporteFeito(a); aplicaAporte(a, -1); Object.assign(a, dados); aplicaAporte(a, 1); a.plan = eraFeito ? plan0 : a.valor; }
      else { const n = { id: uid(), ...dados, plan: dados.feito ? 0 : dados.valor }; S.aportes.push(n); aplicaAporte(n, 1); }
    },
    del: a ? () => { aplicaAporte(a, -1); S.aportes = S.aportes.filter(y => y !== a); } : null,
    delMsg: 'Excluir este aporte? Se já foi feito, o valor sai do saldo do investimento.' });
}
// Soma (sinal 1) ou tira (sinal -1) o aporte do saldo do investimento, só se ele já foi feito
function aplicaAporte(a, sinal) {
  if (!aporteFeito(a)) return;
  const inv = S.invs.find(i => i.id === a.inv); if (inv) inv.saldo = centavos((Number(inv.saldo) || 0) + sinal * (Number(a.valor) || 0));
}
function metaForm(m) {
  const f = $('#frm');
  // "+ Nova categoria" dentro do formulário: cria, já escolhe e fica guardada para as próximas metas
  const criaCat = () => { const cx = f.querySelector('.catnova'), n = cx.querySelector('#ncNome'), nome = n.value.trim();
    if (cx.hidden || !nome) return true;
    let c = S.metaCats.find(k => mesmaCat(k.nome, nome));
    if (!c) { c = { nome, cor: cx.querySelector('input[name="ncCor"]:checked')?.value || corLivre() }; S.metaCats.push(c); salvar();
      f.querySelector('.catmais').insertAdjacentHTML('beforebegin', catOpcao(c, '', 'cat')); }
    [...f.querySelectorAll('input[name="cat"]')].find(r => r.value === c.nome).checked = true;
    n.value = ''; cx.hidden = true; return true; };
  const mesDef = N.det?.type === 'mes' ? N.det.m : (N.sub.metas === 'ano' ? 'ano' : (N.ano === anoAtual() ? mesAtual() : 0));
  const x = m || { nome: '', desc: '', cat: S.metaCats.some(c => c.nome === N.catF) ? N.catF : 'Pessoal', mes: mesDef, hab: '', alvo: '' };
  form(m ? 'Editar meta' : `Nova meta · ${N.ano}`, [
    { k: 'nome', label: 'Nome da meta', value: x.nome, req: true },
    { k: 'desc', label: 'Descrição', type: 'textarea', value: x.desc },
    { k: 'mes', label: 'Quando vou realizar', type: 'select', value: x.mes, options: [['ano', 'Ano todo'], ...MESES.map((n, i) => [i, n])] },
    { k: 'cat', label: 'Categoria', type: 'cats', value: x.cat, options: S.metaCats },
    ...(S.habits.some(h => h.id === x.hab) ? [{ k: 'hab', label: 'Ligar a um hábito (opcional)', type: 'select', value: x.hab || '', options: [['', 'Não ligar'], ...S.habits.map(h => [h.id, h.name])] },
      { k: 'alvo', label: 'Quantas vezes no período', type: 'number', value: x.alvo || '', min: 1 }] : []),
    { k: 'mensal', label: 'Meta de cada mês (opcional) — ex.: Ler 1 livro', value: x.mensal || '' },
    { k: 'mesIni', label: 'Aparece nos meses a partir de', type: 'select', value: x.mesIni ?? (N.ano === anoAtual() ? mesAtual() : 0), options: MESES.map((n, i) => [i, n]) }
  ], { extra: '<div class="mu" id="dicaMensal">A meta de cada mês aparece em Metas → Meses, em cada mês, para você marcar. Cada mês concluído conta como uma etapa da meta do ano.</div><div class="mu">' + (S.habits.some(h => h.id === x.hab) ? 'Ligada a um hábito: cada dia que você marcar o hábito no período conta 1, e a meta é concluída sozinha ao chegar no número. ' : '') + (m ? '' : 'Depois de salvar, toque na meta para adicionar tarefas e hábitos.') + '</div>',
    save: o => { if (!criaCat()) return false; o.cat = f.querySelector('input[name="cat"]:checked')?.value || 'Pessoal';
      o.mes = o.mes === 'ano' ? 'ano' : Number(o.mes); o.mesIni = Number(o.mesIni) || 0; if (o.mes !== 'ano') o.mensal = '';
      if (o.hab && !(o.alvo > 0)) { alert('Informe quantas vezes, para a meta ligada ao hábito.'); return false; }
      if (!o.hab) { delete o.hab; delete o.alvo; if (m) { m.hab = ''; m.alvo = 0; } } if (m) Object.assign(m, o); else S.metas.push({ id: uid(), ano: N.ano, done: false, subs: [], mesOk: {}, ...o }); } });
  // Os campos da meta de cada mês só aparecem quando a meta é do "Ano todo"
  const mostra = () => { const ano = f.elements.mes.value === 'ano'; ['mensal', 'mesIni'].forEach(k => { f.elements[k].closest('label').style.display = ano ? '' : 'none'; }); $('#dicaMensal').style.display = ano ? '' : 'none'; };
  f.elements.mes.addEventListener('change', mostra); mostra();
  const cats = f.querySelector('.cats');
  cats.insertAdjacentHTML('beforeend', '<button type="button" class="catmais">+ Nova categoria</button>');
  cats.insertAdjacentHTML('afterend', `<div class="catnova" hidden><input id="ncNome" maxlength="30" placeholder="Nome da categoria" aria-label="Nome da nova categoria">${coresHtml('ncCor', corLivre())}<button type="button" class="btn p" id="ncOk">Criar categoria</button></div>`);
  const cx = f.querySelector('.catnova'), nc = $('#ncNome');
  f.querySelector('.catmais').addEventListener('click', () => { cx.hidden = !cx.hidden; if (!cx.hidden) nc.focus(); });
  $('#ncOk').addEventListener('click', () => { if (nc.value.trim()) criaCat(); else nc.focus(); });
  nc.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); criaCat(); } });
}

/* ---------- Início ---------- */
document.addEventListener('visibilitychange', () => { if (document.hidden) salvar(); else if (key(new Date()) !== HOJE) render(); });
window.addEventListener('pagehide', salvar);
if (erroAoCarregar) setTimeout(() => alert('Não foi possível ler os dados salvos neste aparelho. Guardei uma cópia deles e o app começou vazio. Se você tem backup, restaure em Ajustes.'), 300);
render();
if (precisaBackup() && S.backup.freq > 0) setTimeout(lembreteBackup, 600);
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
