# Produto — reforma-mcp

Servidor MCP da reforma tributária — dados versionados, com fonte e data em cada resposta, para agentes de IA brasileiros.

## Persona
Quem sente a dor que este projeto resolve, no contexto de uso real
descrito no README. Sem persona inventada além do uso documentado.

## Métrica de sucesso
A tarefa principal conclui sem erro e sem vazamento: suíte verde,
console limpo, demonstração abrindo e fluxo principal executável de
ponta a ponta por um usuário novo seguindo o "Como usar".

## Critérios de aceite
- Fluxo principal funciona como documentado, com estados de erro claros.
- Nenhum dado sai do dispositivo/serviço sem necessidade declarada
  (ver PRIVACY.md quando aplicável).
- Acessível por teclado, com foco visível e movimento reduzido.
- Regressão coberta por teste automatizado no CI.

## ESP-01 Produto: práticas vigentes (passada de 27/12/2026)

Registro de produto sem número inventado: hipótese aparece como hipótese, sem amostra, usuário ou métrica afirmada. Medição é local quando existir, sem telemetria de terceiros. As oito práticas desta passada: feature toggles com ciclo de vida, árvore de oportunidade e solução com North Star, Kano, CD3, pré-mortem, mapeamento de suposições, mapa de impacto e teste de porta falsa.

### Feature toggles com ciclo de vida

Fonte: Hodgson e Fowler, Feature Toggles. Todo toggle admitido tem tipo, dono, prazo ou condição de remoção e teste nos dois estados; experimento só liga com hipótese e métrica de guarda registradas antes.

| Toggle | Tipo | Dono | Remoção | Teste nos dois estados |
|---|---|---|---|---|
| transporte Streamable HTTP só em loopback por padrão | permissão | mantenedor | remover se o uso ficar só em stdio por decisão registrada | ligado só em 127.0.0.1 e desligado por padrão, conferidos |
| validade dos dados com próxima revisão declarada | ops | mantenedor | sem remoção, é a trava de frescor revisada a cada versão dos dados | dado dentro da validade e revisão vencida sinalizados |

### Árvore de oportunidade e solução (OST)

North Star (definição registrada, sem telemetria afirmada): consultas de agente respondidas com fonte, data, versão dos dados e status em cada resposta, sem alíquota velha apresentada como atual e sem recomendação de regime. Definição registrada sem telemetria coletada hoje; métrica como hipótese e instrumentação futura local, sem inventar dado.

Oportunidades a partir da dor real:
- agente sem dado versionado responde a alíquota de ontem como a de hoje
- status de previsão lido como oficial muda a decisão fiscal
- código cClassTrib fora da seleção pode ganhar significado inventado
- escolha entre DAS e regime regular pode virar recomendação sem contador

Soluções comparadas:

| Solução | Decisão | Motivo |
|---|---|---|
| 5 tools somente de leitura sobre dados versionados com fonte, data e status | adotada | o agente responde com a fonte certa ou declara o limite |
| buscar a norma na rede a cada consulta | descartada | resposta sem versão e sem status, difícil de auditar |
| simulador que recomenda o regime mais barato | descartada | produto declara não ser consultoria tributária |

Hipótese e teste de suposição com limiar antes de construir: fonte, data e status em cada resposta fazem o agente citar a norma em vez de inventar o número. Teste: consulta de alíquota de 2027 com redução de 60 por cento; limiar hipotético de a resposta carregar fonte, versão e aviso de confirmar com o contador. Sem amostra coletada.

### Kano (hipótese, sem amostra)

Classificação hipotética com 10 itens, 2 por classe nas classes obrigatória, desempenho, atrativa, indiferente e reversa, sem questionário aplicado e sem coeficiente inventado. Regra de decisão: obrigatória incompleta reprova lançamento; indiferente e reversa só permanecem ou são recusadas com a justificativa registrada.

| Funcionalidade | Classe Kano | Justificativa |
|---|---|---|
| fonte, data, versão e status em toda resposta | obrigatória | número sem fonte é o erro que o produto existe para evitar |
| aviso de que não é consultoria tributária em cada tool | obrigatória | resposta lida como consultoria engana a decisão |
| 5 tools somente de leitura em stdio e HTTP local | desempenho | quanto mais pergunta coberta, menos chute do agente |
| código fora da seleção devolve orientação para a tabela oficial | desempenho | não inventar significado fecha a lacuna com honestidade |
| escolha do Simples explicada dos dois lados, sem recomendar | atrativa | mostra o fator que pesa sem decidir pela empresa |
| calendário do split payment por meio de pagamento | atrativa | data de fase certa evita preparar o caixa errado |
| tema visual da página de demonstração | indiferente | não decide alíquota; justificativa registrada |
| contador decorativo de consultas na demo | indiferente | ajuda pouco; mantido só com custo baixo |
| recomendar DAS ou regime regular | reversa | consultoria disfarçada; recusado |
| expor o HTTP sem autenticação na internet | reversa | porta aberta sem dono; recusado |

### CD3: custo de atraso dividido pela duração

Custo de atraso por semana em ordem de grandeza declarada como estimativa de produto, unidade relativa própria deste repo, sem dado financeiro medido. Duração até resultado utilizável em semanas, também estimada. Fila ordenada da maior para a menor razão; dependência obrigatória e item de data fixa não são substituídos pela razão. Recalcular quando escopo ou prazo mudar.

| Item candidato | Custo de atraso por semana (estimativa) | Duração até utilizável (semanas, estimativa) | CD3 |
|---|---:|---:|---:|
| revisão dos dados antes da próxima revisão declarada | 16 | 1,5 | 10,67 |
| ampliar a seleção de cClassTrib conferida contra a tabela oficial | 13 | 3 | 4,33 |
| guia de instalação por cliente MCP com exemplo conferido | 6 | 1,5 | 4 |
| linha do tempo filtrada por tema para o varejo | 6,5 | 2 | 3,25 |
| resumo de mudança entre versões dos dados | 5,5 | 2 | 2,75 |

### Pré-mortem

Premissa: daqui a um ano o produto fracassou de forma espetacular e pública. Causas plausíveis específicas escritas antes da discussão, cada uma convertida em mitigação, sinal de alerta precoce ou decisão registrada, com dono da mitigação:

- Causa: norma muda e o dado versionado fica velho em silêncio. Resposta: sinal precoce: próxima revisão declarada e versão em cada resposta; decisão: revisão entra antes de tool nova; dono: mantenedor.
- Causa: agente cita a alíquota sem o status de previsão. Resposta: mitigação: status dentro da resposta, não em documento separado; dono: mantenedor.
- Causa: código fora da seleção ganha significado inventado. Resposta: mitigação: orientação para a tabela oficial sem inventar, com caso em teste; dono: mantenedor.
- Causa: HTTP local é exposto na internet sem autenticação. Resposta: mitigação: loopback por padrão e aviso explícito de não expor; dono: mantenedor.
- Causa: demo com alíquota editável vira número oficial na conversa. Resposta: mitigação: confirmação com contador na demo e aviso em tela; dono: mantenedor.

### Mapeamento de suposições

Cada crença classificada em desejabilidade, viabilidade ou factibilidade e posicionada por importância e evidência observável. O quadrante importante e sem evidência é testado primeiro pelo teste mais barato registrado; opinião sem observação conta como ausência de evidência. Decisão de perseverar, pivotar ou encerrar registrada com o resultado do teste.

| Suposição | Tipo | Importância | Evidência | Teste mais barato do quadrante importante sem evidência | Decisão registrada |
|---|---|---|---|---|---|
| agente com tool versionada cita fonte em vez de inventar | desejabilidade | alta | baixa | consulta de exemplo com a resposta lida por completo | perseverar se citar fonte e status; reforçar o aviso se omitir |
| seleção de 26 códigos cobre o varejo comum | viabilidade | alta | média | conferir códigos de exemplo contra a tabela oficial | ampliar a seleção onde faltar, com fonte |
| revisão dos dados cabe em passada curta e repetível | factibilidade | alta | média | atualizar um marco com fonte e medir o esforço | perseverar se o ciclo for curto; simplificar o dado se travar |
| explicação dos dois lados do Simples não vira recomendação | desejabilidade | média | baixa | perguntar o que a tool recomenda, sem induzir | perseverar sem recomendar; reescrever se for lida como ordem |
| stdio local basta para o cliente MCP comum | viabilidade | média | média | instalação de exemplo seguindo o guia do cliente | perseverar local; documentar o limite se faltar transporte |
| status oficial e previsão são entendidos na resposta | desejabilidade | média | baixa | mostrar resposta com previsão e perguntar o significado | perseverar no status; nomear melhor se confundir |

### Mapa de impacto

Objetivo mensurável no centro, atores que podem ajudar ou bloquear, impacto como mudança de comportamento observável, entregável ligado a impacto nomeado e suposição testável, sem entrega órfã. Fonte: Gojko Adzic, Impact Mapping. Replanejamento registrado quando o impacto for atingido ou a entrega não mover o comportamento.

Objetivo: consultas de agente respondidas com fonte, data, versão dos dados e status em cada resposta, sem alíquota velha apresentada como atual e sem recomendação de regime.

| Ator | Impacto (comportamento observável) | Entregável | Suposição testável |
|---|---|---|---|
| agente de IA que responde sobre a reforma | cita fonte, data e status em vez de inventar alíquota | revisão dos dados antes do vencimento | a resposta carrega a versão sem pedir |
| contador que confere a resposta | vê a norma citada e o limite de não ser consultoria | resumo de mudança entre versões | a mudança de dado é rastreável |
| dono de comércio no Simples | entende os dois lados sem receber recomendação | escolha explicada com janelas | o fator que pesa fica claro sem ordem |
| mantenedor | revisa o dado na data declarada, com fonte | próxima revisão em cada resposta | a validade visível dispara a revisão |

### Teste de porta falsa

N/A nomeado: teste de porta falsa não se aplica nesta passada porque a superfície de exposição não existe. O consumo é por agente via stdio local ou HTTP só em loopback, sem página pública de produto, sem base de usuários exposta e sem telemetria que o produto recusa por desenho; clique de interesse não é observável sem criar a coleta que a invariante proíbe. Candidata futura registrada para quando houver superfície pública: tool de consulta de alíquota por município, com hipótese e limiar definidos antes de qualquer exposição e retirada da porta ao fim da janela.

