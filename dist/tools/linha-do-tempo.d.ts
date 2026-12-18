import { z } from "zod";
import type { CallToolResult } from "@modelcontextprotocol/server";
export declare const linhaDoTempoInputSchema: z.ZodObject<{
    ano: z.ZodOptional<z.ZodNumber>;
    tema: z.ZodOptional<z.ZodEnum<{
        tributos: "tributos";
        "nota-fiscal": "nota-fiscal";
        simples: "simples";
        split: "split";
    }>>;
    de: z.ZodOptional<z.ZodString>;
    ate: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const linhaDoTempoOutputSchema: z.ZodObject<{
    eventos: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        data: z.ZodString;
        titulo: z.ZodString;
        descricao: z.ZodString;
        tema: z.ZodString;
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
export type LinhaDoTempoInput = z.infer<typeof linhaDoTempoInputSchema>;
export declare function linhaDoTempo(input: LinhaDoTempoInput): Record<string, unknown>;
export declare function linhaDoTempoHandler(args: LinhaDoTempoInput): Promise<CallToolResult>;
//# sourceMappingURL=linha-do-tempo.d.ts.map