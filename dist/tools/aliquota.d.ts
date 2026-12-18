import { z } from "zod";
import type { CallToolResult } from "@modelcontextprotocol/server";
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
export declare const aliquotaInputSchema: z.ZodObject<{
    ano: z.ZodNumber;
    tratamento: z.ZodOptional<z.ZodEnum<{
        padrao: "padrao";
        reducao_60: "reducao_60";
        reducao_30: "reducao_30";
        aliquota_zero: "aliquota_zero";
    }>>;
}, z.core.$strip>;
export declare const aliquotaOutputSchema: z.ZodObject<{
    ano: z.ZodNumber;
    tratamento: z.ZodString;
    reducao_pct: z.ZodNumber;
    cbs_pct: z.ZodNullable<z.ZodNumber>;
    ibs_estadual_pct: z.ZodNullable<z.ZodNumber>;
    ibs_municipal_pct: z.ZodNullable<z.ZodNumber>;
    cbs_efetiva_pct: z.ZodNullable<z.ZodNumber>;
    ibs_efetiva_pct: z.ZodNullable<z.ZodNumber>;
    total_efetivo_pct: z.ZodNullable<z.ZodNumber>;
    icms_iss_pct: z.ZodNumber;
    ibs_transicao_pct: z.ZodNumber;
    regime: z.ZodString;
    observacao: z.ZodString;
    status: z.ZodString;
    fonte: z.ZodString;
    dados_versao: z.ZodString;
    atualizado_em: z.ZodString;
    proxima_revisao_em: z.ZodString;
    aviso: z.ZodString;
}, z.core.$strip>;
export type AliquotaInput = z.infer<typeof aliquotaInputSchema>;
export declare function consultaAliquota(input: AliquotaInput): Record<string, unknown>;
export declare function consultaAliquotaHandler(args: AliquotaInput): Promise<CallToolResult>;
//# sourceMappingURL=aliquota.d.ts.map