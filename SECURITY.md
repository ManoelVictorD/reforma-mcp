# Segurança — reforma-mcp

## Como reportar uma vulnerabilidade

**Não abra uma issue pública** para uma vulnerabilidade. Envie um e-mail para
**victorduarterabelo@gmail.com** com o assunto `[reforma-mcp] vulnerabilidade`,
descrevendo o problema, como reproduzi-lo e o impacto que você vê.

- Resposta inicial em até **5 dias úteis**.
- Correção de item crítico em até **24 horas** após a confirmação; demais itens
  no próximo ciclo de atualização dos dados.
- Depois da correção, o reporte é reconhecido no CHANGELOG (salvo pedido de
  anonimato).

## O que este projeto faz com dados

- **Não coleta, não armazena e não transmite dado de usuário.** Não há conta,
  login, banco de dados, cookie nem analytics.
- **Não tem segredo.** Não há credencial, chave de API nem token no código,
  na configuração ou no histórico. Se você encontrar algo que pareça um
  segredo neste repositório, reporte — é um erro, não um recurso.
- Os únicos dados do projeto são **públicos e versionados** (`data/reforma.json`):
  alíquotas, datas e regras da reforma tributária, cada um com fonte.
- Os logs do servidor registram só o nome da tool e o status (`ok`/`erro`).
  Argumentos de chamada nunca vão para o log.

## Superfície de ataque

- **stdio**: o cliente MCP inicia o processo localmente e fala JSON-RPC por
  stdin/stdout. As tools são somente de leitura e validam cada argumento
  com Zod antes de executar.
- **HTTP** (`/mcp`, Streamable HTTP): escuta em `127.0.0.1` por padrão, sem
  autenticação — uso local ou em rede confiável apenas. **Não exponha a
  porta na internet.** Controles: CORS restrito a localhost (outra origem
  → 403), security headers em toda resposta, rate limiting (120/min por
  tool e por IP, com 429), timeout de 30 s e payload de no máximo 1 MB.
- **Página demo** (`/`): HTML/CSS/JS próprios, sem dependência externa,
  sem dado de usuário. O console do navegador é verificado por leitura
  real (`npm run check:console`).

## Controles no CI

Todo push/PR passa por: build + testes (Vitest), lint, Gitleaks
(histórico completo), `npm audit --audit-level=high`, CodeQL
(`security-extended`, com envio de SARIF) e dependency review — todos
bloqueantes. Actions fixadas por SHA e lockfile de workflows verificado.
Dependabot alerts + security updates, secret scanning e push protection
habilitados no repositório.

Modelo de ameaça completo: `THREAT-MODEL.md`.
