"use strict";
/* reforma-mcp — playground (página demo).
 * Sem console.* em lugar nenhum: erro de rede ou de tool aparece na
 * página, nunca no console (regra 24 / A39).
 * Frame-buster (A7/A39): o host não permite header aqui em todo caso —
 * o servidor HTTP próprio envia frame-ancestors 'none'; este buster é
 * a segunda camada para a página servida de outro lugar.
 */
try {
  if (window.top !== window.self) {
    window.top.location = window.self.location;
  }
} catch {
  /* Acesso ao top bloqueado por origem: nada a fazer aqui. */
}
const AVISO = "Dados de referência, não consultoria tributária. Confirme com o seu contador.";
function el(tag, classe, texto) {
  const n = document.createElement(tag);
  if (classe !== undefined) n.className = classe;
  if (texto !== undefined) n.textContent = texto;
  return n;
}
async function chamaTool(tool, args) {
  const res = await fetch("/api/call", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ tool, arguments: args }),
  });
  if (!res.ok) {
    const corpo = await res.json().catch(() => { /* Corpo de erro sem JSON: o status HTTP nomeia a falha. */ return {}; });
    throw new Error(corpo.erro ?? `erro_http_${res.status}`);
  }
  const json = await res.json();
  if (json.isError) {
    const detalhe = json.result !== undefined && typeof json.result === "object"
      ? String(json.result.detalhe ?? json.result.erro ?? "erro")
      : "erro";
    throw new Error(detalhe);
  }
  return json.result;
}
function mostraErro(container, mensagem) {
  container.replaceChildren();
  // AUD-04 19/12/2026: filho direto de ul/ol só pode ser li (axe "list",
  // serious). O erro da linha do tempo caía como <p> dentro do <ol>.
  const tag = container.tagName === "UL" || container.tagName === "OL" ? "li" : "p";
  container.appendChild(el(tag, "erro-msg", `Não foi possível responder: ${mensagem}. Tente de novo em instantes. ${AVISO}`));
}
function cartao(titulo, linhas) {
  const c = el("div", "cartao");
  c.appendChild(el("h4", undefined, titulo));
  for (const [rotulo, valor] of linhas) {
    const p = el("p");
    p.appendChild(el("strong", undefined, `${rotulo}: `));
    p.appendChild(document.createTextNode(valor));
    c.appendChild(p);
  }
  return c;
}
function rodapeFonte(container, resultado) {
  const fonte = resultado.fonte ?? resultado.dados_versao ?? "";
  const texto = `Fonte: ${String(fonte)} · Dados v${String(resultado.dados_versao ?? "?")} · atualizados em ${String(resultado.atualizado_em ?? "?")} · próxima revisão em ${String(resultado.proxima_revisao_em ?? "?")}. ${AVISO}`;
  container.textContent = texto;
}
function mostraJson(container, resultado) {
  const pre = el("pre");
  // AUD-09 17/12: região rolável precisa ser focável (axe serious
  // scrollable-region-focusable) para rolagem por teclado.
  pre.tabIndex = 0;
  pre.setAttribute("aria-label", "Resultado em JSON");
  pre.textContent = JSON.stringify(resultado, null, 2);
  container.appendChild(pre);
}
/* ---------- Linha do tempo ---------- */
async function carregaLinha() {
  const lista = document.getElementById("linha-tempo");
  const rodape = document.getElementById("linha-fonte");
  const ano = document.getElementById("linha-ano").value;
  const tema = document.getElementById("linha-tema").value;
  const args = {};
  if (ano !== "") args.ano = Number(ano);
  if (tema !== "") args.tema = tema;
  try {
    const r = await chamaTool("linha_do_tempo_reforma", args);
    lista.replaceChildren();
    for (const e of r.eventos) {
      const li = document.createElement("li");
      li.dataset.status = String(e.status);
      const linha1 = el("p");
      linha1.appendChild(el("span", "data", String(e.data)));
      linha1.appendChild(document.createTextNode(", "));
      linha1.appendChild(el("span", "titulo-evento", String(e.titulo)));
      linha1.appendChild(el("span", "status", String(e.status)));
      li.appendChild(linha1);
      li.appendChild(el("p", undefined, String(e.descricao)));
      li.appendChild(el("p", "fonte", `Fonte: ${String(e.fonte)}`));
      lista.appendChild(li);
    }
    if (r.eventos.length === 0) {
      lista.appendChild(el("li", undefined, "Nenhum evento para esse filtro."));
    }
    rodapeFonte(rodape, r);
    const meta = document.getElementById("meta-dados");
    meta.textContent = `Dados v${String(r.dados_versao)} · atualizados em ${String(r.atualizado_em)} · próxima revisão em ${String(r.proxima_revisao_em)} · ${String(r.aviso)}`;
  } catch (err) {
    mostraErro(lista, err instanceof Error ? err.message : "erro");
    // Sem isto o cabeçalho ficava preso em "Carregando os dados…" para
    // sempre quando a API falhava (auditoria 17/12).
    document.getElementById("meta-dados").textContent =
      "Não foi possível carregar os dados agora. Tente de novo em instantes. " + AVISO;
  }
}
/* ---------- Simulador de alíquota ---------- */
let taxasEditadas = null; // { cbs, ibsEstadual, ibsMunicipal } | null
let contagemId = null;
function pct(valor) {
  if (valor === null || valor === undefined) return "- (estimativa, sem número oficial)";
  return `${String(valor).replace(".", ",")}%`;
}
function renderAliquota(r, editada) {
  const alvo = document.getElementById("resultado-aliquota");
  alvo.replaceChildren();
  const c = el("div", "cartao");
  const titulo = `Alíquota em ${String(r.ano)}, ${String(r.tratamento)} (redução de ${String(r.reducao_pct)}%)`;
  c.appendChild(el("h4", undefined, titulo));
  if (editada) {
    c.appendChild(el("span", "selo-editado", "ALÍQUOTAS EDITADAS, SIMULAÇÃO, NÃO SÃO OS DADOS OFICIAIS"));
  }
  const linhas = [
    ["CBS", pct(r.cbs_pct)],
    ["CBS efetiva (com o tratamento)", pct(r.cbs_efetiva_pct)],
    ["IBS estadual", pct(r.ibs_estadual_pct)],
    ["IBS municipal", pct(r.ibs_municipal_pct)],
    ["IBS efetiva (com o tratamento)", pct(r.ibs_efetiva_pct)],
    ["Total efetivo (CBS + IBS)", pct(r.total_efetivo_pct)],
    ["ICMS/ISS (percentual da alíquota antiga)", `${String(r.icms_iss_pct)}%`],
    ["IBS na transição", `${String(r.ibs_transicao_pct)}%`],
    ["Regime", String(r.regime)],
    ["Status", String(r.status)],
  ];
  for (const [rotulo, valor] of linhas) {
    const p = el("p");
    p.appendChild(el("strong", undefined, `${rotulo}: `));
    p.appendChild(document.createTextNode(valor));
    c.appendChild(p);
  }
  c.appendChild(el("p", undefined, String(r.observacao)));
  alvo.appendChild(c);
  mostraJson(alvo, r);
  rodapeFonte(document.getElementById("aliquota-fonte"), r);
}
function calculaEditada(oficial, tratamento) {
  const fator = 1 - Number(tratamento.reducao_pct) / 100;
  const arredonda = (v) => (v === null ? null : Math.round(v * 100) / 100);
  const cbs = taxasEditadas.cbs;
  const ibsBase = taxasEditadas.ibsEstadual + taxasEditadas.ibsMunicipal;
  const cbsEfetiva = arredonda(cbs * fator);
  const ibsEfetiva = arredonda(ibsBase * fator);
  return {
    ...oficial,
    cbs_pct: cbs,
    ibs_estadual_pct: taxasEditadas.ibsEstadual,
    ibs_municipal_pct: taxasEditadas.ibsMunicipal,
    cbs_efetiva_pct: cbsEfetiva,
    ibs_efetiva_pct: ibsEfetiva,
    total_efetivo_pct: cbsEfetiva === null || ibsEfetiva === null ? null : arredonda(cbsEfetiva + ibsEfetiva),
  };
}
async function consultaAliquota() {
  const ano = Number(document.getElementById("aliquota-ano").value);
  const tratamento = document.getElementById("aliquota-tratamento").value;
  const alvo = document.getElementById("resultado-aliquota");
  try {
    const r = await chamaTool("consulta_aliquota", { ano, tratamento });
    document.getElementById("aliquota-cbs").value = r.cbs_pct === null ? "" : String(r.cbs_pct);
    document.getElementById("aliquota-ibs-est").value = r.ibs_estadual_pct === null ? "" : String(r.ibs_estadual_pct);
    document.getElementById("aliquota-ibs-mun").value = r.ibs_municipal_pct === null ? "" : String(r.ibs_municipal_pct);
    if (taxasEditadas !== null) {
      renderAliquota(calculaEditada(r, { reducao_pct: Number(r.reducao_pct) }), true);
    } else {
      renderAliquota(r, false);
    }
  } catch (err) {
    mostraErro(alvo, err instanceof Error ? err.message : "erro");
  }
}
function iniciaConfirmacao() {
  const cbs = Number(document.getElementById("aliquota-cbs").value);
  const ibsEst = Number(document.getElementById("aliquota-ibs-est").value);
  const ibsMun = Number(document.getElementById("aliquota-ibs-mun").value);
  const alvo = document.getElementById("resultado-aliquota");
  if (
    Number.isNaN(cbs) || Number.isNaN(ibsEst) || Number.isNaN(ibsMun) ||
    cbs < 0 || cbs > 100 || ibsEst < 0 || ibsEst > 100 || ibsMun < 0 || ibsMun > 100
  ) {
    mostraErro(alvo, "Preencha CBS, IBS estadual e IBS municipal com valores entre 0 e 100 antes de aplicar.");
    return;
  }
  taxasEditadas = { cbs, ibsEstadual: ibsEst, ibsMunicipal: ibsMun };
  const painel = document.getElementById("confirmacao-edicao");
  const contador = document.getElementById("contador-confirmacao");
  const confirmar = document.getElementById("botao-confirmar");
  painel.hidden = false;
  confirmar.disabled = true;
  let segundos = 10;
  contador.textContent = `Aguarde ${segundos} segundos para confirmar…`;
  confirmar.textContent = "Confirmar (aguarde o contador)";
  if (contagemId !== null) window.clearInterval(contagemId);
  contagemId = window.setInterval(() => {
    segundos -= 1;
    if (segundos <= 0) {
      window.clearInterval(contagemId);
      contagemId = null;
      contador.textContent = "Pode confirmar, leu o aviso acima?";
      confirmar.disabled = false;
      confirmar.textContent = "Confirmar alíquotas editadas";
      return;
    }
    contador.textContent = `Aguarde ${segundos} segundos para confirmar…`;
  }, 1000);
}
function cancelaConfirmacao() {
  if (contagemId !== null) {
    window.clearInterval(contagemId);
    contagemId = null;
  }
  taxasEditadas = null;
  document.getElementById("confirmacao-edicao").hidden = true;
}
async function confirmaEdicao() {
  document.getElementById("confirmacao-edicao").hidden = true;
  await consultaAliquota();
}
async function restauraOficiais() {
  taxasEditadas = null;
  cancelaConfirmacao();
  await consultaAliquota();
}
/* ---------- cClassTrib ---------- */
async function consultaCclassTrib(evento) {
  evento.preventDefault();
  const codigo = document.getElementById("cclasstrib-codigo").value.trim();
  const alvo = document.getElementById("resultado-cclasstrib");
  try {
    const r = await chamaTool("consulta_cclasstrib", { codigo });
    alvo.replaceChildren();
    const c = cartao(`${String(r.codigo)}, ${String(r.descricao)}`, [
      ["CST", String(r.cst)],
      ["Quando usar", String(r.quando_usar)],
      ["Redução de IBS/CBS", r.reducao_pct === null ? "sem redução prevista" : `${String(r.reducao_pct)}%`],
      ["Aceito na NFC-e", r.aceito_nfce === true ? "sim" : "não"],
      ["Base legal", String(r.base_legal)],
      ["Tabela", `${String(r.tabela)} (publicada em ${String(r.tabela_publicada_em)})`],
    ]);
    alvo.appendChild(c);
    mostraJson(alvo, r);
  } catch (err) {
    mostraErro(alvo, err instanceof Error ? err.message : "erro");
  }
}
/* ---------- Simples Nacional ---------- */
async function explicaSimples(evento) {
  evento.preventDefault();
  const alvo = document.getElementById("resultado-simples");
  try {
    const r = await chamaTool("escolha_simples_explicada", {});
    alvo.replaceChildren();
    alvo.appendChild(el("p", undefined, String(r.resumo)));
    for (const opcao of r.opcoes) {
      const c = cartao(String(opcao.nome), [["Descrição", String(opcao.descricao)]]);
      const v = el("p");
      v.appendChild(el("strong", undefined, "Vantagens: "));
      v.appendChild(document.createTextNode(opcao.vantagens.join("; ")));
      c.appendChild(v);
      const d = el("p");
      d.appendChild(el("strong", undefined, "Desvantagens: "));
      d.appendChild(document.createTextNode(opcao.desvantagens.join("; ")));
      c.appendChild(d);
      alvo.appendChild(c);
    }
    const janelas = el("div", "cartao");
    janelas.appendChild(el("h4", undefined, "Janelas de opção e cancelamento"));
    for (const j of r.janelas) {
      const p = el("p");
      p.appendChild(el("strong", undefined, `${String(j.periodo)} (${String(j.status)}): `));
      p.appendChild(document.createTextNode(String(j.descricao)));
      janelas.appendChild(p);
    }
    alvo.appendChild(janelas);
    const fatores = el("div", "cartao");
    fatores.appendChild(el("h4", undefined, "O que pesa na decisão"));
    for (const f of r.fatores_decisao) {
      fatores.appendChild(el("p", undefined, String(f)));
    }
    alvo.appendChild(fatores);
    mostraJson(alvo, r);
  } catch (err) {
    mostraErro(alvo, err instanceof Error ? err.message : "erro");
  }
}
/* ---------- Split payment ---------- */
async function calendarioSplit(evento) {
  evento.preventDefault();
  const meio = document.getElementById("split-meio").value;
  const alvo = document.getElementById("resultado-split");
  try {
    const args = {};
    if (meio !== "") args.meio = meio;
    const r = await chamaTool("calendario_split_payment", args);
    alvo.replaceChildren();
    alvo.appendChild(el("p", undefined, String(r.resumo)));
    for (const fase of r.fases) {
      const c = cartao(`${String(fase.data)}, ${String(fase.titulo)}`, [
        ["Status", String(fase.status)],
        ["Meios", fase.meios.join(", ")],
      ]);
      c.appendChild(el("p", undefined, String(fase.descricao)));
      c.appendChild(el("p", "fonte", `Fonte: ${String(fase.fonte)}`));
      alvo.appendChild(c);
    }
    const regras = el("div", "cartao");
    regras.appendChild(el("h4", undefined, "Regras"));
    for (const regra of r.regras) {
      regras.appendChild(el("p", undefined, String(regra)));
    }
    alvo.appendChild(regras);
    mostraJson(alvo, r);
  } catch (err) {
    mostraErro(alvo, err instanceof Error ? err.message : "erro");
  }
}
/* ---------- Ligação ---------- */
document.getElementById("form-linha").addEventListener("submit", (e) => {
  e.preventDefault();
  void carregaLinha();
});
document.getElementById("botao-consultar").addEventListener("click", () => {
  taxasEditadas = null;
  void consultaAliquota();
});
document.getElementById("botao-aplicar").addEventListener("click", iniciaConfirmacao);
document.getElementById("botao-confirmar").addEventListener("click", () => { void confirmaEdicao(); });
document.getElementById("botao-cancelar").addEventListener("click", cancelaConfirmacao);
document.getElementById("botao-restaurar").addEventListener("click", () => { void restauraOficiais(); });
document.getElementById("form-cclasstrib").addEventListener("submit", (e) => { void consultaCclassTrib(e); });
document.getElementById("form-simples").addEventListener("submit", (e) => { void explicaSimples(e); });
document.getElementById("form-split").addEventListener("submit", (e) => { void calendarioSplit(e); });
void carregaLinha();
void consultaAliquota();
