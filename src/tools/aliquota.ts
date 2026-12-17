import { z } from "zod";
import type { CallToolResult } from "@modelcontextprotocol/server";
import { getData, provenance } from "../data.js";
import { runTool, ToolError } from "../tool-handler.js";

/**
 * consulta_aliquota — alíquota de CBS/IBS por ano (2027–2033), com o
 * tratamento diferenciado aplicado (padrão, redução de 60%, redução de
 * 30% ou alíquota zero).
 *
 * Honestidade embutida no dado: a de 2027 é oficial (referência de
 * 10,5% da Resolução do Senado nº 61/2026, DOU de 11/12/2026; cobra-se
 * 10,4%); a de 2028 ainda não foi fixada (fixação anual) e vem nula; de
 * 2029 em diante, só a transição ICMS/ISS → IBS é oficial — a
 * alíquota de referência plena é ESTIMATIVA (26,5% a 28%) e vem
 * marcada como tal, nunca como número fechado.
 */

export const aliquotaInputSchema = z.object({
  ano: z
    .number()
    .int("O ano deve ser um número inteiro.")
    .min(2027, "A consulta de alíquota cobre de 2027 a 2033.")
    .max(2033, "A consulta de alíquota cobre de 2027 a 2033."),
  tratamento: z
    .enum(["padrao", "reducao_60", "reducao_30", "aliquota_zero"])
    .optional()
    .describe(
      "Tratamento diferenciado: padrao (tributação integral), reducao_60, reducao_30 ou aliquota_zero. Padrão: padrao.",
    ),
});

export const aliquotaOutputSchema = z.object({
  ano: z.number().int(),
  tratamento: z.string(),
  reducao_pct: z.number(),
  cbs_pct: z.number().nullable(),
  ibs_estadual_pct: z.number().nullable(),
  ibs_municipal_pct: z.number().nullable(),
  cbs_efetiva_pct: z.number().nullable(),
  ibs_efetiva_pct: z.number().nullable(),
  total_efetivo_pct: z.number().nullable(),
  icms_iss_pct: z.number(),
  ibs_transicao_pct: z.number(),
  regime: z.string(),
  observacao: z.string(),
  status: z.string(),
  fonte: z.string(),
  dados_versao: z.string(),
  atualizado_em: z.string(),
  proxima_revisao_em: z.string(),
  aviso: z.string(),
});

export type AliquotaInput = z.infer<typeof aliquotaInputSchema>;

function arredonda(valor: number): number {
  return Math.round(valor * 100) / 100;
}

export function consultaAliquota(
  input: AliquotaInput,
): Record<string, unknown> {
  const tratamentoId = input.tratamento ?? "padrao";
  const { aliquotas, tratamentos_diferenciados } = getData();
  const linha = aliquotas.find((a) => a.ano === input.ano);
  if (linha === undefined) {
    throw new ToolError(
      "ano_sem_dado",
      `Não há alíquota de referência para o ano ${String(input.ano)}. A consulta cobre de 2027 a 2033.`,
    );
  }
  const tratamento = tratamentos_diferenciados.find(
    (t) => t.tratamento === tratamentoId,
  );
  if (tratamento === undefined) {
    throw new ToolError(
      "tratamento_invalido",
      "Tratamento desconhecido. Use padrao, reducao_60, reducao_30 ou aliquota_zero.",
    );
  }
  const fator = 1 - tratamento.reducao_pct / 100;
  const cbsEfetiva =
    linha.cbs_pct === null ? null : arredonda(linha.cbs_pct * fator);
  const ibsBase =
    linha.ibs_estadual_pct === null || linha.ibs_municipal_pct === null
      ? null
      : linha.ibs_estadual_pct + linha.ibs_municipal_pct;
  const ibsEfetiva = ibsBase === null ? null : arredonda(ibsBase * fator);
  const totalEfetivo =
    cbsEfetiva === null || ibsEfetiva === null
      ? null
      : arredonda(cbsEfetiva + ibsEfetiva);
  return {
    ano: linha.ano,
    tratamento: tratamento.tratamento,
    reducao_pct: tratamento.reducao_pct,
    cbs_pct: linha.cbs_pct,
    ibs_estadual_pct: linha.ibs_estadual_pct,
    ibs_municipal_pct: linha.ibs_municipal_pct,
    cbs_efetiva_pct: cbsEfetiva,
    ibs_efetiva_pct: ibsEfetiva,
    total_efetivo_pct: totalEfetivo,
    icms_iss_pct: linha.icms_iss_pct,
    ibs_transicao_pct: linha.ibs_transicao_pct,
    regime: linha.regime,
    observacao: linha.observacao,
    status: linha.status,
    fonte: linha.fonte,
    ...provenance(),
  };
}

export async function consultaAliquotaHandler(
  args: AliquotaInput,
): Promise<CallToolResult> {
  return runTool("consulta_aliquota", () => consultaAliquota(args));
}
