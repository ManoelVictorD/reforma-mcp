import type { CallToolResult } from "@modelcontextprotocol/server";

/**
 * Teto de resposta (M3): nenhuma tool devolve mais que 256 KB. Os dados
 * são estáticos e pequenos por desenho; se um dia uma resposta passar
 * do teto, é erro de programação — e o erro não vaza detalhe interno.
 */
export const MAX_RESPONSE_BYTES = 256 * 1024;

/**
 * Erro de uma tool: o erro vira um resultado estruturado
 * `{erro, detalhe}` com `isError: true`, como manda o contrato.
 * A mensagem para o chamador é genérica e nunca contém stack trace,
 * caminho de arquivo ou detalhe interno (A8).
 */
export function errorResult(erro: string, detalhe: string): CallToolResult {
  return {
    content: [
      {
        type: "text",
        text: JSON.stringify({ erro, detalhe }, null, 2),
      },
    ],
    isError: true,
  };
}

/**
 * Resultado de sucesso: o mesmo dado vai em texto (para qualquer
 * cliente) e em `structuredContent` (para clientes que leem o JSON
 * tipado, validado contra o `outputSchema` da tool).
 */
export function okResult(data: Record<string, unknown>): CallToolResult {
  const text = JSON.stringify(data, null, 2);
  if (Buffer.byteLength(text, "utf8") > MAX_RESPONSE_BYTES) {
    return errorResult(
      "resposta_muito_grande",
      "A resposta excedeu o teto permitido. Refine os filtros e tente de novo.",
    );
  }
  return {
    content: [
      {
        type: "text",
        text,
      },
    ],
    structuredContent: data,
  };
}
