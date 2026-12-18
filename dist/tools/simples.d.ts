import { z } from "zod";
import type { CallToolResult } from "@modelcontextprotocol/server";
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
export declare const simplesInputSchema: z.ZodObject<{
    perfil: z.ZodOptional<z.ZodEnum<{
        maioria_pj: "maioria_pj";
        maioria_pf: "maioria_pf";
        misto: "misto";
    }>>;
}, z.core.$strip>;
export declare const simplesOutputSchema: z.ZodObject<{
    resumo: z.ZodString;
    opcoes: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        nome: z.ZodString;
        descricao: z.ZodString;
        vantagens: z.ZodArray<z.ZodString>;
        desvantagens: z.ZodArray<z.ZodString>;
    }, z.core.$strip>>;
    janelas: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        periodo: z.ZodString;
        descricao: z.ZodString;
        status: z.ZodString;
        fonte: z.ZodString;
    }, z.core.$strip>>;
    regras: z.ZodArray<z.ZodString>;
    fatores_decisao: z.ZodArray<z.ZodString>;
    fatores_para_o_perfil: z.ZodArray<z.ZodString>;
    decisao: z.ZodString;
    fonte: z.ZodString;
    dados_versao: z.ZodString;
    atualizado_em: z.ZodString;
    proxima_revisao_em: z.ZodString;
    aviso: z.ZodString;
}, z.core.$strip>;
export type SimplesInput = z.infer<typeof simplesInputSchema>;
export declare function escolhaSimples(input: SimplesInput): Record<string, unknown>;
export declare function escolhaSimplesHandler(args: SimplesInput): Promise<CallToolResult>;
//# sourceMappingURL=simples.d.ts.map