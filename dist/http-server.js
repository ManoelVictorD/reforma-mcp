#!/usr/bin/env node
import { createServer as createHttpServer } from "node:http";
import { readFileSync } from "node:fs";
import { createMcpHandler } from "@modelcontextprotocol/server";
import { toNodeHandler, } from "@modelcontextprotocol/node";
import { z } from "zod";
import { createServer } from "./server.js";
import { SERVER_NAME, VERSION } from "./version.js";
import { loadData } from "./data.js";
import { linhaDoTempoHandler, linhaDoTempoInputSchema, } from "./tools/linha-do-tempo.js";
import { consultaAliquotaHandler, aliquotaInputSchema, } from "./tools/aliquota.js";
import { escolhaSimplesHandler, simplesInputSchema, } from "./tools/simples.js";
import { calendarioSplitPaymentHandler, splitPaymentInputSchema, } from "./tools/split-payment.js";
import { consultaCclassTribHandler, cclassTribInputSchema, } from "./tools/cclasstrib.js";
/**
 * Transporte Streamable HTTP (remoto, `/mcp`) + playground (`/`) +
 * ponte local de testes (`/api/*`).
 *
 * ATENÇÃO — uso local ou rede confiável apenas. Sem auth, qualquer um
 * que alcance a porta pode chamar as 5 tools (que são só leitura de
 * dados públicos de referência, mas o acesso irrestrito não deve ser
 * exposto na internet). Por isso o servidor escuta em 127.0.0.1 por
 * padrão; para ouvir em outra interface, defina HOST explicitamente.
 * Auth é uma evolução documentada (ver docs/architecture.md).
 *
 * Controles deste servidor (baseline, seção MCP):
 * - M5: CORS restrito — só origem local (localhost/127.0.0.1) ou
 *   ausência de Origin (curl, mesmo host); outra origem → 403.
 * - A7: security headers em TODA resposta (CSP restritiva, sem
 *   `unsafe-inline`/`unsafe-eval`; o playground usa CSS/JS em arquivos
 *   separados, nunca inline). HSTS é N/A aqui: o servidor é HTTP em
 *   loopback, sem TLS — registrado no THREAT-MODEL.
 * - M2: rate limiting por IP (120/min) e por tool (120/min) com 429 +
 *   Retry-After. O limite por IP vale para TODAS as rotas que aceitam
 *   POST: `/api/call` e `/mcp` (o limite por tool só alcança chamadas de
 *   tool — initialize/list/ping do MCP passavam sem teto por IP até a
 *   correção de 11/12/2026, ver THREAT-MODEL).
 * - A20: timeout de 30 s e limite de payload de 1 MB (413 acima disso)
 *   na ponte `/api/call`. No `/mcp` o corpo é lido pelo SDK do MCP, que
 *   impõe o próprio teto de 4 MB (413 acima disso); o `Content-Length`
 *   declarado acima de 1 MB é barrado aqui antes, sem ler o corpo.
 * - A8: erro sem vazar informação — respostas de erro são genéricas.
 *
 * A ponte `/api/call` existe só para o playground: ela chama os MESMOS
 * handlers das tools MCP (mesma validação, mesmo rate limiting, mesma
 * resposta com fonte e data). Não é uma API pública — é local, e o
 * caminho canônico continua sendo o protocolo MCP em `/mcp`.
 */
const PORT = Number(process.env.PORT ?? 3000);
const HOST = process.env.HOST ?? "127.0.0.1";
if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535)
    throw new Error("PORT inválida");
if (!/^[A-Za-z0-9.:_-]+$/.test(HOST))
    throw new Error("HOST inválido");
if (HOST !== "127.0.0.1" && HOST !== "localhost" && HOST !== "::1")
    console.error("[reforma-mcp] AVISO: ouvindo fora de loopback sem autenticação — exponha só atrás de proxy autenticado.");
const MAX_BODY_BYTES = 1 * 1024 * 1024;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 120;
loadData();
const handler = createMcpHandler(() => createServer(), {
    onerror: (error) => {
        console.error(`[reforma-mcp] erro no handler HTTP: ${error.message}`);
    },
});
const nodeHandler = toNodeHandler(handler);
const PUBLIC_DIR = new URL("../public/", import.meta.url);
const STATIC_FILES = {
    "/": { file: "playground.html", contentType: "text/html; charset=utf-8" },
    "/playground.css": { file: "playground.css", contentType: "text/css" },
    "/elevacao-a11y.css": {
        file: "elevacao-a11y.css",
        contentType: "text/css",
    },
    "/playground.js": { file: "playground.js", contentType: "text/javascript" },
    "/favicon.svg": { file: "favicon.svg", contentType: "image/svg+xml" },
};
const TOOLS = [
    {
        name: "linha_do_tempo_reforma",
        title: "Linha do tempo da reforma tributária",
        description: "Linha do tempo da reforma tributária brasileira, de 2026 a 2033, com fonte e status em cada evento.",
        inputSchema: linhaDoTempoInputSchema,
        call: (args) => linhaDoTempoHandler(args),
    },
    {
        name: "consulta_aliquota",
        title: "Consulta de alíquota por ano",
        description: "Alíquota de CBS e IBS por ano (2027–2033), com o tratamento diferenciado aplicado.",
        inputSchema: aliquotaInputSchema,
        call: (args) => consultaAliquotaHandler(args),
    },
    {
        name: "escolha_simples_explicada",
        title: "Escolha do Simples Nacional explicada",
        description: "DAS ou regime regular de IBS/CBS: os dois lados, os fatores e as janelas. Não é recomendação.",
        inputSchema: simplesInputSchema,
        call: (args) => escolhaSimplesHandler(args),
    },
    {
        name: "calendario_split_payment",
        title: "Calendário do split payment",
        description: "Calendário do split payment: testes, pilotos por meio de pagamento e as fases de 2027.",
        inputSchema: splitPaymentInputSchema,
        call: (args) => calendarioSplitPaymentHandler(args),
    },
    {
        name: "consulta_cclasstrib",
        title: "Consulta de cClassTrib",
        description: "Consulta de cClassTrib (6 dígitos) na seleção dos 26 códigos mais usados no varejo.",
        inputSchema: cclassTribInputSchema,
        call: (args) => consultaCclassTribHandler(args),
    },
];
function setSecurityHeaders(res) {
    res.setHeader("Content-Security-Policy", "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=(), usb=(), accelerometer=(), gyroscope=()");
    res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
    res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
}
function sendJson(res, status, body) {
    setSecurityHeaders(res);
    res.writeHead(status, { "content-type": "application/json" });
    res.end(JSON.stringify(body));
}
/** Origem permitida: ausente (curl/mesmo host) ou localhost. */
function isAllowedOrigin(req) {
    const origin = req.headers.origin;
    if (origin === undefined)
        return true;
    try {
        const url = new URL(origin);
        return ((url.protocol === "http:" || url.protocol === "https:") &&
            (url.hostname === "localhost" || url.hostname === "127.0.0.1"));
    }
    catch {
        // Origem que nem URL valida e nao e permitida: recusar e o
        // desfecho seguro, sem servir resposta para origem ilegivel.
        return false;
    }
}
const ipCalls = new Map();
function checkIpRateLimit(ip, tool) {
    const key = `${ip}:${tool}`;
    const now = Date.now();
    // Poda: sem ela o mapa cresce sem teto (um IP novo por rajada vira uma
    // entrada para sempre). Só varre quando passa de 1000 chaves.
    if (ipCalls.size > 1000) {
        for (const [k, v] of ipCalls) {
            if (v.every((t) => now - t >= RATE_LIMIT_WINDOW_MS))
                ipCalls.delete(k);
        }
    }
    const timestamps = ipCalls.get(key) ?? [];
    const recent = timestamps.filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
    if (recent.length >= RATE_LIMIT_MAX) {
        ipCalls.set(key, recent);
        return false;
    }
    recent.push(now);
    ipCalls.set(key, recent);
    return true;
}
function readBody(req) {
    return new Promise((resolve, reject) => {
        const chunks = [];
        let size = 0;
        let encerrado = false;
        req.on("data", (chunk) => {
            // Depois do teto, os chunks são DESCARTADOS, não acumulados: sem
            // isso o array crescia sem limite até o 'end' e o teto de 1 MB não
            // valia nada contra um upload gigante. Não se pode dar
            // `req.destroy()` aqui: ele mata o socket inteiro e a resposta
            // 413 nunca chega ao cliente (o teste de payload vira ECONNRESET).
            if (encerrado)
                return;
            size += chunk.length;
            if (size > MAX_BODY_BYTES) {
                encerrado = true;
                chunks.length = 0;
                reject(new Error("payload_muito_grande"));
                return;
            }
            chunks.push(chunk);
        });
        req.on("end", () => {
            if (!encerrado)
                resolve(Buffer.concat(chunks).toString("utf8"));
        });
        req.on("error", () => {
            if (!encerrado) {
                encerrado = true;
                reject(new Error("erro_leitura"));
            }
        });
    });
}
const callBodySchema = z.object({
    tool: z.string().min(1).max(64),
    arguments: z.record(z.string(), z.unknown()).optional(),
});
const metricasHttp = { requisicoes: 0, erros5xx: 0 }; // ESP-20
const server = createHttpServer((req, res) => {
    metricasHttp.requisicoes += 1;
    const rid = req.headers["x-request-id"];
    res.setHeader("x-request-id", typeof rid === "string" && /^[A-Za-z0-9-]{1,64}$/.test(rid) ? rid : Math.random().toString(36).slice(2, 10));
    res.on("finish", () => { if (res.statusCode >= 500)
        metricasHttp.erros5xx += 1; });
    void (async () => {
        try {
            const url = new URL(req.url ?? "/", `http://${req.headers.host ?? "127.0.0.1"}`);
            const hostHdr = (req.headers.host ?? "").toLowerCase();
            const hostName = hostHdr.startsWith("[") ? hostHdr.slice(0, hostHdr.indexOf("]") + 1) : hostHdr.split(":")[0];
            if (hostName !== "127.0.0.1" && hostName !== "localhost" && hostName !== "[::1]" && hostName !== HOST.toLowerCase()) {
                sendJson(res, 403, { erro: "host_nao_permitido" });
                return;
            }
            if (!isAllowedOrigin(req)) {
                sendJson(res, 403, { erro: "origem_nao_permitida" });
                return;
            }
            if (url.pathname === "/mcp") {
                // Rate limit por IP (M2): sem ele, initialize/list/ping do MCP
                // não passavam por nenhum teto por IP — o limite por tool só
                // alcança chamadas de tool. 150 initializes em 0,4 s passavam
                // todos com 200 (teste adversário A21, 11/12/2026).
                const ip = req.socket.remoteAddress ?? "desconhecido";
                if (!checkIpRateLimit(ip, "/mcp")) {
                    setSecurityHeaders(res);
                    res.writeHead(429, {
                        "content-type": "application/json",
                        "Retry-After": "60",
                    });
                    res.end(JSON.stringify({ erro: "limite_excedido" }));
                    return;
                }
                const contentLength = Number(req.headers["content-length"] ?? 0);
                if (contentLength > MAX_BODY_BYTES) {
                    sendJson(res, 413, { erro: "payload_muito_grande" });
                    return;
                }
                // O handler do SDK define os próprios headers da resposta MCP;
                // os headers de segurança do servidor são somados antes.
                setSecurityHeaders(res);
                void nodeHandler(req, res);
                return;
            }
            if (url.pathname === "/metrics" && req.method === "GET") {
                sendJson(res, 200, { ...metricasHttp, uptime_s: Math.round(process.uptime()) });
                return;
            }
            if (url.pathname === "/health" && req.method === "GET") {
                sendJson(res, 200, {
                    ok: true,
                    name: SERVER_NAME,
                    version: VERSION,
                });
                return;
            }
            const staticFile = STATIC_FILES[url.pathname];
            if (staticFile !== undefined && req.method === "GET") {
                setSecurityHeaders(res);
                res.writeHead(200, { "content-type": staticFile.contentType });
                res.end(readFileSync(new URL(staticFile.file, PUBLIC_DIR), "utf8"));
                return;
            }
            if (url.pathname === "/api/tools" && req.method === "GET") {
                sendJson(res, 200, {
                    tools: TOOLS.map((t) => ({
                        name: t.name,
                        title: t.title,
                        description: t.description,
                        inputSchema: z.toJSONSchema(t.inputSchema),
                    })),
                });
                return;
            }
            if (url.pathname === "/api/call" && req.method === "POST") {
                const ip = req.socket.remoteAddress ?? "desconhecido";
                // Rate limit ANTES de ler/interpretar o corpo (15/12).
                if (!checkIpRateLimit(ip, "/api/call")) {
                    setSecurityHeaders(res);
                    res.writeHead(429, { "content-type": "application/json", "Retry-After": "60" });
                    res.end(JSON.stringify({ erro: "limite_excedido" }));
                    return;
                }
                let bodyText;
                try {
                    bodyText = await readBody(req);
                }
                catch {
                    sendJson(res, 413, { erro: "payload_muito_grande" });
                    return;
                }
                let body;
                try {
                    body = JSON.parse(bodyText);
                }
                catch {
                    sendJson(res, 400, { erro: "corpo_invalido" });
                    return;
                }
                const parsed = callBodySchema.safeParse(body);
                if (!parsed.success) {
                    sendJson(res, 400, { erro: "corpo_invalido" });
                    return;
                }
                const tool = TOOLS.find((t) => t.name === parsed.data.tool);
                if (tool === undefined) {
                    sendJson(res, 400, { erro: "tool_desconhecida" });
                    return;
                }
                const argsParsed = tool.inputSchema.safeParse(parsed.data.arguments ?? {});
                if (!argsParsed.success) {
                    sendJson(res, 400, {
                        erro: "argumentos_invalidos",
                        detalhe: argsParsed.error.issues
                            .map((i) => `${i.path.join(".")}: ${i.message}`)
                            .join("; "),
                    });
                    return;
                }
                const result = await tool.call(argsParsed.data);
                const first = result.content[0];
                const text = first !== undefined && "text" in first ? first.text : "{}";
                sendJson(res, 200, {
                    isError: result.isError ?? false,
                    result: JSON.parse(text),
                });
                return;
            }
            sendJson(res, 404, { erro: "rota_nao_encontrada" });
        }
        catch {
            // A8: erro genérico para o chamador; o detalhe fica no stderr.
            console.error("[reforma-mcp] erro interno no servidor HTTP");
            if (!res.headersSent) {
                sendJson(res, 500, { erro: "erro_interno" });
            }
            else {
                res.end();
            }
        }
    })();
});
server.timeout = 30_000;
server.listen(PORT, HOST, () => {
    console.error(`[reforma-mcp] HTTP em ${HOST}:${String(PORT)}/mcp — playground em ${HOST}:${String(PORT)}/`);
});
//# sourceMappingURL=http-server.js.map