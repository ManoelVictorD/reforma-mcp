import { describe, expect, it } from "vitest";
import { linhaDoTempo } from "../tools/linha-do-tempo.js";
import { consultaAliquota } from "../tools/aliquota.js";
import { escolhaSimples } from "../tools/simples.js";
import { calendarioSplitPayment } from "../tools/split-payment.js";
import { consultaCclassTrib } from "../tools/cclasstrib.js";

/**
 * Conjunto dourado (golden set) — 20 perguntas reais sobre a reforma,
 * com a resposta esperada. Método da base de conhecimento (seção 2):
 * "Avalie antes de vender. 'Funciona na demo' não é evidência — o
 * conjunto dourado é." Reexecutado a cada mudança nos dados ou nas
 * tools (`npm test`).
 *
 * Cada caso é uma pergunta que um agente (ou um contador) faria, a
 * tool que deve respondê-la e a asserção que prova a resposta certa.
 * Se um dado mudar na lei, o caso correspondente deve ser atualizado
 * junto com `data/reforma.json` — nunca o contrário.
 */

type Caso = {
  pergunta: string;
  tool: string;
  resposta: Record<string, unknown>;
  verifica: (r: Record<string, unknown>) => void;
};

const casos: Caso[] = [
  {
    pergunta: "Quando a CBS passa a ser cobrada?",
    tool: "linha_do_tempo_reforma",
    resposta: linhaDoTempo({ de: "2027-01-01", ate: "2027-01-01" }),
    verifica: (r) => {
      const eventos = r.eventos as { id: string }[];
      expect(eventos.map((e) => e.id)).toContain("cbs-cobrada-2027-01-01");
    },
  },
  {
    pergunta: "Quando PIS e Cofins acabam?",
    tool: "linha_do_tempo_reforma",
    resposta: linhaDoTempo({ ano: 2027 }),
    verifica: (r) => {
      const eventos = r.eventos as { descricao: string }[];
      expect(eventos.some((e) => e.descricao.includes("PIS e Cofins extintos"))).toBe(true);
    },
  },
  {
    pergunta: "Qual a alíquota da CBS em 2027?",
    tool: "consulta_aliquota",
    resposta: consultaAliquota({ ano: 2027 }),
    verifica: (r) => {
      expect(r.cbs_pct).toBe(11.2);
      expect(r.total_efetivo_pct).toBe(11.3);
    },
  },
  {
    pergunta: "E a alíquota com redução de 60% em 2027?",
    tool: "consulta_aliquota",
    resposta: consultaAliquota({ ano: 2027, tratamento: "reducao_60" }),
    verifica: (r) => {
      expect(r.cbs_efetiva_pct).toBe(4.48);
      expect(r.total_efetivo_pct).toBe(4.52);
    },
  },
  {
    pergunta: "Qual a alíquota da cesta básica em 2027?",
    tool: "consulta_aliquota",
    resposta: consultaAliquota({ ano: 2027, tratamento: "aliquota_zero" }),
    verifica: (r) => {
      expect(r.total_efetivo_pct).toBe(0);
    },
  },
  {
    pergunta: "E em 2033, quanto é o ICMS?",
    tool: "consulta_aliquota",
    resposta: consultaAliquota({ ano: 2033 }),
    verifica: (r) => {
      expect(r.icms_iss_pct).toBe(0);
      expect(r.ibs_transicao_pct).toBe(100);
      expect(r.status).toBe("estimativa");
    },
  },
  {
    pergunta: "Qual a alíquota total do IVA dual quando pleno?",
    tool: "consulta_aliquota",
    resposta: consultaAliquota({ ano: 2033 }),
    verifica: (r) => {
      expect(r.status).toBe("estimativa");
      expect(String(r.observacao)).toMatch(/26,5% a 28%/);
      expect(r.total_efetivo_pct).toBeNull();
    },
  },
  {
    pergunta: "O que muda no Simples Nacional com a reforma?",
    tool: "escolha_simples_explicada",
    resposta: escolhaSimples({}),
    verifica: (r) => {
      expect((r.opcoes as unknown[]).length).toBe(2);
      expect(String(r.resumo)).toMatch(/DAS/);
      expect(String(r.decisao)).toMatch(/não é uma recomendação/i);
    },
  },
  {
    pergunta: "Até quando posso cancelar a opção pelo regime regular?",
    tool: "escolha_simples_explicada",
    resposta: escolhaSimples({}),
    verifica: (r) => {
      const janelas = r.janelas as { id: string; periodo: string }[];
      const canc = janelas.find((j) => j.id === "cancelamento-2026");
      expect(canc?.periodo).toBe("03/11/2026 a 20/12/2026");
    },
  },
  {
    pergunta: "Quando o split payment começa?",
    tool: "calendario_split_payment",
    resposta: calendarioSplitPayment({}),
    verifica: (r) => {
      const fases = r.fases as { id: string; data: string; status: string }[];
      const disp = fases.find((f) => f.id === "disponivel-2027-08-02");
      expect(disp?.data).toBe("2027-08-02");
      expect(disp?.status).toBe("previsao");
    },
  },
  {
    pergunta: "Pix com QR Code dinâmico entra no split quando?",
    tool: "calendario_split_payment",
    resposta: calendarioSplitPayment({ meio: "pix_qr_dinamico" }),
    verifica: (r) => {
      const fases = r.fases as { id: string }[];
      expect(fases.map((f) => f.id)).toContain("ampliacao-2027-10-04");
    },
  },
  {
    pergunta: "O split payment é obrigatório em 2027?",
    tool: "calendario_split_payment",
    resposta: calendarioSplitPayment({}),
    verifica: (r) => {
      expect(String(r.resumo)).toMatch(/não cria imposto novo/i);
      expect((r.regras as string[]).join(" ")).toMatch(/facultativa/);
    },
  },
  {
    pergunta: "Quanto tempo o excedente retido leva para voltar?",
    tool: "calendario_split_payment",
    resposta: calendarioSplitPayment({}),
    verifica: (r) => {
      expect((r.regras as string[]).join(" ")).toMatch(/3 dias úteis/);
    },
  },
  {
    pergunta: "Qual o cClassTrib da venda normal?",
    tool: "consulta_cclasstrib",
    resposta: consultaCclassTrib({ codigo: "000001" }),
    verifica: (r) => {
      expect(r.cst).toBe("000");
      expect(r.aceito_nfce).toBe(true);
    },
  },
  {
    pergunta: "Qual o cClassTrib da cesta básica?",
    tool: "consulta_cclasstrib",
    resposta: consultaCclassTrib({ codigo: "200003" }),
    verifica: (r) => {
      expect(r.reducao_pct).toBe(100);
      expect(String(r.base_legal)).toMatch(/art\. 125/);
    },
  },
  {
    pergunta: "Qual o cClassTrib do medicamento com redução de 60%?",
    tool: "consulta_cclasstrib",
    resposta: consultaCclassTrib({ codigo: "200032" }),
    verifica: (r) => {
      expect(r.reducao_pct).toBe(60);
    },
  },
  {
    pergunta: "Transferência entre lojas usa qual cClassTrib? Vale na NFC-e?",
    tool: "consulta_cclasstrib",
    resposta: consultaCclassTrib({ codigo: "410002" }),
    verifica: (r) => {
      expect(r.aceito_nfce).toBe(false);
      expect(String(r.quando_usar)).toMatch(/só NF-e/);
    },
  },
  {
    pergunta: "O que aconteceu em 2026 na reforma?",
    tool: "linha_do_tempo_reforma",
    resposta: linhaDoTempo({ ano: 2026 }),
    verifica: (r) => {
      expect((r.total as number)).toBeGreaterThanOrEqual(8);
      const eventos = r.eventos as { id: string }[];
      expect(eventos.map((e) => e.id)).toContain("teste-2026");
      expect(eventos.map((e) => e.id)).toContain("senado-cbs-2026-12-15");
    },
  },
  {
    pergunta: "O Senado já fixou a alíquota de referência da CBS?",
    tool: "linha_do_tempo_reforma",
    resposta: linhaDoTempo({ de: "2026-12-15", ate: "2026-12-15" }),
    verifica: (r) => {
      const eventos = r.eventos as { descricao: string }[];
      expect(eventos.length).toBe(1);
      expect(eventos[0]?.descricao).toMatch(/15\/12\/2026/);
      expect(eventos[0]?.descricao).toMatch(/se não fixar, vale o cálculo do TCU/);
    },
  },
  {
    pergunta: "Quando o Imposto Seletivo começa a valer?",
    tool: "linha_do_tempo_reforma",
    resposta: linhaDoTempo({ ano: 2027, tema: "tributos" }),
    verifica: (r) => {
      const eventos = r.eventos as { id: string }[];
      expect(eventos.map((e) => e.id)).toContain("seletivo-2027-02-02");
    },
  },
];

describe("conjunto dourado — 20 perguntas reais, resposta esperada", () => {
  it("o conjunto tem 20 casos", () => {
    expect(casos.length).toBe(20);
  });

  for (const [i, caso] of casos.entries()) {
    it(`${String(i + 1).padStart(2, "0")}. [${caso.tool}] ${caso.pergunta}`, () => {
      caso.verifica(caso.resposta);
      // Toda resposta do conjunto dourado carrega fonte e data.
      expect(caso.resposta.dados_versao).toBe("1.0.0");
      expect(caso.resposta.atualizado_em).toBe("2026-12-07");
      expect(String(caso.resposta.aviso)).toMatch(/contador/);
    });
  }
});
