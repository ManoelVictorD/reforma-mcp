# RUNBOOK de operação: reforma-mcp

Procedimento operacional derivado do README, dos workflows,
do SLO, do plano de rollback e da resposta a incidentes deste
repositório (ESP-20, registrado em 2026-12-23). Nada aqui
substitui esses documentos; em conflito, eles vencem.

## O que é

Servidor MCP com os dados versionados da reforma tributária brasileira : para que um agente de IA responda sobre a reforma com a fonte e a data certas, em vez de um número velho ou inventado.

## Subida e verificação local

Sem comando de subida no README: o site é estático e a
publicação sai pelo workflow de Pages listado abaixo.

Antes de publicar: suíte de testes verde, CI verde no HEAD
novo e página publicada conferida como visitante (título,
conteúdo e console sem erro).

## Saúde e monitoramento

Workflows que guardam a operação:
- `canary-trava.yml` (Trava do canário (A49)): push, pull request, manual
- `ci.yml` (CI): push, pull request, manual
- `fuzz.yml` (fuzz): agendado, push, pull request
- `mutacao.yml` (Mutação dirigida): agendado, manual
- `pre-commit.yml` (pre-commit): push, pull request
- `release.yml` (release): push
- `scorecard.yml` (Scorecard): agendado, push, manual
- `secret-scan.yml` (Secret scan (TruffleHog --verify)): agendado, push, pull request, manual
- `socket.yml` (socket): agendado, push, pull request
- `uptime.yml` (Monitoramento (uptime)): agendado, manual

Alvos do SLO (`docs/SLO.md`):
- de erro mensal de 1% das verificações de uptime (quando há uptime).

Sinal de problema: workflow vermelho no HEAD, página fora do
ar ou conteúdo divergente do publicado. A primeira ação é
confirmar o sintoma na página publicada e no último run do
workflow, sem republicar por cima no escuro.

## Incidente

- Documento curto (baseline A26/A64): quem age, como conter, prazo, como
- comunicar e como registrar. Vale para vulnerabilidade no código, segredo
- 2. Como conter (por tipo)
- 4. Como comunicar

Registrar o incidente com horário, sintoma, causa e correção;
a correção entra na mesma passada, com teste que reprova se o
problema voltar, e a página é conferida de novo ao vivo.

## Rollback

- 1. Identifique a última release/tag boa (GitHub Releases).
- 2. Restaure o artefato dela (Pages: redeploy do commit da tag;
- serviço: imagem/binário da release) sem tocar dado do usuário.
- 4. Registre causa e correção no CHANGELOG antes de nova release.
- Drill: exercitar este roteiro a cada release maior.

Caminho curto: voltar para a última release boa conhecida,
republicar pelo workflow normal, conferir a página ao vivo e
só então corrigir a causa com calma. Nunca forçar histórico
nem apagar release sem registro.

## Contatos

- Dúvida ou bug: abra uma issue com os templates do repositório.
- Falha de segurança: nunca issue pública : siga o SECURITY.md
- (relato privado de vulnerabilidade ativo neste repositório).
- Como reportar uma vulnerabilidade

Mantenedor: Manoel Victor Duarte (conta ManoelVictorD no
GitHub). Vulnerabilidade: seguir o `SECURITY.md` do repo.
A URL do canário de segurança nunca deve ser acessada.
