import { z } from "zod";
import type { CallToolResult } from "@modelcontextprotocol/server";
import { getData, provenance } from "../data.js";
import { runTool } from "../tool-handler.js";

/**
 * calendario_split_payment — o calendário do split payment: testes,
 * pilotos por meio de pagamento, disponibilização em duas fases
 * (02/08/2027 e 04/10/2027) e a obrigatoriedade no B2B (expectativa,
 * sem data oficial).
 *
 * Cada fase carrega o status (oficial, previsão ou expectativa) — a
 * tool nunca apresenta previsão como fato consumado. Filtro opcional
 * por meio de pagamento.
 */

export const splitPaymentInputSchema = z.object({
  meio: z
    .enum([
      "tef",
      "ted",
      "pix_chave",
      "pix_qr_estatico",
      "pix_qr_dinamico",
      "pix_automatico",
      "boleto",
    ])
    .optional()
    .describe(
      "Meio de pagamento: tef, ted, pix_chave, pix_qr_estatico, pix_qr_dinamico, pix_automatico ou boleto. Sem filtro, mostra todas as fases.",
    ),
  status: z
    .enum(["oficial", "previsao", "expectativa"])
    .optional()
    .describe("Filtra por status: oficial, previsao ou expectativa."),
});

const faseOutputSchema = z.object({
  id: z.string(),
  data: z.string(),
  titulo: z.string(),
  descricao: z.string(),
  meios: z.array(z.string()),
  status: z.string(),
  fonte: z.string(),
});

export const splitPaymentOutputSchema = z.object({
  resumo: z.string(),
  regras: z.array(z.string()),
  fases: z.array(faseOutputSchema),
  total: z.number().int(),
  fonte: z.string(),
  dados_versao: z.string(),
  atualizado_em: z.string(),
  proxima_revisao_em: z.string(),
  aviso: z.string(),
});

export type SplitPaymentInput = z.infer<typeof splitPaymentInputSchema>;

export function calendarioSplitPayment(
  input: SplitPaymentInput,
): Record<string, unknown> {
  const { split_payment } = getData();
  const fases = split_payment.fases.filter((f) => {
    if (
      input.meio !== undefined &&
      !f.meios.includes(input.meio) &&
      !f.meios.includes("todos")
    ) {
      return false;
    }
    if (input.status !== undefined && f.status !== input.status) {
      return false;
    }
    return true;
  });
  return {
    resumo: split_payment.resumo,
    regras: split_payment.regras,
    fases,
    total: fases.length,
    fonte: split_payment.fonte,
    ...provenance(),
  };
}

export async function calendarioSplitPaymentHandler(
  args: SplitPaymentInput,
): Promise<CallToolResult> {
  return runTool("calendario_split_payment", () =>
    calendarioSplitPayment(args),
  );
}
