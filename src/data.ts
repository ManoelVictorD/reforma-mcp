import { readFileSync } from "node:fs";
import { z } from "zod";

/**
 * Dados da reforma tributária — JSON versionado, nunca fixo no código.
 *
 * O arquivo `data/reforma.json` é a ÚNICA fonte de verdade das tools:
 * alíquotas, datas, janelas do Simples, fases do split payment e a
 * tabela de cClassTrib. Ele é carregado e validado com Zod na partida
 * do servidor; se estiver ausente ou inválido, o servidor NÃO sobe
 * (falha rápida — dado errado nunca chega ao agente).
 *
 * Atualização: edite `data/reforma.json`, suba `meta.versao`, rode
 * `npm run data:check` e `npm test`. Ver o README, seção
 * "Como atualizar os dados".
 */

const statusSchema = z.enum(["oficial", "previsao", "expectativa"]);
const temaSchema = z.enum(["tributos", "nota-fiscal", "simples", "split"]);
const meioSchema = z.enum([
  "tef",
  "ted",
  "pix_chave",
  "pix_qr_estatico",
  "pix_qr_dinamico",
  "pix_automatico",
  "boleto",
  "todos",
]);

/** Data parcial: "2026", "2027-03" ou "2027-08-02". */
const dataParcialSchema = z
  .string()
  .regex(
    /^\d{4}(-\d{2}){0,2}$/,
    "Data deve ser AAAA, AAAA-MM ou AAAA-MM-DD.",
  );

const metaSchema = z.object({
  versao: z.string().min(1),
  atualizado_em: dataParcialSchema,
  proxima_revisao_em: dataParcialSchema,
  proxima_revisao_motivo: z.string().min(1),
  aviso: z.string().min(1),
  fontes_gerais: z.array(z.string().min(1)).min(1),
});

const baseLegalSchema = z.object({
  norma: z.string().min(1),
  data: z.string().min(1),
  descricao: z.string().min(1),
});

const eventoSchema = z.object({
  id: z.string().min(1),
  data: dataParcialSchema,
  titulo: z.string().min(1),
  descricao: z.string().min(1),
  tema: temaSchema,
  status: statusSchema,
  fonte: z.string().min(1),
});

const aliquotaSchema = z.object({
  ano: z.number().int().min(2026).max(2033),
  cbs_pct: z.number().min(0).max(100).nullable(),
  ibs_estadual_pct: z.number().min(0).max(100).nullable(),
  ibs_municipal_pct: z.number().min(0).max(100).nullable(),
  icms_iss_pct: z.number().min(0).max(100),
  ibs_transicao_pct: z.number().min(0).max(100),
  total_iva_pct: z.number().min(0).max(100).nullable(),
  regime: z.string().min(1),
  observacao: z.string().min(1),
  status: z.enum(["oficial", "estimativa", "previsao"]), // AUD-09 17/12: 2028 sem referência fixada = previsao, sem número inventado
  fonte: z.string().min(1),
});

const tratamentoSchema = z.object({
  tratamento: z.enum(["padrao", "reducao_60", "reducao_30", "aliquota_zero"]),
  reducao_pct: z.number().min(0).max(100),
  descricao: z.string().min(1),
  fonte: z.string().min(1),
});

const simplesOpcaoSchema = z.object({
  id: z.string().min(1),
  nome: z.string().min(1),
  descricao: z.string().min(1),
  vantagens: z.array(z.string().min(1)).min(1),
  desvantagens: z.array(z.string().min(1)).min(1),
});

const simplesJanelaSchema = z.object({
  id: z.string().min(1),
  periodo: z.string().min(1),
  descricao: z.string().min(1),
  status: z.enum(["encerrada", "em_andamento", "oficial"]),
  fonte: z.string().min(1),
});

const simplesSchema = z.object({
  resumo: z.string().min(1),
  opcoes: z.array(simplesOpcaoSchema).length(2),
  janelas: z.array(simplesJanelaSchema).min(1),
  regras: z.array(z.string().min(1)).min(1),
  fatores_decisao: z.array(z.string().min(1)).min(1),
  fonte: z.string().min(1),
});

const splitFaseSchema = z.object({
  id: z.string().min(1),
  data: dataParcialSchema,
  titulo: z.string().min(1),
  descricao: z.string().min(1),
  meios: z.array(meioSchema).min(1),
  status: statusSchema,
  fonte: z.string().min(1),
});

const splitSchema = z.object({
  resumo: z.string().min(1),
  regras: z.array(z.string().min(1)).min(1),
  fases: z.array(splitFaseSchema).min(1),
  fonte: z.string().min(1),
});

const cclassTribCodigoSchema = z
  .object({
    codigo: z.string().regex(/^\d{6}$/, "cClassTrib tem 6 dígitos."),
    cst: z.string().regex(/^\d{3}$/, "CST tem 3 dígitos."),
    descricao: z.string().min(1),
    quando_usar: z.string().min(1),
    reducao_pct: z.number().min(0).max(100).nullable(),
    aceito_nfce: z.boolean(),
    base_legal: z.string().min(1),
  })
  .refine((c) => c.codigo.startsWith(c.cst), {
    error: "Os 3 primeiros dígitos do cClassTrib devem ser o CST.",
  });

const cclassTribSchema = z.object({
  tabela: z.string().min(1),
  publicada_em: dataParcialSchema,
  total_codigos: z.number().int().min(1),
  codigos_vigentes: z.number().int().min(1),
  cst_total: z.number().int().min(1),
  nota: z.string().min(1),
  fonte: z.string().min(1),
  codigos: z.array(cclassTribCodigoSchema).min(1),
});

export const reformaDataSchema = z.object({
  meta: metaSchema,
  base_legal: z.array(baseLegalSchema).min(1),
  linha_do_tempo: z.array(eventoSchema).min(1),
  aliquotas: z.array(aliquotaSchema).min(1),
  tratamentos_diferenciados: z.array(tratamentoSchema).min(1),
  simples: simplesSchema,
  split_payment: splitSchema,
  cclasstrib: cclassTribSchema,
});

export type ReformaData = z.infer<typeof reformaDataSchema>;

export const DEFAULT_DATA_PATH = new URL(
  "../data/reforma.json",
  import.meta.url,
);

let cached: ReformaData | undefined;

/**
 * Carrega e valida o JSON de dados. Falha rápida se o arquivo estiver
 * ausente, malformado ou fora do esquema — dado inválido nunca vira
 * resposta de tool. O erro lançado aqui é de partida do servidor e
 * nunca chega ao chamador da tool (ver A8/A10).
 */
export function loadData(path: URL = DEFAULT_DATA_PATH): ReformaData {
  const raw = readFileSync(path, "utf8");
  const parsed: unknown = JSON.parse(raw) as unknown;
  const result = reformaDataSchema.safeParse(parsed);
  if (!result.success) {
    throw new Error(
      `data/reforma.json inválido: ${result.error.issues
        .map((i) => `${i.path.join(".")}: ${i.message}`)
        .join("; ")}`,
    );
  }
  cached = result.data;
  return result.data;
}

export function getData(): ReformaData {
  if (cached === undefined) {
    return loadData();
  }
  return cached;
}

/** Procedência que acompanha TODA resposta de tool: fonte e data. */
export function provenance(): {
  dados_versao: string;
  atualizado_em: string;
  proxima_revisao_em: string;
  aviso: string;
} {
  const { meta } = getData();
  return {
    dados_versao: meta.versao,
    atualizado_em: meta.atualizado_em,
    proxima_revisao_em: meta.proxima_revisao_em,
    aviso: meta.aviso,
  };
}
