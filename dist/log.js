/**
 * Log mínimo da casa: só o nome da tool e o status.
 *
 * Argumentos nunca vão para o log — a regra vale para tudo que passa
 * pelas tools. Escreve em `stderr` porque `stdout` é o fio do
 * transporte stdio.
 */
export function logTool(tool, status) {
    console.error(`[reforma-mcp] tool=${tool} status=${status}`);
}
//# sourceMappingURL=log.js.map