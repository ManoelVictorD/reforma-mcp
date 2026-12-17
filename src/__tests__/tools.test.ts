import { describe, expect, it, beforeEach } from "vitest";
import { linhaDoTempo } from "../tools/linha-do-tempo.js";
import { consultaAliquota } from "../tools/aliquota.js";
import { escolhaSimples } from "../tools/simples.js";
import { calendarioSplitPayment } from "../tools/split-payment.js";
import { consultaCclassTrib } from "../tools/cclasstrib.js";
import { resetRateLimits } from "../rate-limit.js";
import { ToolError } from "../tool-handler.js";

beforeEach(() => {
  resetRateLimits();
});

function eventos(result: Record<string, unknown>): unknown[] {
  return result.eventos as unknown[];
}

describe("linha_do_tempo_reforma", () => {
  it("sem filtro devolve a linha do tempo completa", () => {
    const r = linhaDoTempo({});
    expect((r.total as number)).toBeGreaterThanOrEqual(15);
    expect(eventos(r).length).toBe(r.total);
  });

  it("filtra por ano", () => {
    const r = linhaDoTempo({ ano: 2027 });
    expect(r.total as number).toBeGreaterThanOrEqual(4);
    for (const e of eventos(r) as { data: string }[]) {
      expect(e.data.startsWith("2027")).toBe(true);
    }
  });

  it("filtra por tema split", () => {
    const r = linhaDoTempo({ tema: "split" });
    expect(r.total as number).toBeGreaterThanOrEqual(1);
    for (const e of eventos(r) as { tema: string }[]) {
      expect(e.tema).toBe("split");
    }
  });

  it("filtra por intervalo de datas", () => {
    const r = linhaDoTempo({ de: "2027-01-01", ate: "2027-12-31" });
    expect(r.total as number).toBeGreaterThanOrEqual(3);
  });

  it("intervalo invertido é erro esperado, não crash", () => {
    expect(() => linhaDoTempo({ de: "2027-12-31", ate: "2027-01-01" })).toThrow(
      ToolError,
    );
  });

  it("toda resposta carrega fonte e data", () => {
    const r = linhaDoTempo({});
    expect(typeof r.fonte).toBe("string");
    expect(r.dados_versao).toBe("1.1.0");
    expect(r.atualizado_em).toBe("2026-12-17");
    expect(String(r.aviso)).toMatch(/contador/);
  });
});

describe("consulta_aliquota", () => {
  it("2027 padrão: CBS 10,4% + IBS 0,1% = 10,5%", () => {
    const r = consultaAliquota({ ano: 2027 });
    expect(r.cbs_pct).toBe(10.4);
    expect(r.ibs_efetiva_pct).toBe(0.1);
    expect(r.total_efetivo_pct).toBe(10.5);
    expect(r.status).toBe("oficial");
  });

  it("2027 com redução de 60%: efetiva é 40% da base", () => {
    const r = consultaAliquota({ ano: 2027, tratamento: "reducao_60" });
    expect(r.reducao_pct).toBe(60);
    expect(r.cbs_efetiva_pct).toBe(4.16);
    expect(r.total_efetivo_pct).toBe(4.2);
  });

  it("2027 com alíquota zero: efetiva é 0", () => {
    const r = consultaAliquota({ ano: 2027, tratamento: "aliquota_zero" });
    expect(r.cbs_efetiva_pct).toBe(0);
    expect(r.total_efetivo_pct).toBe(0);
  });

  it("2027 com redução de 30%: efetiva é 70% da base", () => {
    const r = consultaAliquota({ ano: 2027, tratamento: "reducao_30" });
    expect(r.cbs_efetiva_pct).toBe(7.28);
  });

  it("2031: transição 70/30, sem alíquota numérica fechada, marcada como estimativa", () => {
    const r = consultaAliquota({ ano: 2031 });
    expect(r.icms_iss_pct).toBe(70);
    expect(r.ibs_transicao_pct).toBe(30);
    expect(r.cbs_pct).toBeNull();
    expect(r.total_efetivo_pct).toBeNull();
    expect(r.status).toBe("estimativa");
    expect(String(r.observacao)).toMatch(/ESTIMATIVA/);
  });

  it("2033: ICMS e ISS extintos", () => {
    const r = consultaAliquota({ ano: 2033 });
    expect(r.icms_iss_pct).toBe(0);
    expect(r.ibs_transicao_pct).toBe(100);
  });

  it("toda resposta carrega fonte, data e o aviso do Senado para 2027", () => {
    const r = consultaAliquota({ ano: 2027 });
    expect(String(r.fonte)).toMatch(/Resolução do Senado/);
    expect(String(r.observacao)).toMatch(/Senado/);
    expect(String(r.aviso)).toMatch(/contador/);
  });
});

describe("escolha_simples_explicada", () => {
  it("explica as 2 opções sem recomendar nenhuma", () => {
    const r = escolhaSimples({});
    const opcoes = r.opcoes as { id: string }[];
    expect(opcoes.map((o) => o.id).sort()).toEqual(["das", "regime_regular"]);
    expect(String(r.decisao)).toMatch(/não é uma recomendação/i);
    expect(String(r.aviso)).toMatch(/contador/);
  });

  it("perfil maioria_pj afina os fatores sem mudar as opções", () => {
    const r = escolhaSimples({ perfil: "maioria_pj" });
    expect(
      (r.fatores_para_o_perfil as string[]).join(" "),
    ).toMatch(/crédito integral/);
    expect((r.opcoes as unknown[]).length).toBe(2);
  });

  it("perfil maioria_pf afina os fatores para o outro lado", () => {
    const r = escolhaSimples({ perfil: "maioria_pf" });
    expect((r.fatores_para_o_perfil as string[]).join(" ")).toMatch(
      /pessoa física não usa crédito/,
    );
  });

  it("traz as janelas, incluindo a de opção encerrada em 30/10/2026", () => {
    const r = escolhaSimples({});
    const janelas = r.janelas as { id: string; status: string }[];
    const opcao = janelas.find((j) => j.id === "opcao-2027-1sem");
    expect(opcao?.status).toBe("encerrada");
  });
});

describe("calendario_split_payment", () => {
  it("sem filtro devolve todas as fases", () => {
    const r = calendarioSplitPayment({});
    expect(r.total as number).toBeGreaterThanOrEqual(7);
  });

  it("filtra por meio pix_qr_dinamico (só a 2ª fase)", () => {
    const r = calendarioSplitPayment({ meio: "pix_qr_dinamico" });
    const fases = r.fases as { id: string }[];
    expect(fases.map((f) => f.id)).toContain("ampliacao-2027-10-04");
    expect(fases.map((f) => f.id)).not.toContain("disponivel-2027-08-02");
  });

  it("filtra por status expectativa (só a obrigatoriedade B2B)", () => {
    const r = calendarioSplitPayment({ status: "expectativa" });
    const fases = r.fases as { id: string; status: string }[];
    expect(fases.length).toBe(1);
    expect(fases[0]?.id).toBe("obrigatoriedade-b2b-2028");
  });

  it("traz o resumo e a regra dos 3 dias úteis", () => {
    const r = calendarioSplitPayment({});
    expect(String(r.resumo)).toMatch(/não cria imposto novo/i);
    expect((r.regras as string[]).join(" ")).toMatch(/3 dias úteis/);
    expect(String(r.aviso)).toMatch(/contador/);
  });
});

describe("consulta_cclasstrib", () => {
  it("000001: tributação integral, CST 000, aceito na NFC-e", () => {
    const r = consultaCclassTrib({ codigo: "000001" });
    expect(r.cst).toBe("000");
    expect(r.descricao).toBe("Tributação integral (sem redução nem não incidência)");
    expect(r.aceito_nfce).toBe(true);
    expect(r.reducao_pct).toBe(0);
    expect(String(r.base_legal)).toMatch(/art\. 4º/);
  });

  it("200003: cesta básica, alíquota zero", () => {
    const r = consultaCclassTrib({ codigo: "200003" });
    expect(r.cst).toBe("200");
    expect(r.reducao_pct).toBe(100);
    expect(String(r.base_legal)).toMatch(/art\. 125/);
  });

  it("410002: transferência, só NF-e", () => {
    const r = consultaCclassTrib({ codigo: "410002" });
    expect(r.aceito_nfce).toBe(false);
    expect(String(r.quando_usar)).toMatch(/só NF-e/);
  });

  it("200032: medicamento com redução de 60%", () => {
    const r = consultaCclassTrib({ codigo: "200032" });
    expect(r.reducao_pct).toBe(60);
  });

  it("código bem-formado mas fora da seleção é erro esperado com orientação", () => {
    expect(() => consultaCclassTrib({ codigo: "000002" })).toThrow(ToolError);
    try {
      consultaCclassTrib({ codigo: "000002" });
    } catch (error) {
      expect(error).toBeInstanceOf(ToolError);
      expect((error as ToolError).codigo).toBe("codigo_nao_catalogado");
      expect((error as ToolError).message).toMatch(/173 códigos/);
      expect((error as ToolError).message).toMatch(/Portal Nacional da NF-e/);
    }
  });

  it("toda resposta carrega a tabela, a fonte e o aviso", () => {
    const r = consultaCclassTrib({ codigo: "000001" });
    expect(String(r.tabela)).toMatch(/v1\.71/);
    expect(r.tabela_publicada_em).toBe("2026-10-30");
    expect(String(r.fonte)).toMatch(/Portal Nacional da NF-e/);
    expect(String(r.aviso)).toMatch(/contador/);
  });
});
