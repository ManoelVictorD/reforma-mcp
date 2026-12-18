#!/usr/bin/env node
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { createServer } from "./server.js";
import { loadData } from "./data.js";
/**
 * Transporte stdio (padrão, local): o cliente MCP inicia este processo
 * e fala JSON-RPC por stdin/stdout. Nada é escrito em stdout além do
 * protocolo — logs vão para stderr (ver `src/log.ts`).
 *
 * Os dados são validados antes de o servidor aceitar a primeira
 * chamada: se `data/reforma.json` estiver inválido, o processo morre
 * aqui, com a causa no stderr — dado errado nunca chega ao agente.
 */
loadData();
serveStdio(() => createServer(), {
    onerror: (error) => {
        console.error(`[reforma-mcp] erro no transporte stdio: ${error.message}`);
    },
});
//# sourceMappingURL=stdio.js.map