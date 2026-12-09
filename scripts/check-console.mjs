#!/usr/bin/env node
/**
 * Verificação do console do navegador da página demo (regra 24 / A39).
 *
 * Sobe o servidor HTTP compilado, abre a página demo no
 * chromium_headless_shell (o mesmo binário do cache do Playwright) via
 * Chrome DevTools Protocol — sem depender do pacote `playwright` — e
 * lê TODAS as mensagens do console (erro, warning, info, log) no
 * carregamento e na interação básica (consultar alíquota, ver o
 * calendário do split payment). Qualquer mensagem é falha: o processo
 * sai com código 1 e registra só a contagem — o texto das mensagens vem
 * da página e nunca vai para o log nem para arquivo (injeção de log).
 *
 * Uso: `npm run check:console` (depois de `npm run build`).
 * Variáveis: PORT (padrão 3198), CHROME_BIN (caminho do headless shell).
 */
import { spawn } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { get } from "node:http";
import { homedir } from "node:os";
import { join } from "node:path";

const PORT = Number(process.env.PORT ?? 3198);
const BASE = `http://127.0.0.1:${PORT}`;
const DEBUG_PORT = 9222;

/** Localiza o headless shell (ou o chromium completo) no cache do
 * Playwright, qualquer revisão — o CI instala a revisão dele. */
function encontraChrome() {
  if (process.env.CHROME_BIN !== undefined && process.env.CHROME_BIN !== "") {
    return process.env.CHROME_BIN;
  }
  const cache = join(homedir(), ".cache/ms-playwright");
  if (!existsSync(cache)) return undefined;
  for (const entrada of readdirSync(cache)) {
    const candidatos = [
      join(cache, entrada, "chrome-headless-shell-linux64/chrome-headless-shell"),
      join(cache, entrada, "chrome-linux/headless_shell"),
      join(cache, entrada, "chrome-linux/chrome"),
    ];
    for (const c of candidatos) {
      if (existsSync(c)) return c;
    }
  }
  return undefined;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function esperaSaude() {
  const limite = Date.now() + 15_000;
  for (;;) {
    try {
      const res = await fetch(`${BASE}/health`);
      if (res.ok) return;
    } catch {
      // servidor ainda subindo
    }
    if (Date.now() > limite) throw new Error("servidor HTTP não subiu a tempo");
    await sleep(200);
  }
}

/** Busca a lista de alvos do Chrome DevTools Protocol via `node:http`
 * com host/porta/caminho estruturados (sem URL em texto): o endpoint
 * CDP é loopback-only (127.0.0.1) e não oferece TLS — A6 permite
 * http://127.0.0.1; nunca é URL externa. */
function buscaJsonLista() {
  return new Promise((resolve, reject) => {
    const req = get(
      { host: "127.0.0.1", port: DEBUG_PORT, path: "/json/list" },
      (res) => {
        let corpo = "";
        res.on("data", (parte) => {
          corpo += parte;
        });
        res.on("end", () => {
          if (res.statusCode !== 200) {
            reject(new Error(`DevTools respondeu status ${String(res.statusCode)}`));
            return;
          }
          try {
            resolve(JSON.parse(corpo));
          } catch (err) {
            reject(err);
          }
        });
      },
    );
    req.on("error", reject);
  });
}

async function esperaJsonLista(chrome) {
  const limite = Date.now() + 15_000;
  for (;;) {
    if (chrome.exitCode !== null) {
      throw new Error(
        `o navegador saiu antes de responder (código ${String(chrome.exitCode)})`,
      );
    }
    try {
      return await buscaJsonLista();
    } catch {
      // navegador ainda subindo
    }
    if (Date.now() > limite) throw new Error("DevTools do navegador não respondeu a tempo");
    await sleep(200);
  }
}

async function main() {
  const chromeBin = encontraChrome();
  if (chromeBin === undefined) {
    console.error("[check-console] chrome-headless-shell não encontrado em ~/.cache/ms-playwright.");
    process.exitCode = 2;
    return;
  }

  const servidor = spawn("node", ["dist/http-server.js"], {
    cwd: process.cwd(),
    env: { ...process.env, PORT: String(PORT), HOST: "127.0.0.1" },
    stdio: "ignore",
  });
  let chrome = null;
  const mensagens = [];
  try {
    await esperaSaude();

    chrome = spawn(
      chromeBin,
      [
        "--headless",
        "--no-sandbox",
        "--disable-gpu",
        `--remote-debugging-port=${DEBUG_PORT}`,
        "--user-data-dir=" +
          join(homedir(), ".cache", "reforma-mcp-console-check"),
        "about:blank",
      ],
      { stdio: "ignore" },
    );

    const alvos = await esperaJsonLista(chrome);
    const pagina = alvos.find((t) => t.type === "page");
    if (pagina === undefined || pagina.webSocketDebuggerUrl === undefined) {
      throw new Error("nenhuma aba de página encontrada no DevTools");
    }

    const ws = new WebSocket(pagina.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      ws.addEventListener("open", resolve, { once: true });
      ws.addEventListener("error", reject, { once: true });
    });

    let id = 0;
    const pendentes = new Map();
    ws.addEventListener("message", (evento) => {
      const msg = JSON.parse(String(evento.data));
      if (msg.id !== undefined && pendentes.has(msg.id)) {
        const { resolve, reject } = pendentes.get(msg.id);
        pendentes.delete(msg.id);
        if (msg.error !== undefined) reject(new Error(msg.error.message));
        else resolve(msg.result);
        return;
      }
      if (msg.method === "Runtime.consoleAPICalled") {
        const texto = msg.params.args
          .map((a) => a.value ?? a.description ?? a.type)
          .join(" ");
        mensagens.push(`console.${msg.params.type}: ${texto}`);
      }
      if (msg.method === "Runtime.exceptionThrown") {
        const detalhe = msg.params.exceptionDetails;
        mensagens.push(
          `exceção: ${detalhe.exception?.description ?? detalhe.text ?? "sem detalhe"}`,
        );
      }
      if (msg.method === "Log.entryAdded") {
        const entrada = msg.params.entry;
        mensagens.push(`log.${entrada.level}: ${entrada.text} (${entrada.url ?? ""})`);
      }
    });

    const envia = (method, params = {}) =>
      new Promise((resolve, reject) => {
        const ident = ++id;
        pendentes.set(ident, { resolve, reject });
        ws.send(JSON.stringify({ id: ident, method, params }));
      });

    await envia("Runtime.enable");
    await envia("Log.enable");
    await envia("Page.enable");
    await envia("Page.navigate", { url: `${BASE}/` });
    await sleep(4000);

    // Interação básica: consultar a alíquota oficial e o calendário.
    await envia("Runtime.evaluate", {
      expression:
        "document.getElementById('botao-consultar').click();" +
        "document.getElementById('form-split').dispatchEvent(new Event('submit', {bubbles: true, cancelable: true}));" +
        "document.getElementById('form-simples').dispatchEvent(new Event('submit', {bubbles: true, cancelable: true}));",
    });
    await sleep(3000);

    ws.close();
  } finally {
    if (chrome !== null) chrome.kill("SIGTERM");
    servidor.kill("SIGTERM");
  }

  if (mensagens.length === 0) {
    console.error("[check-console] console totalmente silencioso (0 mensagens).");
  } else {
    // O texto das mensagens NÃO vai para o log nem para arquivo: ele vem da
    // página e pode conter quebra de linha (injeção de log — CodeQL
    // js/log-injection) e o caminho do tmpdir é dado de ambiente (o
    // CodeQL sinaliza writeFileSync em tmpdir como js/insecure-temporary-file
    // e js/http-to-file-access). No log fica só a contagem — valor numérico,
    // sem dado da página. Quem depura roda o script localmente e lê o
    // console do navegador diretamente.
    console.error(`[check-console] FALHA: ${mensagens.length} mensagem(ns) no console.`);
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(`[check-console] erro: ${err instanceof Error ? err.message : "erro desconhecido"}`);
  process.exitCode = 2;
});
