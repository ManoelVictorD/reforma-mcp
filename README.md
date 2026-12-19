# reforma-mcp

Servidor MCP com os dados versionados da reforma tributária brasileira — para que um agente de IA responda sobre a reforma com a fonte e a data certas, em vez de um número velho ou inventado.

> **Dados de referência, não consultoria tributária. Confirme com o seu contador** — em tela, em cada resposta de tool e neste README. Os simuladores informam; não dão consultoria tributária.

## Captura de tela

![Captura de tela da interface do projeto](tests/visual-regression/baseline.png)

## A dor

A reforma tributária muda a cada mês de 2026: LC 214/2025, LC 227/2026, NT 2025.002, resoluções do CGSN, MP 1.399/2026 — e a alíquota de referência da CBS ainda depende do Senado até 15/12/2026. Um agente de IA sem dado versionado responde com a alíquota de ontem como se fosse a de hoje. Este servidor resolve isso: **toda resposta carrega fonte, data, versão dos dados e status** (oficial, previsão, estimativa ou expectativa).

## O que ele faz

5 tools somente de leitura, em dois transportes (stdio local e Streamable HTTP):

| Tool | O que responde |
|------|----------------|
| `linha_do_tempo_reforma` | Marcos 2026–2033, cada um com fonte e status; filtros por ano, tema e intervalo de datas |
| `consulta_aliquota` | CBS e IBS por ano (2027–2033), com o tratamento diferenciado aplicado (padrão, redução de 60%, redução de 30% ou alíquota zero) |
| `escolha_simples_explicada` | DAS ou regime regular de IBS/CBS: os dois lados, os fatores que pesam e as janelas — nunca recomenda um deles |
| `calendario_split_payment` | Fases do split payment por meio de pagamento (testes, pilotos, 02/08/2027 e 04/10/2027) |
| `consulta_cclasstrib` | cClassTrib (6 dígitos) na seleção dos 26 códigos mais usados no varejo; código fora da seleção devolve orientação para a tabela oficial, sem inventar significado |

Exemplo de resposta (`consulta_aliquota`, 2027, redução de 60%):

```json
{
  "ano": 2027,
  "tratamento": "reducao_60",
  "cbs_pct": 10.4,
  "cbs_efetiva_pct": 4.16,
  "total_efetivo_pct": 4.2,
  "status": "oficial",
  "fonte": "Resolução do Senado Federal nº 61/2026 (DOU de 11/12/2026), art. 1º; LC 214/2025, arts. 347 e 349",
  "dados_versao": "1.1.0",
  "atualizado_em": "2026-12-17",
  "proxima_revisao_em": "2027-01-15",
  "aviso": "Dados de referência, não consultoria tributária. As alíquotas e datas podem mudar — confirme com o seu contador antes de qualquer decisão fiscal."
}
```

## Demonstração

```bash
npm install
npm run demo
# página demo em http://127.0.0.1:3000/ — linha do tempo, simulador de
# alíquota (com alíquotas editáveis e confirmação com contador de 10 s),
# consulta de cClassTrib, Simples Nacional e split payment.
```

A página demo usa a ponte local `/api/call`, que chama os **mesmos handlers** das tools MCP — mesma validação, mesmo rate limiting, mesma resposta com fonte e data. O console do navegador da demo é verificado por leitura real (`npm run check:console`): zero mensagens.

## Como usar

### Pré-requisitos

Node.js ≥ 24.24.0 (testado com 24.24.0). Sem conta, sem chave, sem segredo — os dados são públicos e versionados no repositório.

### Local (stdio) — o padrão

```bash
npm install
npm run build
npm start
```

Configuração pronta para cada cliente em `examples/` (Claude Desktop, VS Code, Cursor, Claude Code, ChatGPT). Exemplo (Claude Desktop):

```json
{
  "mcpServers": {
    "reforma-mcp": {
      "command": "node",
      "args": ["<caminho-para>/reforma-mcp/dist/stdio.js"]
    }
  }
}
```

### HTTP (Streamable HTTP)

```bash
npm run start:http
# MCP em http://127.0.0.1:3000/mcp — só loopback por padrão
```

O transporte HTTP escuta em `127.0.0.1` por padrão e **não tem autenticação**: uso local ou em rede confiável apenas. Não exponha a porta na internet. Para ouvir em outra interface, defina `HOST` explicitamente — sabendo o que está fazendo.

## Como atualizar os dados

As alíquotas são **dados versionados e editáveis** — nunca fixas no código. Para atualizar:

1. Edite `data/reforma.json` (nunca o código).
2. Suba `meta.versao`, ajuste `atualizado_em` e `proxima_revisao_em`.
3. Rode `npm run data:check` (valida o JSON e avisa se passou da revisão).
4. Atualize o conjunto dourado se alguma resposta esperada mudou.
5. Rode `npm test` e `npm run check:console`.

O servidor valida o JSON na partida e **não sobe** se ele estiver inválido. Próxima revisão prevista: **16/12/2026** — o Senado fixa a alíquota de referência da CBS por resolução até 15/12/2026; se não fixar, vale o cálculo do TCU (11,3%).

## Testes

```bash
npm test            # Vitest: 81 testes — dados, tools, conjunto dourado (20 perguntas),
                    #   protocolo MCP real, adversário, HTTP (servidor real)
npm run lint        # ESLint (TypeScript estrito)
npm run typecheck   # tsc --noEmit
npm run data:check  # valida data/reforma.json e o prazo de revisão
npm run check:console  # lê o console da demo no navegador headless (A39)
```

O conjunto dourado (`src/__tests__/golden.test.ts`) é o método de avaliação: 20 perguntas reais sobre a reforma com a resposta esperada, reexecutado a cada mudança nos dados ou nas tools.

## Segurança

- **Nenhum segredo**: o projeto não tem credencial, chave nem token — nada para vazar (Gitleaks + secret scanning + push protection no CI).
- **Validação em cada tool** (Zod): tipo, formato, faixa e data real do calendário.
- **Rate limiting**: 120 chamadas/min por tool (429 acima disso) e por IP no HTTP.
- **Teto de resposta**: 256 KB por tool — nunca devolve dataset inteiro.
- **Erro genérico**: nunca stack trace, caminho interno ou detalhe de infra na resposta.
- **Logs sem argumentos**: só o nome da tool e o status.
- **CORS restrito** (só localhost) + security headers em toda resposta HTTP (CSP sem `unsafe-inline`/`unsafe-eval`, `frame-ancestors 'none'` por header).
- **Timeout 30 s, payload ≤ 1 MB.**
- **Canary token (A49):** tripwire de detecção — https://canarytokens.com/feedback/sxkq1gunehg1jxtq23l49v2y9/submit.aspx — se alguém acessar essa URL, um alerta vai para o e-mail de monitoramento do mantenedor.

- **Sem dado de usuário**: nada é persistido, nada é coletado — não há conta, banco nem autenticação (ver `THREAT-MODEL.md`).

Detalhes completos: `THREAT-MODEL.md`. Para reportar uma vulnerabilidade: `SECURITY.md`.

## Stack

- Node.js ≥ 24.24.0 + TypeScript 5.9 (estrito)
- SDK oficial do MCP v2 ([`modelcontextprotocol/typescript-sdk`](https://github.com/modelcontextprotocol/typescript-sdk)): `@modelcontextprotocol/server`, `@modelcontextprotocol/node`
- Zod 4 (validação), Vitest 4 (testes), ESLint 9 (lint)

Referências do arsenal usadas: `modelcontextprotocol/typescript-sdk` (o SDK oficial — a base do projeto) e `vitest-dev/vitest` (a suíte de testes). Ver também `docs/architecture.md`.

## Fontes

- EC 132/2023 (Planalto) — cria o IVA dual e a transição (ADCT, arts. 124 a 132).
- LC 214/2025 (Planalto) — institui IBS, CBS e Imposto Seletivo.
- LC 227/2026 (Planalto) — Comitê Gestor do IBS; ajustes no split payment.
- TCU — Acórdão 2933/2026 (28/10/2026) — cálculo da alíquota de referência da CBS (11,3468% → 11,3%).
- Agência Senado — fixação da alíquota de referência até 15/12/2026.
- Portal Nacional da NF-e — Informe Técnico 2025.002 v1.71 e NT 2025.002 v1.53 (30/10/2026).
- Res. CGSN 189/2026, 194/2026 e 196/2026 — NFS-e no Padrão Nacional; Simples Nacional.
- MP 1.399/2026 (04/11/2026) — Imposto Seletivo (a converter em lei pelo Congresso).
- Receita Federal — Portal Reforma Tributária do Consumo.

Dados atualizados em **07/12/2026** (versão 1.0.0). **Nenhum número inventado**: todo número tem fonte; onde a fonte é estimativa ou expectativa, a resposta diz isso.

## Limites honestos

- A seleção de cClassTrib traz 26 códigos (os mais usados no varejo); a tabela oficial tem 173 códigos em 18 CST — os demais estão na planilha oficial do Portal Nacional da NF-e.
- Alíquotas de 2029 em diante: só a transição ICMS/ISS → IBS é oficial; a alíquota de referência plena do IVA dual é **estimativa** (26,5% a 28%), nunca número oficial.
- A obrigatoriedade do split payment no B2B a partir de 2028 é **expectativa** da Receita, sem data oficial em ato.
- O Imposto Seletivo (MP 1.399/2026) precisa ser convertido em lei pelo Congresso.
- O simulador da página demo informa — não é consultoria tributária. **Confirme com o seu contador.**

## Próximos passos / Roadmap

- Tabela completa de cClassTrib (173 códigos) com atualização versionada.
- Novas ferramentas MCP conforme atos da Receita/Comitê Gestor forem publicados.
- Exemplos de integração com agentes e testes de contrato das ferramentas.

## Licença

MIT — ver `LICENSE`.


Matriz de camadas de testes (baseline A65): [docs/MATRIZ-TESTES.md](docs/MATRIZ-TESTES.md).
