import { z } from "zod";
import type { CallToolResult } from "@modelcontextprotocol/server";
import { getData, provenance } from "../data.js";
import { runTool } from "../tool-handler.js";

/**
 * escolha_simples_explicada — a escolha do Simples Nacional explicada:
 * IBS e CBS dentro do DAS ou pelo regime regular ("Simples híbrido"),
 * com as vantagens e desvantagens de cada lado, os fatores que pesam
 * na decisão e as janelas semestrais.
 *
 * NÃO é recomendação: a tool nunca diz "opte por X". Ela explica os
 * dois lados e devolve a decisão a quem decide — com o aviso de
 * confirmar com o contador em toda resposta.
 */

export const simplesInputSchema = z.object({
  perfil: z
    .enum(["maioria_pj", "maioria_pf", "misto"])
    .optional()
    .describe(
      "Perfil de clientes da empresa: maioria_pj (vende sobretudo para empresas), maioria_pf (vende sobretudo para pessoa física) ou misto. Afina os fatores explicados; não muda as opções.",
    ),
});

const opcaoOutputSchema = z.object({
  id: z.string(),
  nome: z.string(),
  descricao: z.string(),
  vantagens: z.array(z.string()),
  desvantagens: z.array(z.string()),
});

const janelaOutputSchema = z.object({
  id: z.string(),
  periodo: z.string(),
  descricao: z.string(),
  status: z.string(),
  fonte: z.string(),
});

export const simplesOutputSchema = z.object({
  resumo: z.string(),
  opcoes: z.array(opcaoOutputSchema),
  janelas: z.array(janelaOutputSchema),
  regras: z.array(z.string()),
  fatores_decisao: z.array(z.string()),
  fatores_para_o_perfil: z.array(z.string()),
  decisao: z.string(),
  fonte: z.string(),
  dados_versao: z.string(),
  atualizado_em: z.string(),
  proxima_revisao_em: z.string(),
  aviso: z.string(),
});

export type SimplesInput = z.infer<typeof simplesInputSchema>;

const FATORES_POR_PERFIL: Record<string, string[]> = {
  maioria_pj: [
    "Com maioria de clientes PJ, o crédito que o cliente recebe pesa na decisão: no DAS ele credita só o valor pago no Simples; no regime regular, o crédito integral.",
    "O preço líquido para o cliente PJ muda conforme a opção — compare o preço com o crédito em cada cenário antes de decidir.",
  ],
  maioria_pf: [
    "Com maioria de clientes PF, o crédito do cliente não pesa (pessoa física não usa crédito de IBS/CBS) — a simplicidade do DAS tende a pesar mais na balança.",
    "Mesmo assim, o crédito nas compras existe no regime regular: avalie quanto a empresa compra de insumos com IBS/CBS.",
  ],
  misto: [
    "Com clientes dos dois tipos, a decisão é por mix: a parte PJ sente o crédito; a parte PF, não. Vale estimar o peso de cada fatia no faturamento.",
    "A margem bruta importa: com mão de obra pesando mais que insumo, o crédito nas compras é menor (salário não gera crédito de IBS/CBS).",
  ],
};

export function escolhaSimples(
  input: SimplesInput,
): Record<string, unknown> {
  const { simples } = getData();
  const perfil = input.perfil ?? "misto";
  return {
    resumo: simples.resumo,
    opcoes: simples.opcoes,
    janelas: simples.janelas,
    regras: simples.regras,
    fatores_decisao: simples.fatores_decisao,
    fatores_para_o_perfil: FATORES_POR_PERFIL[perfil] ?? [],
    decisao:
      "Isto não é uma recomendação: a escolha é semestral e irretratável em cada período. Compare os dois lados com os seus números e confirme com o seu contador antes de optar.",
    fonte: simples.fonte,
    ...provenance(),
  };
}

export async function escolhaSimplesHandler(
  args: SimplesInput,
): Promise<CallToolResult> {
  return runTool("escolha_simples_explicada", () => escolhaSimples(args));
}
