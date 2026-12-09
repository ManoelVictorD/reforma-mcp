import { z } from "zod";
import type { CallToolResult } from "@modelcontextprotocol/server";
import { getData, provenance } from "../data.js";
import { runTool, ToolError } from "../tool-handler.js";

/**
 * consulta_cclasstrib — consulta de cClassTrib (Código de Classificação
 * Tributária do IBS e da CBS, 6 dígitos; os 3 primeiros repetem o CST).
 *
 * O servidor traz os 26 códigos mais usados no varejo, extraídos da
 * tabela oficial (Informe Técnico 2025.002 v1.71, 30/10/2026 — 173
 * códigos em 18 CST). Código fora dessa seleção NÃO é erro de formato:
 * a tool responde `codigo_nao_catalogado` e aponta a tabela oficial
 * completa (Portal Nacional da NF-e, Documentos › Diversos) — nunca
 * inventa um significado para um código que não conferiu.
 */

export const cclassTribInputSchema = z.object({
  codigo: z
    .coerce.string()
    .regex(
      /^\d{6}$/,
      "O cClassTrib tem exatamente 6 dígitos, sem traço ou espaço.",
    ),
});

export const cclassTribOutputSchema = z.object({
  codigo: z.string(),
  cst: z.string(),
  descricao: z.string(),
  quando_usar: z.string(),
  reducao_pct: z.number().nullable(),
  aceito_nfce: z.boolean(),
  base_legal: z.string(),
  tabela: z.string(),
  tabela_publicada_em: z.string(),
  nota_tabela: z.string(),
  fonte: z.string(),
  dados_versao: z.string(),
  atualizado_em: z.string(),
  proxima_revisao_em: z.string(),
  aviso: z.string(),
});

export type CclassTribInput = z.infer<typeof cclassTribInputSchema>;

export function consultaCclassTrib(
  input: CclassTribInput,
): Record<string, unknown> {
  const { cclasstrib } = getData();
  const entrada = cclasstrib.codigos.find((c) => c.codigo === input.codigo);
  if (entrada === undefined) {
    throw new ToolError(
      "codigo_nao_catalogado",
      `O código ${input.codigo} não está na seleção de 26 códigos mais usados que este servidor traz. A tabela oficial (Informe Técnico 2025.002 v1.71, 30/10/2026) tem 173 códigos em 18 CST — consulte a planilha oficial no Portal Nacional da NF-e (Documentos › Diversos). Lembre: os 3 primeiros dígitos do cClassTrib devem ser o CST do item; código incompatível com o CST gera a rejeição 1024.`,
    );
  }
  return {
    codigo: entrada.codigo,
    cst: entrada.cst,
    descricao: entrada.descricao,
    quando_usar: entrada.quando_usar,
    reducao_pct: entrada.reducao_pct,
    aceito_nfce: entrada.aceito_nfce,
    base_legal: entrada.base_legal,
    tabela: cclasstrib.tabela,
    tabela_publicada_em: cclasstrib.publicada_em,
    nota_tabela: cclasstrib.nota,
    fonte: cclasstrib.fonte,
    ...provenance(),
  };
}

export async function consultaCclassTribHandler(
  args: CclassTribInput,
): Promise<CallToolResult> {
  return runTool("consulta_cclasstrib", () => consultaCclassTrib(args));
}
