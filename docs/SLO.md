# SLO e recuperação — reforma-mcp

- **Objetivo:** demonstração/serviço disponível e íntegro; orçamento
  de erro mensal de 1% das verificações de uptime (quando há uptime).
- **Detecção:** workflow de uptime/console do CI; falha abre alerta e
  só fecha com recuperação verificada, nunca por silêncio.
- **Recuperação:** rollback pela release anterior (docs/ROLLBACK.md);
  dado local do usuário não é tocado pela recuperação.
- **Revisão:** SLO e orçamento revistos a cada rotação de especialistas.

## Caixa-preta e caixa-branca em 31/12/2026

Referência: Google SRE Book, capítulo Monitoring Distributed
Systems. Sintoma caixa-preta deste produto: a ferramenta MCP responder com fonte e data e o playground listar as ferramentas. Sinal
caixa-branca correspondente: o limite de chamadas por ferramenta, o registro por ferramenta e a procedência do conjunto de dados. Chamado imediato só quando o
sintoma atinge quem usa ou quando a causa iminente está nomeada e
bem definida; detalhe interno sem sintoma vai para painel e
registro de investigação, sem chamado por cada variação interna.
Falha escondida por repetição automática conta como causa a
investigar no sinal interno, mesmo com a tela ainda respondendo.

## Quando chamar uma pessoa (ESP-20, 2027-01-01)

Servidor MCP que responde alíquota velha machuca em silêncio, por
isso o chamado exige o trio inteiro: resposta errada ou fora do ar
para o agente que consulta agora, providência concreta disponível
(atualizar o dado versionado com fonte, reverter a entrega ou fechar
a porta HTTP) e impacto aparente, como preço calculado sobre número
que a lei já mudou. Consulta lenta, origem recusada e corpo inválido
rejeitado são comportamento esperado e ficam em registro.
