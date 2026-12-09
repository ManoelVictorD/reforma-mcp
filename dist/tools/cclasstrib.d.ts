import { z } from "zod";
import type { CallToolResult } from "@modelcontextprotocol/server";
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
export declare const cclassTribInputSchema: z.ZodObject<{
    codigo: z.ZodCoercedString<unknown>;
}, z.core.$strip>;
export declare const cclassTribOutputSchema: z.ZodObject<{
    codigo: z.ZodString;
    cst: z.ZodString;
    descricao: z.ZodString;
    quando_usar: z.ZodString;
    reducao_pct: z.ZodNullable<z.ZodNumber>;
    aceito_nfce: z.ZodBoolean;
    base_legal: z.ZodString;
    tabela: z.ZodString;
    tabela_publicada_em: z.ZodString;
    nota_tabela: z.ZodString;
    fonte: z.ZodString;
    dados_versao: z.ZodString;
    atualizado_em: z.ZodString;
    proxima_revisao_em: z.ZodString;
    aviso: z.ZodString;
}, z.core.$strip>;
export type CclassTribInput = z.infer<typeof cclassTribInputSchema>;
export declare function consultaCclassTrib(input: CclassTribInput): Record<string, unknown>;
export declare function consultaCclassTribHandler(args: CclassTribInput): Promise<CallToolResult>;
//# sourceMappingURL=cclasstrib.d.ts.map