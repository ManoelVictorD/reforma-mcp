import type { CallToolResult } from "@modelcontextprotocol/server";
import { checkRateLimit } from "./rate-limit.js";
import { logTool } from "./log.js";
import { errorResult, okResult } from "./results.js";

/**
 * Erro esperado de uma tool (ex.: código não catalogado, ano sem dado).
 * O `codigo` e o `detalhe` são seguros para expor ao chamador: nunca
 * contêm stack trace, caminho interno ou dado sensível (A8).
 */
export class ToolError extends Error {
  readonly codigo: string;

  constructor(codigo: string, detalhe: string) {
    super(detalhe);
    this.codigo = codigo;
  }
}

/**
 * Wrapper comum de todas as tools: rate limiting (M2), log sem
 * argumentos (A11) e erro sem vazar informação (A8). Erro inesperado
 * vira `erro_interno` genérico; erro esperado (`ToolError`) mantém o
 * código e o detalhe que o mantenedor escreveu.
 */
export async function runTool(
  tool: string,
  fn: () => Promise<Record<string, unknown>> | Record<string, unknown>,
): Promise<CallToolResult> {
  if (!checkRateLimit(tool)) {
    logTool(tool, "erro");
    return errorResult(
      "limite_excedido",
      "Muitas chamadas a esta tool em pouco tempo. Aguarde um minuto e tente de novo.",
    );
  }
  try {
    const result = await fn();
    logTool(tool, "ok");
    return okResult(result);
  } catch (error) {
    logTool(tool, "erro");
    if (error instanceof ToolError) {
      return errorResult(error.codigo, error.message);
    }
    return errorResult(
      "erro_interno",
      "Não foi possível responder agora. Tente de novo em instantes.",
    );
  }
}
