import { z } from "zod";
export declare const reformaDataSchema: z.ZodObject<{
    meta: z.ZodObject<{
        versao: z.ZodString;
        atualizado_em: z.ZodString;
        proxima_revisao_em: z.ZodString;
        proxima_revisao_motivo: z.ZodString;
        aviso: z.ZodString;
        fontes_gerais: z.ZodArray<z.ZodString>;
    }, z.core.$strip>;
    base_legal: z.ZodArray<z.ZodObject<{
        norma: z.ZodString;
        data: z.ZodString;
        descricao: z.ZodString;
    }, z.core.$strip>>;
    linha_do_tempo: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        data: z.ZodString;
        titulo: z.ZodString;
        descricao: z.ZodString;
        tema: z.ZodEnum<{
            tributos: "tributos";
            "nota-fiscal": "nota-fiscal";
            simples: "simples";
            split: "split";
        }>;
        status: z.ZodEnum<{
            oficial: "oficial";
            previsao: "previsao";
            expectativa: "expectativa";
        }>;
        fonte: z.ZodString;
    }, z.core.$strip>>;
    aliquotas: z.ZodArray<z.ZodObject<{
        ano: z.ZodNumber;
        cbs_pct: z.ZodNullable<z.ZodNumber>;
        ibs_estadual_pct: z.ZodNullable<z.ZodNumber>;
        ibs_municipal_pct: z.ZodNullable<z.ZodNumber>;
        icms_iss_pct: z.ZodNumber;
        ibs_transicao_pct: z.ZodNumber;
        total_iva_pct: z.ZodNullable<z.ZodNumber>;
        regime: z.ZodString;
        observacao: z.ZodString;
        status: z.ZodEnum<{
            oficial: "oficial";
            previsao: "previsao";
            estimativa: "estimativa";
        }>;
        fonte: z.ZodString;
    }, z.core.$strip>>;
    tratamentos_diferenciados: z.ZodArray<z.ZodObject<{
        tratamento: z.ZodEnum<{
            padrao: "padrao";
            reducao_60: "reducao_60";
            reducao_30: "reducao_30";
            aliquota_zero: "aliquota_zero";
        }>;
        reducao_pct: z.ZodNumber;
        descricao: z.ZodString;
        fonte: z.ZodString;
    }, z.core.$strip>>;
    simples: z.ZodObject<{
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
            status: z.ZodEnum<{
                oficial: "oficial";
                encerrada: "encerrada";
                em_andamento: "em_andamento";
            }>;
            fonte: z.ZodString;
        }, z.core.$strip>>;
        regras: z.ZodArray<z.ZodString>;
        fatores_decisao: z.ZodArray<z.ZodString>;
        fonte: z.ZodString;
    }, z.core.$strip>;
    split_payment: z.ZodObject<{
        resumo: z.ZodString;
        regras: z.ZodArray<z.ZodString>;
        fases: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            data: z.ZodString;
            titulo: z.ZodString;
            descricao: z.ZodString;
            meios: z.ZodArray<z.ZodEnum<{
                tef: "tef";
                ted: "ted";
                pix_chave: "pix_chave";
                pix_qr_estatico: "pix_qr_estatico";
                pix_qr_dinamico: "pix_qr_dinamico";
                pix_automatico: "pix_automatico";
                boleto: "boleto";
                todos: "todos";
            }>>;
            status: z.ZodEnum<{
                oficial: "oficial";
                previsao: "previsao";
                expectativa: "expectativa";
            }>;
            fonte: z.ZodString;
        }, z.core.$strip>>;
        fonte: z.ZodString;
    }, z.core.$strip>;
    cclasstrib: z.ZodObject<{
        tabela: z.ZodString;
        publicada_em: z.ZodString;
        total_codigos: z.ZodNumber;
        codigos_vigentes: z.ZodNumber;
        cst_total: z.ZodNumber;
        nota: z.ZodString;
        fonte: z.ZodString;
        codigos: z.ZodArray<z.ZodObject<{
            codigo: z.ZodString;
            cst: z.ZodString;
            descricao: z.ZodString;
            quando_usar: z.ZodString;
            reducao_pct: z.ZodNullable<z.ZodNumber>;
            aceito_nfce: z.ZodBoolean;
            base_legal: z.ZodString;
        }, z.core.$strip>>;
    }, z.core.$strip>;
}, z.core.$strip>;
export type ReformaData = z.infer<typeof reformaDataSchema>;
export declare const DEFAULT_DATA_PATH: import("node:url").URL;
/**
 * Carrega e valida o JSON de dados. Falha rápida se o arquivo estiver
 * ausente, malformado ou fora do esquema — dado inválido nunca vira
 * resposta de tool. O erro lançado aqui é de partida do servidor e
 * nunca chega ao chamador da tool (ver A8/A10).
 */
export declare function loadData(path?: URL): ReformaData;
export declare function getData(): ReformaData;
/** Procedência que acompanha TODA resposta de tool: fonte e data. */
export declare function provenance(): {
    dados_versao: string;
    atualizado_em: string;
    proxima_revisao_em: string;
    aviso: string;
};
//# sourceMappingURL=data.d.ts.map