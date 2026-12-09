/**
 * Log mínimo da casa: só o nome da tool e o status.
 *
 * Argumentos nunca vão para o log — a regra vale para tudo que passa
 * pelas tools. Escreve em `stderr` porque `stdout` é o fio do
 * transporte stdio.
 */
export declare function logTool(tool: string, status: "ok" | "erro"): void;
//# sourceMappingURL=log.d.ts.map