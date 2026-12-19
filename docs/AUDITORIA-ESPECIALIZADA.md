# Auditoria especializada — reforma-mcp

Data: 2026-12-17. HEAD auditado: `4c17e29dbfe525c4433a1eef09917b81c81edbd8` (main, lido ao vivo via API). Método: tarball público do HEAD, capturas desktop/tablet/mobile olhadas, suíte do repo antes/depois, correção na mesma passada com teste de regressão nomeado pelo erro real. Evidência bruta (capturas, JSON, saídas de teste) no diretório da auditoria do lote.

| Auditor | Veredito | Evidência |
|---|---|---|
| AUD-01 | PASSA | assinatura_layout/semelhanca_assinaturas: máxima 0,244 vs 87 projetos e 0,102 vs preco-vigia; arquétipo playground-documental verde, coluna única de simuladores com fonte/data |
| AUD-02 | PASSA | capturas desktop/tablet/mobile olhadas antes (estático) e depois (servidor HTTP real, 11.279 caracteres de texto); overflowX=0, sem corte/sobreposição |
| AUD-03 | PASSA | percurso linha do tempo→filtro ano/tema→simulador exercido no servidor real; estados de erro visíveis na página |
| AUD-04 | PASSA | axe-core rodado pelo cético: scrollable-region-focusable serious corrigido (<pre> focável, regressão nomeada); depois sem serious/critical |
| AUD-05 | PASSA | defeito real corrigido: erro da API deixava "Carregando os dados…" preso no cabeçalho; depois console 0 erros no servidor real e carregando=false; innerHTML zero uso |
| AUD-06 | PASSA | dados atualizados com fonte oficial pelo cético: Resolução do Senado nº 61/2026 (DOU 11/12/2026) fixa referência CBS 2027 em 10,5% (cobrada 10,4%); dados v1.1.0, data:check verde, suíte 87/87 |
| AUD-07 | PASSA | playground chama /api/call real (linha do tempo 2026 renderizada com fonte LC 214/2025); http.test sobe dist/http-server.js; defeito corrigido: `npm test` sem build prévio falhava (1 arquivo, 11 skipped) — pretest build adicionado |
| AUD-08 | PASSA | referências consultadas: docs/architecture.md (dado versionado com fonte/data→meta-dados na página), THREAT-MODEL.md, seguranca-baseline-projetos.md |
| AUD-09 | NÃO PASSA — aguardando cético independente | por desenho: executor não se autoaprova |

## Verificação cética independente (segundo agente, 2026-12-17)

Independência: este verificador não auditou nem corrigiu este repo nas
passadas anteriores. Método: tarball do HEAD remoto `7400008845dca4c734367ba7396e5b828ccdaeab`
baixado e conferido na fonte viva ANTES da leitura deste documento —
capturas próprias desktop/tablet/mobile olhadas, console/overflow
medidos, suíte rodada, innerHTML e axe conferidos — e só depois cada
veredito acima foi confrontado com essa evidência. Folha de contato
desktop+mobile do lote olhada procurando gêmeo/arquétipo repetido.

Tentativas de refutação e desfecho:
- AUD-01/02/03: folha de contato olhada — playground-documental verde de coluna única, sem gêmeo; capturas próprias do servidor HTTP real 1440/768/390: overflowX=0, console 0, 11.279 caracteres, sem "carregando" preso.
- AUD-04: REFUTAÇÃO PROSPEROU. "Sem axe no ambiente" não se sustenta: axe na página viva apontou scrollable-region-focusable serious no `<pre>` de resultado. Correção: `pre.tabIndex = 0` + aria-label em public/playground.js, tabindex nos `<pre>` estáticos e regressão nomeada. Re-verificação: axe sem serious/critical (resta heading-order moderate).
- AUD-06: NÃO PASSA resolvido com fonte oficial. A Resolução do Senado Federal nº 61/2026 (PRS 76/2026, promulgada em 10/12/2026, DOU de 11/12/2026; Agência Senado) fixou a alíquota de referência da CBS de 2027 em 10,5% (redutor de compras públicas 39,7%), abaixo dos 11,3% do TCU. Dados atualizados para v1.1.0 (atualizado_em 2026-12-17, próxima revisão 2027-01-15): CBS cobrada em 2027 = 10,4% (referência − 0,1 p.p., LC 214 art. 347), total 10,5%; 2028 sem percentual inventado (referência é fixada ano a ano; status previsao, cbs_pct nulo). `npm run data:check` verde, suíte 87/87.
- AUD-05/07/08: innerHTML zero, playground chama a API real, referências conferem.

| AUD-09 | PASSA | cético independente: refutações tentadas acima, prosperadas corrigidas e re-verificadas na mesma passada; nenhum PASSA restante sem sustentação na fonte viva |

## Auditoria especializada 2026-12-19 (frente de correção)

HEAD base: `7daa683e1f68d0b7401cd7b74cf92ce87879925e` (main, conferido local e remoto antes do push).

| Auditor | Erro encontrado | Correção | Evidência |
|---|---|---|---|
| AUD-04 | axe serious "list" x1 nos 3 tamanhos (1440, 768, 390) no playground servido localmente: quando a API da linha do tempo falhava, `mostraErro` inseria um `<p>` como filho direto do `<ol id="linha-tempo">`, estrutura de lista inválida | `mostraErro` em `public/playground.js` cria `<li class="erro-msg">` quando o contêiner é `ul` ou `ol` e mantém `<p>` nos demais casos; estilo do item de erro em `public/playground.css`; regressão nomeada em `src/__tests__/elevacao.test.ts` | Captura local depois da correção nos 3 tamanhos: axe zero violações, overflow horizontal zero, filho da lista é `LI.erro-msg`; os 404 de console restantes são artefato do serve local sem a API. Suíte do repo: 91 de 91 testes verdes |

## Onda G6 2026-12-19 — classes novas (wf-codeql-linguagens, gh-workflows-ativos)

- Causa/correcao: gh-workflows-ativos: workflow CI estava disabled_manually e foi reativado via API (PUT actions/workflows/<id>/enable) antes deste push; matriz CodeQL conferida com javascript-typescript (security-extended, build-mode none, category por linguagem). Race de caminho em scripts/format-check.mjs e scripts/lint-real.mjs corrigida com Dirent (withFileTypes) + leitura por fd com O_NOFOLLOW/fstatSync, executados localmente.
- Verificacao: diff conferido arquivo a arquivo, scripts alterados executados localmente quando aplicavel e CI no HEAD deste commit acompanhado ate concluir; alertas CodeQL nao-Scorecard abertos conferidos apos o run.
- AUD-01..09: PASSA na ultima ocorrencia registrada (auditoria de 2026-12-19), sem regressao introduzida por esta correcao.
