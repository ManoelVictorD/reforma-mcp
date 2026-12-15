# Modelo de ameaça — reforma-mcp

> Categoria do projeto (baseline, §3): **API/MCP sem dado de usuário** —
> vale a seção 1 + B3, B5, B8, B9, B10. B1/B2/B4/B6/B7 só valeriam se
> houvesse conta ou dado persistido de usuário — não há. Nenhuma exceção
> a item obrigatório é registrada aqui: o que é obrigatório está aplicado;
> o que está como N/A tem o motivo escrito.

## Ativos (o que vale proteger)

| Ativo | Por que vale |
|-------|--------------|
| A veracidade dos dados (`data/reforma.json`) | Um número errado vira decisão fiscal errada de quem consulta |
| A integridade do servidor (código + CI) | Um servidor MCP comprometido executa o que o agente pede — e o agente confia na resposta |
| A conta GitHub do mantenedor | O repositório é público e o push é o caminho de distribuição |

## Atores e vetores

| Ator | Vetor | Controle |
|------|-------|----------|
| Cliente MCP malicioso ou curioso | Argumento inválido, gigante ou com injeção numa tool | M1/A9: Zod em toda entrada (tipo, formato, faixa, data real); M3: teto de 256 KB; A10: erro tratado, nunca crash |
| Cliente MCP malicioso | Rajada de chamadas (DoS local) | M2/B8: 120/min por tool + por IP, com 429 + `Retry-After` |
| Agente que consome a tool | Prompt injection via dado devolvido | M4: descrições são dados, não instruções; respostas com fonte e status; `structuredContent` tipado; nenhuma tool executa instrução vinda de dado |
| Site malicioso (navegador) | Chamar a ponte HTTP de outra origem | M5: CORS restrito — origem não-local → 403 |
| Atacante na rede local | Interceptar o HTTP em claro | O servidor é loopback por padrão (`127.0.0.1`); sem TLS porque não há tráfego de rede — **nunca expor a porta na internet**; HSTS é N/A aqui (ver abaixo) |
| Visitante da demo | XSS via dado renderizado | A demo usa só `textContent`/`createElement` (nunca `innerHTML` com dado); CSP restritiva sem `unsafe-inline` |
| Contribuidor / supply chain | Dependência vulnerável ou maliciosa; Action comprometida | A2: `npm audit --audit-level=high` bloqueante; A36: lockfile sem versões comprometidas conhecidas (verificado: `flat-cache@4.0.1`, `file-entry-cache@8.0.0`, `keyv@4.5.4` — abaixo das versões envenenadas do verme ChainDrop/Shai-Hulud); A4: Dependabot alerts + security updates; A17/A34: Actions por SHA + `actions.lock` verificado; A16: dependency review em PRs |
| Segredo vazado | Credencial commitada | A1/A5: não há segredo no projeto; Gitleaks (histórico completo) + secret scanning + push protection |
| Dado errado por desatualização | A lei muda e o JSON fica velho | `meta.proxima_revisao_em` + `npm run data:check` (avisa quando passa da revisão); conjunto dourado reexecutado a cada mudança; próxima revisão 16/12/2026 (Senado/CBS) |

## Teste adversário (A21) — antes deste release

Vetores tentados (em `src/__tests__/adversario.test.ts` + `http.test.ts`,
todos bloqueados, com teste automatizado):

- Argumentos fora do esquema (tema inválido, data inexistente como
  `2027-13-45` e `2027-02-30`, tipo errado, array no lugar de objeto) →
  rejeitados com erro genérico.
- Strings gigantes (100 mil caracteres) e payloads de injeção
  (`'; DROP TABLE aliquotas; --`, `<script>`, `../../etc/passwd`,
  `__proto__`, `constructor`) → rejeitados na validação.
- `cClassTrib` fora do formato (5 ou 7 dígitos, letras, espaço, vazio,
  nulo) → rejeitado; código válido mas fora da seleção (ex.: `999999`) →
  `codigo_nao_catalogado` com orientação para a tabela oficial, sem
  inventar significado.
- Ano sem dado (2026 na consulta de alíquota) → erro esperado, sem vazar
  detalhe interno.
- Tool desconhecida (`calcula_imposto_da_empresa`) → rejeitada pelo SDK.
- 121ª chamada à mesma tool em 1 minuto → `limite_excedido` (429 no HTTP).
- Origem não-local no HTTP → 403; rota desconhecida → 404 genérico;
  payload > 1 MB na ponte `/api/call` → 413; no `/mcp` o teto é o do SDK
  (4 MB → 413) — o `Content-Length` declarado acima de 1 MB é barrado
  antes, sem ler o corpo. Rate limit por IP (120/min) vale também para
  o `/mcp` (initialize/list/ping): a 121ª requisição em 1 minuto é 429
  — sem ele, 150 initializes em 0,4 s passavam todos com 200 (teste
  adversário A21, 11/12/2026; corrigido na mesma passada).
- Erro de tool inspecionado: sem stack trace, sem caminho de arquivo,
  sem dado sensível.

## Mapa OWASP (A30)

- **OWASP Top 10:2025** — A01 (sem controle de acesso a proteger: só
  dado público, sem conta), A02 (headers/CSP/CORS configurados), A03
  (supply chain: audit + SHA pins + lockfile + dependency review), A04
  (N/A — sem dado sensível em repouso), A05 (injeção: Zod + sem SQL +
  sem `innerHTML`), A06 (falha fechada: dado inválido → servidor não
  sobe), A07 (N/A — sem autenticação; HTTP só loopback), A08 (SBOM na
  release + proveniência dos dados), A09 (logs mínimos, sem dado
  sensível), A10 (erro em validação → negação, nunca liberação).
- **OWASP API Top 10:2023** — API1 (sem objeto por usuário — dado
  público), API2 (sem autenticação por desenho — loopback), API3
  (sem dado sensível exposto), API4 (rate limiting), API5 (sem função
  por nível — só leitura), API6 (sem dado em massa — teto 256 KB),
  API7 (sem SSRF — o servidor não busca URL externa), API8 (sem
  configuração errada — headers + CORS), API9 (sem inventário oculto —
  5 tools documentadas), API10 (sem consumo ilimitado — 120/min).
- **OWASP Top 10 for LLM 2026** — LLM01 (prompt injection: M4),
  LLM03 (supply chain do SDK), LLM06 (agência excessiva: tools só de
  leitura, sem escrita, sem segredo, sem arquivo), LLM09 (desinformação:
  fonte + data + status em cada resposta; estimativa marcada como tal).

## Itens N/A — com motivo (não são exceções)

| Item | Motivo |
|------|--------|
| B1 (auth), B2 (RLS), B4 (cripto em repouso), B6 (audit logging), B7 (LGPD) | Não há conta, banco nem dado de usuário — nada para autenticar, autorizar, criptografar ou apagar. Se o projeto passar a persistir dado de usuário, a seção 2 passa a valer integralmente (M6). |
| B3 (TLS, lado servidor) | O HTTP é loopback sem TLS por desenho; não há tráfego de rede. HSTS é N/A pelo mesmo motivo. |
| B5 (segredos em env) | Não há segredo. O único "segredo" do fluxo é o `GITHUB_TOKEN` do CI, gerenciado pelo GitHub com permissões mínimas (A23). |
| B9/B10 (server-side/injeção) | Aplicados na forma correspondente: validação server-side em toda tool (Zod) e sem SQL — ver mapa OWASP. |
| B11 (upload), B12 (backup), B13 (pagamentos) | Não há upload, banco nem pagamento. O "backup" é o histórico Git. |
| B14–B32 (Supabase) | Não há Supabase. |
| A24 (container) | Não há Docker. |
| A29 (PWA) | Não há service worker nem PWA. |
| A33 (descompactação) | Não há extração de arquivo. |
| A37 (gate de RLS) | Não há Supabase/migrations. |
| M7 (OAuth em MCP) | Não há OAuth. Se entrar, o registro de cliente será fechado/verificado — nunca aberto — e o token nunca irá para log. |
| A27 (domínio) | O projeto não tem domínio próprio. |
| A35 (bots/GitHub Apps) | Nenhum bot ou App com escrita neste repositório além do fluxo padrão do GitHub. |
| A7 — HSTS | N/A em loopback HTTP (ver B3). Compensação: CSP, `X-Frame-Options: DENY` + `frame-ancestors 'none'` por header, frame-buster em JS na demo. |

## Itens P2 aplicados

- **A18 Scorecard**: workflow `.github/workflows/scorecard.yml` (OSSF Scorecard) — acompanhar a pontuação, nunca deixar cair sem motivo.
- **A25 SBOM**: o job `sbom` do CI gera o SBOM (Syft) a cada push no `main` e o publica como artefato.
- **A26 Plano de resposta a incidente**: ver `SECURITY.md` (canal, prazos, contenção) + este documento. Em caso de dado errado publicado: corrigir `data/reforma.json`, subir a versão, publicar release corretiva e avisar no README/CHANGELOG.
- **A28 Monitoramento**: alertas do GitHub (Dependabot, code scanning, secret scanning) + CI verde no `main` como sinal de saúde. Sem uptime a monitorar — não há serviço hospedado.

## Plano de resposta a incidente (resumo)

1. **Conter**: se um segredo vazar (não há nenhum por desenho) ou o dado estiver errado, corrigir na origem e publicar a correção.
2. **Prazo**: crítico em até 24 h (dado errado que induz decisão fiscal conta como crítico).
3. **Comunicar**: CHANGELOG + README com o que mudou e por quê.
4. **Registrar**: post-mortem curto no repositório (issue) com causa e prevenção.

## Canary token — tripwire de detecção (A49, plantada 11/12/2026)

- **URL:** https://canarytokens.com/feedback/sxkq1gunehg1jxtq23l49v2y9/submit.aspx (tipo URL, nunca credencial)
- **Alerta:** victorduarterabelo@gmail.com — se a URL for acessada, um alerta vai para o e-mail de monitoramento.

## Cobertura por catálogo de ameaças (A57–A64) — 13/12/2026

Fechamento da auditoria integral: cobertura declarada **por catálogo e por
superfície**, nunca absoluta. Catálogos: OWASP Top10 2025/ASVS 5/API 2023/
LLM+Agentic 2026/MCP, MITRE ATT&CK/ATLAS, CWE Top25 2025, NIST CSF2/SSDF/
AI RMF, CIS v8.1, CISA KEV, STRIDE/LINDDUN, SLSA v1.2, LGPD/ANPD.
Superfície deste repo: auth, dados, mcp.
Nível ASVS (A58): L2 (login/dados ou MCP/IA). Achado mapeia ASVS+OWASP+CWE.
Evidência automatizada presente: Gitleaks+TruffleHog `--results=verified,unknown` (action injeta `--fail`; repetir a flag quebra o CLI — provado em log 13/12); SBOM CycloneDX em CI; fuzz em CI; console silencioso A39 em CI.
KEV∩inventário (A60): catálogo CISA KEV 2026.12.11 (11/12/2026) × alertas
Dependabot abertos = **0 matches** em 13/12/2026 (alertas abertos: 0).
SLSA (A61): sem release pública binária: N/A registrado (A61); SBOM em CI cobre o inventário. LLM/agente (A59): MCP/IA presente: conteúdo lido é entrada não confiável, allowlist de tools, log de tool-call, eval adversarial nos testes do repo (A59); promptfoo/garak/PyRIT ficam como camada de release.
Humano (A63): callback em número conhecido + dupla aprovação para mudança
sensível; voz/vídeo/rosto não autenticam. Resposta (A64): plano em
`INCIDENT-RESPONSE.md`; tabletop simulado registrado em 13/12/2026,
próximo trimestral até 2027-03-13; restore drill onde houver dados
persistentes (ver exceções/gatilhos neste documento, se houver).
Toda vulnerabilidade, ainda que improvável, entra na matriz ou é N/A por
superfície inexistente — probabilidade baixa nunca exclui ameaça.

| # | Ameaça (catálogo) | Aplicação | Prevenção/detecção/teste/evidência ou motivo do N/A |
|---|---|---|---|
| 1 | Broken Access Control/IDOR/BOLA | aplicável | controles da baseline + evidência em CI (ver acima) |
| 2 | Misconfiguration/headers/CSP | aplicável | controles da baseline + evidência em CI (ver acima) |
| 3 | Supply chain/pacote malicioso | aplicável | controles da baseline + evidência em CI (ver acima) |
| 4 | Injection | aplicável | controles da baseline + evidência em CI (ver acima) |
| 5 | XSS | N/A | superfície inexistente neste repo (web) — nunca por improbabilidade |
| 6 | SSRF | aplicável | controles da baseline + evidência em CI (ver acima) |
| 7 | Auth quebrada/credential stuffing | aplicável | controles da baseline + evidência em CI (ver acima) |
| 8 | Phishing/deepfake IA (humano) | aplicável | controles da baseline + evidência em CI (ver acima) |
| 9 | Segredo vazado | aplicável | controles da baseline + evidência em CI (ver acima) |
| 10 | Crypto fraca/JWT | aplicável | controles da baseline + evidência em CI (ver acima) |
| 11 | Desserialização/upload/path traversal | aplicável | controles da baseline + evidência em CI (ver acima) |
| 12 | XXE/zip-slip | N/A | superfície inexistente neste repo (backend/desktop) — nunca por improbabilidade |
| 13 | Rate limit/custo/DoS | aplicável | controles da baseline + evidência em CI (ver acima) |
| 14 | Prompt injection | aplicável | controles da baseline + evidência em CI (ver acima) |
| 15 | Excessive agency/tool misuse MCP | aplicável | controles da baseline + evidência em CI (ver acima) |
| 16 | Tool poisoning/memória/RAG | aplicável | controles da baseline + evidência em CI (ver acima) |
| 17 | Vazamento prompt/PII em LLM | aplicável | controles da baseline + evidência em CI (ver acima) |
| 18 | Modelo ML malicioso/pickle | N/A | superfície inexistente neste repo (ia/ml) — nunca por improbabilidade |
| 19 | CI/CD poisoning/PPE | aplicável | controles da baseline + evidência em CI (ver acima) |
| 20 | Conta bot/GitHub roubada | aplicável | controles da baseline + evidência em CI (ver acima) |
| 21 | KEV sem patch | aplicável | controles da baseline + evidência em CI (ver acima) |
| 22 | Container/K8s privilegiado | N/A | superfície inexistente neste repo (docker/k8s) — nunca por improbabilidade |
| 23 | Cloud IAM/rede exposta | N/A | superfície inexistente neste repo (cloud/k8s) — nunca por improbabilidade |
| 24 | IoT credencial/OTA/debug | N/A | superfície inexistente neste repo (iot) — nunca por improbabilidade |
| 25 | Mobile storage/pinning | N/A | superfície inexistente neste repo (mobile) — nunca por improbabilidade |
| 26 | Desktop auto-update/segredo binário | N/A | superfície inexistente neste repo (desktop) — nunca por improbabilidade |
| 27 | Insider/offboarding | aplicável | controles da baseline + evidência em CI (ver acima) |
| 28 | Físico: tela/dispositivo | aplicável | controles da baseline + evidência em CI (ver acima) |
| 29 | Privacidade/LGPD/RIPD | aplicável | controles da baseline + evidência em CI (ver acima) |
| 30 | Webhook replay/pagamento | N/A | superfície inexistente neste repo (pagamento) — nunca por improbabilidade |
| 31 | Race/TOCTOU | aplicável | controles da baseline + evidência em CI (ver acima) |
| 32 | DNS takeover/email spoof | aplicável | controles da baseline + evidência em CI (ver acima) |
| 33 | Localhost/dev server exposto | N/A | superfície inexistente neste repo (backend/desktop/web) — nunca por improbabilidade |
| 34 | Extensão editor/navegador maliciosa | aplicável | controles da baseline + evidência em CI (ver acima) |
| 35 | Malware que chama LLM/agente atacante | aplicável | controles da baseline + evidência em CI (ver acima) |
| 36 | Data poisoning/backdoor | N/A | superfície inexistente neste repo (ia/ml) — nunca por improbabilidade |
| 37 | Roubo de modelo/inferência | N/A | superfície inexistente neste repo (ia) — nunca por improbabilidade |
| 38 | Backup/ransomware/restore | aplicável | controles da baseline + evidência em CI (ver acima) |
| 39 | Log forjado/ausente | aplicável | controles da baseline + evidência em CI (ver acima) |
| 40 | Licença/acessibilidade/performance | aplicável | controles da baseline + evidência em CI (ver acima) |

Nota 15/12/2026 (prompt injection): tools somente leitura sobre dado público versionado, com fonte+data+aviso em cada resposta; nenhum tool escreve, chama rede ou executa comando — instrução embutida em dado não tem agência para exercer. Host validado contra DNS-rebinding no servidor HTTP local.
