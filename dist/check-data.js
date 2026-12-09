#!/usr/bin/env node
import { loadData } from "./data.js";
/**
 * Script de verificação/atualização dos dados (`npm run data:check`).
 *
 * 1. Carrega `data/reforma.json` e valida contra o esquema (falha se
 *    inválido — nada de dado quebrado indo para o servidor).
 * 2. Mostra versão, data de atualização e próxima revisão, e AVISA se
 *    os dados passaram da data de revisão (o servidor continua
 *    funcionando, mas o aviso aparece aqui e no README).
 *
 * Como atualizar os dados: edite `data/reforma.json` (nunca o código),
 * suba `meta.versao`, ajuste `atualizado_em` e `proxima_revisao_em`,
 * rode `npm run data:check` e `npm test`. Ver README, seção
 * "Como atualizar os dados".
 */
function main() {
    const data = loadData();
    const { meta } = data;
    const hoje = new Date().toISOString().slice(0, 10);
    const vencido = meta.proxima_revisao_em < hoje;
    console.error(`[reforma-mcp] dados v${meta.versao}`);
    console.error(`[reforma-mcp] atualizado em: ${meta.atualizado_em}`);
    console.error(`[reforma-mcp] próxima revisão: ${meta.proxima_revisao_em}`);
    console.error(`[reforma-mcp] eventos: ${String(data.linha_do_tempo.length)} · ` +
        `alíquotas: ${String(data.aliquotas.length)} anos · ` +
        `cClassTrib: ${String(data.cclasstrib.codigos.length)} códigos ` +
        `(tabela oficial: ${String(data.cclasstrib.total_codigos)})`);
    if (vencido) {
        console.error(`[reforma-mcp] AVISO: os dados passaram da data de revisão ` +
            `(${meta.proxima_revisao_em}). Motivo: ${meta.proxima_revisao_motivo}`);
    }
    else {
        console.error("[reforma-mcp] dados dentro do prazo de revisão.");
    }
}
main();
//# sourceMappingURL=check-data.js.map