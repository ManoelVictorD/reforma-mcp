/**
 * Rate limiting por tool (M2): 120 chamadas por minuto por tool.
 *
 * O limite vale para os dois transportes (stdio e HTTP) porque ele vive
 * no wrapper dos handlers, não no transporte. O limite por IP no HTTP
 * é uma camada a mais (`src/http-server.ts`) — aqui é o teto global do
 * processo. `resetRateLimits` existe só para os testes.
 *
 * A janela é deslizante em memória: sem persistência, sem dado de
 * usuário, nada sai do processo.
 */
const WINDOW_MS = 60_000;
const MAX_CALLS_PER_WINDOW = 120;
const calls = new Map();
export function checkRateLimit(tool) {
    const now = Date.now();
    const timestamps = calls.get(tool) ?? [];
    const recent = timestamps.filter((t) => now - t < WINDOW_MS);
    if (recent.length >= MAX_CALLS_PER_WINDOW) {
        calls.set(tool, recent);
        return false;
    }
    recent.push(now);
    calls.set(tool, recent);
    return true;
}
export function resetRateLimits() {
    calls.clear();
}
//# sourceMappingURL=rate-limit.js.map