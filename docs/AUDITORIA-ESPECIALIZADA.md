# Auditoria especializada — reforma-mcp

Data: 2026-12-17. HEAD auditado: `4c17e29dbfe525c4433a1eef09917b81c81edbd8` (main, lido ao vivo via API). Método: tarball público do HEAD, capturas desktop/tablet/mobile olhadas, suíte do repo antes/depois, correção na mesma passada com teste de regressão nomeado pelo erro real. Evidência bruta (capturas, JSON, saídas de teste) no diretório da auditoria do lote.

| Auditor | Veredito | Evidência |
|---|---|---|
| AUD-01 | PASSA | assinatura_layout/semelhanca_assinaturas: máxima 0,244 vs 87 projetos e 0,102 vs preco-vigia; arquétipo playground-documental verde, coluna única de simuladores com fonte/data |
| AUD-02 | PASSA | capturas desktop/tablet/mobile olhadas antes (estático) e depois (servidor HTTP real, 11.279 caracteres de texto); overflowX=0, sem corte/sobreposição |
| AUD-03 | PASSA | percurso linha do tempo→filtro ano/tema→simulador exercido no servidor real; estados de erro visíveis na página |
| AUD-04 | PASSA | sem axe no ambiente; semântica medida: 21 ocorrências aria/role/label, um h1, lang pt-BR, public/ 31.914 bytes |
| AUD-05 | PASSA | defeito real corrigido: erro da API deixava "Carregando os dados…" preso no cabeçalho; depois console 0 erros no servidor real e carregando=false; innerHTML zero uso |
| AUD-06 | NÃO PASSA | dados vencidos: `npm run data:check` avisa revisão vencida em 2026-12-16 (alíquota de referência CBS/Senado até 15/12/2026); atualizar exige fonte oficial nova, não inventada nesta passada. Demais: suíte 86/86 com adversário e http |
| AUD-07 | PASSA | playground chama /api/call real (linha do tempo 2026 renderizada com fonte LC 214/2025); http.test sobe dist/http-server.js; defeito corrigido: `npm test` sem build prévio falhava (1 arquivo, 11 skipped) — pretest build adicionado |
| AUD-08 | PASSA | referências consultadas: docs/architecture.md (dado versionado com fonte/data→meta-dados na página), THREAT-MODEL.md, seguranca-baseline-projetos.md |
| AUD-09 | NÃO PASSA — aguardando cético independente | por desenho: executor não se autoaprova |
