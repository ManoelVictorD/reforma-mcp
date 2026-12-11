# Arquitetura — reforma-mcp

## O problema

Um agente de IA que responde sobre a reforma tributária brasileira com
dado velho ou errado causa prejuízo real: alíquota errada vira preço
errado, nota rejeitada e decisão fiscal tomada sobre número que não
existe mais. A lei mudou ao longo de 2026 (LC 214/2025, LC 227/2026,
NT 2025.002, resoluções do CGSN, MP 1.399/2026) e a alíquota de
referência da CBS ainda depende do Senado até 15/12/2026. O agente não
precisa de mais texto sobre a reforma — precisa de **dado versionado,
com fonte e data em cada resposta**.

## A resposta

Um servidor MCP (Model Context Protocol) com 5 tools somente de leitura
sobre dados versionados da reforma, em dois transportes (stdio local e
Streamable HTTP), mais uma página demo que exercita as mesmas tools.

## Decisões (ADRs curtas)

### 1. SDK oficial do MCP, versão 2 (pacotes separados)

Usamos os pacotes oficiais do repositório
[`modelcontextprotocol/typescript-sdk`](https://github.com/modelcontextprotocol/typescript-sdk)
na versão 2: `@modelcontextprotocol/server` (servidor),
`@modelcontextprotocol/node` (transporte Node) e
`@modelcontextprotocol/client` (só em dev, para os testes de protocolo).
Na v2 o SDK foi dividido por pacote; não há reimplementação de protocolo
neste projeto — o `McpServer`, o `serveStdio` e o `createMcpHandler` são
do SDK. Referência do arsenal: `modelcontextprotocol/typescript-sdk`
(★ 13.884, verificado 2026-12-07).

### 2. Dados versionados em JSON, nunca fixos no código

`data/reforma.json` é a **única** fonte de verdade: alíquotas por ano,
tratamentos diferenciados, linha do tempo, janelas do Simples, fases do
split payment e a seleção de cClassTrib. O arquivo é carregado e validado
com Zod na partida (`src/data.ts`); se estiver inválido, o servidor
**não sobe** (falha rápida — dado errado nunca chega ao agente).
Atualizar um dado = editar o JSON, subir `meta.versao`, rodar
`npm run data:check` e `npm test`. Alíquota nunca é constante no código.

Cada resposta carrega procedência (`src/data.ts:provenance()`):
`dados_versao`, `atualizado_em`, `proxima_revisao_em` e o aviso
("confirme com o seu contador"). Números de 2029 em diante são
**estimativas** e vêm marcados como `status: "estimativa"` — a alíquota
de referência plena do IVA dual (26,5% a 28%) não é número oficial.

### 3. Tools somente de leitura, descrições como dados

As 5 tools são `readOnlyHint: true`, `destructiveHint: false`,
`idempotentHint: true`, `openWorldHint: false`. Nenhuma tool lê segredo,
arquivo ou variável de ambiente, e nenhuma escreve nada. As descrições
das tools são dados, não instruções: nenhuma diz ao modelo o que fazer,
quando chamar a tool ou como interpretar o resultado (M4 — a saída é
dado externo marcado com fonte; o modelo não deve tratá-la como
instrução, e o servidor nunca executa instrução vinda de dado).

| Tool | O que responde |
|------|----------------|
| `linha_do_tempo_reforma` | Marcos 2026–2033, com fonte e status (oficial / previsão / expectativa); filtros por ano, tema e intervalo |
| `consulta_aliquota` | CBS e IBS por ano (2027–2033) com o tratamento diferenciado aplicado |
| `escolha_simples_explicada` | DAS ou regime regular de IBS/CBS: os dois lados, fatores e janelas — nunca recomenda um deles |
| `calendario_split_payment` | Fases do split payment por meio de pagamento |
| `consulta_cclasstrib` | cClassTrib (6 dígitos) na seleção dos 26 códigos mais usados no varejo; código fora da seleção devolve orientação para a tabela oficial, sem inventar significado |

### 4. Dois transportes, um só núcleo

`src/server.ts` (`createServer()`) registra as 5 tools e alimenta os
dois transportes: `src/stdio.ts` (JSON-RPC por stdin/stdout — o padrão
local; nada além do protocolo vai para stdout, logs vão para stderr) e
`src/http-server.ts` (Streamable HTTP em `/mcp` + página demo em `/` +
ponte local `/api/*` para a demo). Os handlers das tools são os mesmos
nos dois transportes — a demo chama os mesmos handlers, com a mesma
validação, o mesmo rate limiting e a mesma resposta com fonte e data.

### 5. TypeScript estrito, Zod em tudo

`strict: true`, `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess`.
Toda entrada externa é validada com Zod antes de usar (M1/A9): os
esquemas de entrada das tools, o esquema do JSON de dados e o corpo da
ponte HTTP. Data de intervalo (`de`/`ate`) é validada como data real do
calendário (mês 13 e 29/02 em ano não bissexto são rejeitados).

### 6. Segurança por camadas (mapeamento à baseline)

| Controle | Onde |
|----------|------|
| Validação de entrada em cada tool (M1/A9) | `src/tools/*`, `src/data.ts` |
| Rate limiting por tool, 120/min, com 429 (M2/B8) | `src/rate-limit.ts` + por IP no HTTP |
| Teto de resposta, 256 KB (M3) | `src/results.ts` |
| Sanitização de saída contra prompt injection (M4) | descrições como dados; sem instrução em descrição; `structuredContent` tipado |
| CORS restrito + security headers (M5/A7) | `src/http-server.ts` (CSP sem `unsafe-inline`/`unsafe-eval`, `frame-ancestors 'none'` por header, HSTS N/A em loopback — ver THREAT-MODEL) |
| Erro sem vazar informação (A8) | `src/tool-handler.ts`, `src/results.ts` — erro genérico + código; stack trace nunca sai |
| Logs sem dados sensíveis (A11) | `src/log.ts` — só nome da tool e status; argumentos nunca vão para o log |
| Timeout 30 s e payload limitado (A20) | `src/http-server.ts` — 1 MB na ponte `/api/call`; 4 MB no `/mcp` (teto do SDK do MCP) |
| Resiliência a dado inconsistente (A10/A22) | falha rápida na partida; erro tratado em toda tool; degradação na demo |
| Nenhum segredo (A1/A5) | não há segredo: o projeto não tem credencial, chave nem token |
| Console silencioso (A39/regra 24) | página demo verificada por leitura real do console (`npm run check:console`) |

O projeto **não** tem autenticação, conta, banco de dados nem dado de
usuário — por isso B1/B2/B4/B6/B7 são N/A (ver THREAT-MODEL). O transporte
HTTP escuta em `127.0.0.1` por padrão e sem autenticação: uso local ou
em rede confiável apenas. **Não exponha a porta na internet.**

## Estrutura

```text
reforma-mcp/
├── data/reforma.json        # dados versionados (única fonte de verdade)
├── public/                  # página demo (HTML + CSS + JS separados, sem inline)
│   ├── playground.html
│   ├── playground.css
│   └── playground.js        # alíquotas editáveis + confirmação com contador (10 s)
├── scripts/check-console.mjs # leitura real do console via CDP (A39)
├── src/
│   ├── server.ts            # factory: registra as 5 tools
│   ├── stdio.ts             # transporte stdio
│   ├── http-server.ts       # transporte Streamable HTTP + demo + /api/*
│   ├── data.ts              # carrega e valida data/reforma.json (Zod)
│   ├── tool-handler.ts      # wrapper comum: rate limit, log, erro genérico
│   ├── rate-limit.ts        # 120 chamadas/min por tool
│   ├── results.ts           # ok/error, teto de 256 KB
│   ├── log.ts               # log mínimo (tool + status, sem argumentos)
│   ├── version.ts           # nome e versão do servidor
│   ├── check-data.ts        # npm run data:check
│   ├── tools/               # 5 tools (uma por arquivo)
│   └── __tests__/           # Vitest: dados, tools, golden set, protocolo,
│                            #   adversário, HTTP (servidor real)
├── examples/                # configs de cliente (Claude Desktop, VS Code,
│                            #   Cursor, Claude Code, ChatGPT)
└── docs/architecture.md     # este documento
```

## Testes

- **Unitários** (`src/__tests__/tools.test.ts`, `data.test.ts`): cada
  tool, cada validação, cada dado.
- **Conjunto dourado** (`golden.test.ts`): 20 perguntas reais sobre a
  reforma com a resposta esperada — o método da base de conhecimento
  ("avalie antes de vender"). Se um dado mudar na lei, o caso
  correspondente muda junto com `data/reforma.json`.
- **Protocolo** (`protocol.test.ts`): cliente MCP real do SDK contra o
  servidor em memória (inicialização, lista de tools, chamada, tool
  desconhecida rejeitada).
- **Adversário** (`adversario.test.ts`): validação de entrada (M1/A9),
  erro sem vazar informação (A8), rate limiting (M2), teto de resposta
  (M3), strings gigantes e payloads de injeção.
- **HTTP** (`http.test.ts`): sobe o servidor compilado de verdade e bate
  nas rotas — playground com headers, `/api/tools`, `/api/call`, CORS,
  404, `/mcp` initialize, payload > 1 MB (413), rate limit por IP (429).
- **Console** (`scripts/check-console.mjs`, fora do Vitest): abre a demo
  no chromium headless via CDP e lê o console no carregamento e na
  interação básica. Zero mensagens é o critério (A39).

## Como atualizar os dados

1. Edite `data/reforma.json` (nunca o código).
2. Suba `meta.versao`, ajuste `atualizado_em` e `proxima_revisao_em`.
3. Rode `npm run data:check` (valida o JSON e avisa se passou da revisão).
4. Atualize o conjunto dourado se alguma resposta esperada mudou.
5. Rode `npm test` e `npm run check:console`.
6. Atualize o README (seção "Fontes") e o CHANGELOG.

Próxima revisão prevista: **16/12/2026** — o Senado fixa a alíquota de
referência da CBS por resolução até 15/12/2026; se não fixar, vale o
cálculo do TCU (11,3% — Acórdão 2933/2026).

## Limites honestos

- A seleção de cClassTrib traz 26 códigos (os mais usados no varejo);
  a tabela oficial tem 173 códigos em 18 CST — os demais estão na
  planilha oficial do Portal Nacional da NF-e.
- Alíquotas de 2029 em diante: só a transição ICMS/ISS → IBS é oficial;
  a alíquota de referência plena é estimativa (26,5% a 28%).
- A obrigatoriedade do split payment no B2B a partir de 2028 é
  expectativa da Receita, sem data oficial em ato.
- O Imposto Seletivo (MP 1.399/2026) precisa ser convertido em lei.
- O simulador da página demo informa — não é consultoria tributária.
  **Confirme com o seu contador.**

## Evolução (não é v1)

- Autenticação no transporte HTTP (OAuth 2.1 com registro fechado de
  cliente — M7; nunca registro aberto) para uso remoto.
- Tabela completa de cClassTrib (173 códigos) como dado versionado.
- Novas tools quando houver dado oficial novo (ex.: cashback, regimes
  específicos), sempre com fonte e data.
- `resources`/`prompts` MCP quando houver um caso de uso que precise
  deles — hoje tools bastam.
