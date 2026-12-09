import { describe, expect, it, beforeEach, afterEach } from "vitest";
import { Client } from "@modelcontextprotocol/client";
import { InMemoryTransport } from "@modelcontextprotocol/server";
import { createServer } from "../server.js";
import { resetRateLimits } from "../rate-limit.js";
import { resultJson } from "./helpers.js";

/**
 * Teste de protocolo: cliente e servidor MCP reais conversando pelo
 * transporte em memória do SDK v2 — o mesmo caminho que o Inspector
 * e os clientes MCP percorrem (tools/list + tools/call).
 */
describe("protocolo MCP (cliente ↔ servidor, em memória)", () => {
  let client: Client;
  let server: ReturnType<typeof createServer>;

  beforeEach(async () => {
    resetRateLimits();
    const [clientTransport, serverTransport] =
      InMemoryTransport.createLinkedPair();
    server = createServer();
    await server.connect(serverTransport);
    client = new Client(
      { name: "reforma-mcp-test-client", version: "1.0.0" },
      { capabilities: {} },
    );
    await client.connect(clientTransport);
  });

  afterEach(async () => {
    await client.close();
    await server.close();
  });

  it("tools/list mostra as 5 tools, todas somente leitura", async () => {
    const { tools } = await client.listTools();
    expect(tools.map((t) => t.name).sort()).toEqual([
      "calendario_split_payment",
      "consulta_aliquota",
      "consulta_cclasstrib",
      "escolha_simples_explicada",
      "linha_do_tempo_reforma",
    ]);
    for (const tool of tools) {
      expect(tool.annotations?.readOnlyHint).toBe(true);
      expect(tool.annotations?.destructiveHint).toBe(false);
      expect(tool.description).toBeTruthy();
    }
  });

  it("cada tool responde com fonte e data", async () => {
    const chamadas: [string, Record<string, unknown>][] = [
      ["linha_do_tempo_reforma", { ano: 2027 }],
      ["consulta_aliquota", { ano: 2027 }],
      ["escolha_simples_explicada", {}],
      ["calendario_split_payment", {}],
      ["consulta_cclasstrib", { codigo: "000001" }],
    ];
    for (const [name, args] of chamadas) {
      const result = await client.callTool({ name, arguments: args });
      expect(result.isError).toBeFalsy();
      const json = resultJson(result);
      expect(json.dados_versao).toBe("1.0.0");
      expect(json.atualizado_em).toBe("2026-12-07");
      expect(String(json.aviso)).toMatch(/contador/);
      expect(json.fonte).toBeTruthy();
    }
  });

  it("structuredContent da aliquota bate com o outputSchema", async () => {
    const result = await client.callTool({
      name: "consulta_aliquota",
      arguments: { ano: 2027, tratamento: "reducao_60" },
    });
    expect(result.isError).toBeFalsy();
    const structured = result.structuredContent as
      | Record<string, unknown>
      | undefined;
    expect(structured).toBeDefined();
    expect(structured?.cbs_efetiva_pct).toBe(4.48);
    expect(structured?.total_efetivo_pct).toBe(4.52);
  });

  it("código não catalogado vira erro estruturado, não exceção", async () => {
    const result = await client.callTool({
      name: "consulta_cclasstrib",
      arguments: { codigo: "000002" },
    });
    expect(result.isError).toBe(true);
    expect(resultJson(result).erro).toBe("codigo_nao_catalogado");
  });

  it("argumento inválido (ano 2026 na aliquota) é rejeitado pelo SDK", async () => {
    const result = await client.callTool({
      name: "consulta_aliquota",
      arguments: { ano: 2026 },
    });
    expect(result.isError).toBe(true);
  });

  it("tool desconhecida é rejeitada", async () => {
    // No SDK v2, chamar uma tool inexistente rejeita a promise com
    // ProtocolError ("Tool ... not found") — não devolve isError.
    await expect(
      client.callTool({
        name: "calcula_imposto_da_empresa",
        arguments: {},
      }),
    ).rejects.toThrow(/not found/i);
  });
});
