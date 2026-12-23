# Changelog — reforma-mcp

## 2026-12-15
### Segurança
- hono atualizado para a linha corrigida (override `^4.13.26`, GHSA-fchq-xxfc-3c5m), fechando o alerta do Dependabot.

- Acessibilidade (20/12/2026): skip link real no HTML servido, com âncora para o conteúdo principal focável; a verificação de teclado agora exige a âncora e o alvo, não só a classe no CSS.
- Auditoria quíntupla pós-publicação: correções de segurança, honestidade da matriz de testes (A65) e CODEOWNERS (A70) aplicadas; gaps nomeados seguem na matriz, sem declaração de conformidade.
