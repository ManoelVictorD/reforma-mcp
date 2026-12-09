import { z } from "zod";
import type { CallToolResult } from "@modelcontextprotocol/server";
import { getData, provenance } from "../data.js";
import { runTool, ToolError } from "../tool-handler.js";

/**
 * linha_do_tempo_reforma — a linha do tempo da reforma tributária,
 * de 2026 (ano de teste) a 2033 (modelo novo em vigor integral).
 *
 * Cada evento carrega a própria fonte e o status (oficial, previsão ou
 * expectativa). Filtros opcionais: ano, tema, intervalo de datas.
 * Sem filtro, devolve a linha do tempo completa.
 */

/** Data real do calendário (AAAA-MM-DD): o regex sozinho aceitaria
 * "2027-13-45" — mês 13 não existe. A checagem ida-e-volta (montar a
 * data e comparar os componentes) rejeita mês/dia inválidos, inclusive
 * 29/02 em ano não bissexto. */
function dataReal(data: string): boolean {
  const [ano, mes, dia] = data.split("-").map(Number);
  if (ano === undefined || mes === undefined || dia === undefined) {
    return false;
  }
  const montada = new Date(Date.UTC(ano, mes - 1, dia));
  return (
    montada.getUTCFullYear() === ano &&
    montada.getUTCMonth() === mes - 1 &&
    montada.getUTCDate() === dia
  );
}

const dataAaaaMmDdSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "A data deve ser AAAA-MM-DD.")
  .refine(dataReal, "A data deve ser uma data real do calendário.");

export const linhaDoTempoInputSchema = z.object({
  ano: z
    .number()
    .int("O ano deve ser um número inteiro.")
    .min(2026, "A linha do tempo começa em 2026.")
    .max(2033, "A linha do tempo vai até 2033.")
    .optional(),
  tema: z
    .enum(["tributos", "nota-fiscal", "simples", "split"])
    .optional()
    .describe("Tema: tributos, nota-fiscal, simples ou split."),
  de: dataAaaaMmDdSchema
    .describe("Data inicial do intervalo (AAAA-MM-DD).")
    .optional(),
  ate: dataAaaaMmDdSchema
    .describe("Data final do intervalo (AAAA-MM-DD).")
    .optional(),
});

const eventoOutputSchema = z.object({
  id: z.string(),
  data: z.string(),
  titulo: z.string(),
  descricao: z.string(),
  tema: z.string(),
  status: z.string(),
  fonte: z.string(),
});

export const linhaDoTempoOutputSchema = z.object({
  eventos: z.array(eventoOutputSchema),
  total: z.number().int(),
  fonte: z.string(),
  dados_versao: z.string(),
  atualizado_em: z.string(),
  proxima_revisao_em: z.string(),
  aviso: z.string(),
});

export type LinhaDoTempoInput = z.infer<typeof linhaDoTempoInputSchema>;

function normalizaData(data: string): string {
  // "2026" -> "2026-01-01"; "2027-03" -> "2027-03-01"; data cheia, igual.
  const partes = data.split("-");
  if (partes.length === 1) return `${data}-01-01`;
  if (partes.length === 2) return `${data}-01`;
  return data;
}

export function linhaDoTempo(
  input: LinhaDoTempoInput,
): Record<string, unknown> {
  if (
    input.de !== undefined &&
    input.ate !== undefined &&
    input.de > input.ate
  ) {
    throw new ToolError(
      "intervalo_invalido",
      "A data inicial (de) não pode ser depois da data final (ate).",
    );
  }
  const { linha_do_tempo } = getData();
  const eventos = linha_do_tempo.filter((e) => {
    if (input.ano !== undefined && !e.data.startsWith(String(input.ano))) {
      return false;
    }
    if (input.tema !== undefined && e.tema !== input.tema) {
      return false;
    }
    const normalizada = normalizaData(e.data);
    if (input.de !== undefined && normalizada < input.de) return false;
    if (input.ate !== undefined && normalizada > input.ate) return false;
    return true;
  });
  return {
    eventos,
    total: eventos.length,
    fonte:
      "EC 132/2023; LC 214/2025; LC 227/2026; NT 2025.002; Res. CGSN 189/194/196/2026; MP 1.399/2026; Receita Federal — Portal Reforma Tributária do Consumo.",
    ...provenance(),
  };
}

export async function linhaDoTempoHandler(
  args: LinhaDoTempoInput,
): Promise<CallToolResult> {
  return runTool("linha_do_tempo_reforma", () => linhaDoTempo(args));
}
