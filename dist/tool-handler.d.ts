import type { CallToolResult } from "@modelcontextprotocol/server";
/**
 * Erro esperado de uma tool (ex.: código não catalogado, ano sem dado).
 * O `codigo` e o `detalhe` são seguros para expor ao chamador: nunca
 * contêm stack trace, caminho interno ou dado sensível (A8).
 */
export declare class ToolError extends Error {
    readonly codigo: string;
    constructor(codigo: string, detalhe: string);
}
/**
 * Wrapper comum de todas as tools: rate limiting (M2), log sem
 * argumentos (A11) e erro sem vazar informação (A8). Erro inesperado
 * vira `erro_interno` genérico; erro esperado (`ToolError`) mantém o
 * código e o detalhe que o mantenedor escreveu.
 */
export declare function runTool(tool: string, fn: () => Promise<Record<string, unknown>> | Record<string, unknown>): Promise<CallToolResult>;
//# sourceMappingURL=tool-handler.d.ts.map