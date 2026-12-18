import type { CallToolResult } from "@modelcontextprotocol/server";
/**
 * Teto de resposta (M3): nenhuma tool devolve mais que 256 KB. Os dados
 * são estáticos e pequenos por desenho; se um dia uma resposta passar
 * do teto, é erro de programação — e o erro não vaza detalhe interno.
 */
export declare const MAX_RESPONSE_BYTES: number;
/**
 * Erro de uma tool: o erro vira um resultado estruturado
 * `{erro, detalhe}` com `isError: true`, como manda o contrato.
 * A mensagem para o chamador é genérica e nunca contém stack trace,
 * caminho de arquivo ou detalhe interno (A8).
 */
export declare function errorResult(erro: string, detalhe: string): CallToolResult;
/**
 * Resultado de sucesso: o mesmo dado vai em texto (para qualquer
 * cliente) e em `structuredContent` (para clientes que leem o JSON
 * tipado, validado contra o `outputSchema` da tool).
 */
export declare function okResult(data: Record<string, unknown>): CallToolResult;
//# sourceMappingURL=results.d.ts.map