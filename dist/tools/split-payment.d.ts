import { z } from "zod";
import type { CallToolResult } from "@modelcontextprotocol/server";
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
export declare const splitPaymentInputSchema: z.ZodObject<{
    meio: z.ZodOptional<z.ZodEnum<{
        tef: "tef";
        ted: "ted";
        pix_chave: "pix_chave";
        pix_qr_estatico: "pix_qr_estatico";
        pix_qr_dinamico: "pix_qr_dinamico";
        pix_automatico: "pix_automatico";
        boleto: "boleto";
    }>>;
    status: z.ZodOptional<z.ZodEnum<{
        oficial: "oficial";
        previsao: "previsao";
        expectativa: "expectativa";
    }>>;
}, z.core.$strip>;
export declare const splitPaymentOutputSchema: z.ZodObject<{
    resumo: z.ZodString;
    regras: z.ZodArray<z.ZodString>;
    fases: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        data: z.ZodString;
        titulo: z.ZodString;
        descricao: z.ZodString;
        meios: z.ZodArray<z.ZodString>;
        status: z.ZodString;
        fonte: z.ZodString;
    }, z.core.$strip>>;
    total: z.ZodNumber;
    fonte: z.ZodString;
    dados_versao: z.ZodString;
    atualizado_em: z.ZodString;
    proxima_revisao_em: z.ZodString;
    aviso: z.ZodString;
}, z.core.$strip>;
export type SplitPaymentInput = z.infer<typeof splitPaymentInputSchema>;
export declare function calendarioSplitPayment(input: SplitPaymentInput): Record<string, unknown>;
export declare function calendarioSplitPaymentHandler(args: SplitPaymentInput): Promise<CallToolResult>;
//# sourceMappingURL=split-payment.d.ts.map