import { describe, expect, it, beforeAll, afterAll } from "vitest";
import { spawn, type ChildProcess } from "node:child_process";

const PORT = 3199;
const BASE = `http://127.0.0.1:${String(PORT)}`;

/**
 * Teste de integração do transporte HTTP: sobe o servidor compilado
 * (`dist/http-server.js`) como processo-filho e bate nas rotas reais —
 * playground, ponte /api/*, /health, /mcp, CORS, payload e rate limit.
 */
describe("transporte HTTP (servidor real)", () => {
  let proc: ChildProcess;

  beforeAll(async () => {
    proc = spawn(
      "node",
      ["dist/http-server.js"],
      {
        cwd: process.cwd(),
        env: { ...process.env, PORT: String(PORT), HOST: "127.0.0.1" },
        stdio: "ignore",
      },
    );
    const limite = Date.now() + 15_000;
    for (;;) {
      try {
        const res = await fetch(`${BASE}/health`);
        if (res.ok) break;
      } catch {
        // servidor ainda subindo
      }
      if (Date.now() > limite) {
        throw new Error("servidor HTTP não subiu a tempo");
      }
      await new Promise((r) => setTimeout(r, 200));
    }
  }, 20_000);

  afterAll(() => {
    proc.kill("SIGTERM");
  });

  it("/health responde ok com nome e versão", async () => {
    const res = await fetch(`${BASE}/health`);
    expect(res.status).toBe(200);
    const json = (await res.json()) as Record<string, unknown>;
    expect(json.ok).toBe(true);
    expect(json.name).toBe("reforma-mcp");
    expect(json.version).toBe("1.0.0");
  });

  it("/ serve o playground com os headers de segurança (A7)", async () => {
    const res = await fetch(`${BASE}/`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toMatch(/text\/html/);
    const csp = res.headers.get("content-security-policy") ?? "";
    expect(csp).toMatch(/default-src 'self'/);
    expect(csp).not.toMatch(/unsafe-inline/);
    expect(csp).not.toMatch(/unsafe-eval/);
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(res.headers.get("x-frame-options")).toBe("DENY");
    expect(res.headers.get("referrer-policy")).toBe("no-referrer");
    expect(res.headers.get("permissions-policy")).toMatch(/camera=\(\)/);
    const html = await res.text();
    expect(html).toMatch(/Reforma Tributária/);
    expect(html).toMatch(/confirme com o seu contador/i);
    // Sem <script> embutido (inline): o único script é o externo /playground.js.
    // A regex é case-insensitive para não deixar passar <SCRIPT> — achado
    // CodeQL js/bad-tag-filter (a forma com src= é legítima e fica fora).
    expect(html).not.toMatch(/<script\s*>/i);
  });

  it("/api/tools lista as 5 tools com JSON Schema de entrada", async () => {
    const res = await fetch(`${BASE}/api/tools`);
    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      tools: { name: string; inputSchema: Record<string, unknown> }[];
    };
    expect(json.tools.map((t) => t.name).sort()).toEqual([
      "calendario_split_payment",
      "consulta_aliquota",
      "consulta_cclasstrib",
      "escolha_simples_explicada",
      "linha_do_tempo_reforma",
    ]);
    const aliquota = json.tools.find((t) => t.name === "consulta_aliquota");
    expect(aliquota?.inputSchema.properties).toHaveProperty("ano");
  });

  it("/api/call executa a tool e devolve fonte e data", async () => {
    const res = await fetch(`${BASE}/api/call`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        tool: "consulta_aliquota",
        arguments: { ano: 2027 },
      }),
    });
    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      isError: boolean;
      result: Record<string, unknown>;
    };
    expect(json.isError).toBe(false);
    expect(json.result.cbs_pct).toBe(11.2);
    expect(json.result.dados_versao).toBe("1.0.0");
    expect(String(json.result.aviso)).toMatch(/contador/);
  });

  it("/api/call rejeita tool desconhecida e argumentos inválidos", async () => {
    const r1 = await fetch(`${BASE}/api/call`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ tool: "nao_existe", arguments: {} }),
    });
    expect(r1.status).toBe(400);
    const r2 = await fetch(`${BASE}/api/call`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        tool: "consulta_aliquota",
        arguments: { ano: 2026 },
      }),
    });
    expect(r2.status).toBe(400);
    const r3 = await fetch(`${BASE}/api/call`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{json invalido",
    });
    expect(r3.status).toBe(400);
  });

  it("origem não-local é barrada com 403 (M5)", async () => {
    const res = await fetch(`${BASE}/api/tools`, {
      headers: { Origin: "https://site-malicioso.example" },
    });
    expect(res.status).toBe(403);
  });

  it("rota desconhecida é 404 com erro genérico", async () => {
    const res = await fetch(`${BASE}/nao-existe`);
    expect(res.status).toBe(404);
    const json = (await res.json()) as Record<string, unknown>;
    expect(json.erro).toBe("rota_nao_encontrada");
  });

  it("/mcp aceita initialize via Streamable HTTP", async () => {
    const res = await fetch(`${BASE}/mcp`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: {
          protocolVersion: "2025-06-18",
          capabilities: {},
          clientInfo: { name: "teste-http", version: "1.0.0" },
        },
      }),
    });
    expect(res.status).toBe(200);
    const texto = await res.text();
    expect(texto).toMatch(/reforma-mcp/);
  });

  it("payload acima de 1 MB é barrado com 413 (A20)", async () => {
    const res = await fetch(`${BASE}/api/call`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        tool: "linha_do_tempo_reforma",
        arguments: { tema: "x".repeat(2 * 1024 * 1024) },
      }),
    });
    expect(res.status).toBe(413);
  });

  it("corpo chunked acima de 4 MB no /mcp é barrado com 413 (A20)", async () => {
    // O corpo do /mcp é lido pelo SDK, que impõe o próprio teto de 4 MB;
    // o Content-Length declarado acima de 1 MB já é barrado antes.
    // Aqui o corpo vai em chunked (sem Content-Length) e passa de 4 MB.
    // Tem que rodar ANTES do teste de rate limit do /mcp abaixo: cada
    // POST aqui consome o mesmo teto de 120/min por IP.
    const { request } = await import("node:http");
    const grande = JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: {
        protocolVersion: "2025-06-18",
        capabilities: {},
        clientInfo: { name: "x".repeat(5 * 1024 * 1024), version: "1.0.0" },
      },
    });
    const status: number = await new Promise((resolve, reject) => {
      const req = request(
        `${BASE}/mcp`,
        {
          method: "POST",
          headers: {
            "content-type": "application/json",
            accept: "application/json, text/event-stream",
          },
        },
        (res) => {
          res.resume();
          res.on("end", () => {
            resolve(res.statusCode ?? 0);
          });
        },
      );
      req.on("error", reject);
      const passo = 65536;
      for (let i = 0; i < grande.length; i += passo) {
        req.write(grande.slice(i, i + passo));
      }
      req.end();
    });
    expect(status).toBe(413);
  }, 60_000);

  it("rate limit por IP no /mcp: a 121ª requisição é 429 (M2)", async () => {
    // Antes da correção, initialize/list/ping do MCP não passavam por
    // nenhum teto por IP: 150 initializes em 0,4 s voltavam todos 200
    // (teste adversário A21, 11/12/2026). GET volta 405 do SDK nas
    // primeiras; a 121ª tem que ser 429 do nosso limite.
    let ultimo = 0;
    let vistos405 = 0;
    for (let i = 0; i < 121; i++) {
      const res = await fetch(`${BASE}/mcp`);
      ultimo = res.status;
      if (res.status === 405) vistos405++;
      await res.text().catch(() => {
        /* corpo descartado */
      });
    }
    expect(vistos405).toBeGreaterThan(0);
    expect(ultimo).toBe(429);
  }, 60_000);
});
