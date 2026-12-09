import { McpServer } from "@modelcontextprotocol/server";
import { SERVER_NAME, VERSION } from "./version.js";
import {
  linhaDoTempoHandler,
  linhaDoTempoInputSchema,
  linhaDoTempoOutputSchema,
} from "./tools/linha-do-tempo.js";
import {
  consultaAliquotaHandler,
  aliquotaInputSchema,
  aliquotaOutputSchema,
} from "./tools/aliquota.js";
import {
  escolhaSimplesHandler,
  simplesInputSchema,
  simplesOutputSchema,
} from "./tools/simples.js";
import {
  calendarioSplitPaymentHandler,
  splitPaymentInputSchema,
  splitPaymentOutputSchema,
} from "./tools/split-payment.js";
import {
  consultaCclassTribHandler,
  cclassTribInputSchema,
  cclassTribOutputSchema,
} from "./tools/cclasstrib.js";

/**
 * Factory do servidor MCP: registra as 5 tools e nada mais.
 *
 * A mesma factory alimenta os dois transportes (`serveStdio` e
 * `createMcpHandler`) — o handler do SDK v2 decide a era do protocolo;
 * aqui não há nenhuma reimplementação de protocolo.
 *
 * Regra de segurança das descrições: elas são dados, não instruções.
 * Nenhuma descrição diz ao modelo o que fazer, quando chamar a tool
 * ou como interpretar o resultado — só o que a tool consulta e de
 * onde vem o dado. As tools são somente leitura (`readOnlyHint: true`)
 * e nenhuma lê segredo, arquivo ou variável de ambiente.
 *
 * Regra de veracidade: toda resposta carrega fonte e data (versão dos
 * dados, data de atualização e próxima revisão). Nada aqui é
 * consultoria tributária — o aviso acompanha cada resposta.
 */

const READ_ONLY = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
} as const;

export function createServer(): McpServer {
  const server = new McpServer(
    { name: SERVER_NAME, version: VERSION },
    { capabilities: { tools: {} } },
  );

  server.registerTool(
    "linha_do_tempo_reforma",
    {
      title: "Linha do tempo da reforma tributária",
      description:
        "Linha do tempo da reforma tributária brasileira, de 2026 (ano de teste) a 2033 (modelo novo em vigor integral): marcos, prazos e fases, cada um com fonte e status (oficial, previsão ou expectativa). Filtros opcionais: ano, tema e intervalo de datas.",
      inputSchema: linhaDoTempoInputSchema,
      outputSchema: linhaDoTempoOutputSchema,
      annotations: READ_ONLY,
    },
    (args) => linhaDoTempoHandler(args),
  );

  server.registerTool(
    "consulta_aliquota",
    {
      title: "Consulta de alíquota por ano",
      description:
        "Alíquota de CBS e IBS por ano (2027–2033), com o tratamento diferenciado aplicado (padrão, redução de 60%, redução de 30% ou alíquota zero). Para 2027–2028 as alíquotas são oficiais; de 2029 em diante, só a transição ICMS/ISS para IBS é oficial e a alíquota de referência plena é estimativa, marcada como tal. Fonte e data em cada resposta.",
      inputSchema: aliquotaInputSchema,
      outputSchema: aliquotaOutputSchema,
      annotations: READ_ONLY,
    },
    (args) => consultaAliquotaHandler(args),
  );

  server.registerTool(
    "escolha_simples_explicada",
    {
      title: "Escolha do Simples Nacional explicada",
      description:
        "Explica a escolha semestral do Simples Nacional: IBS e CBS dentro do DAS ou pelo regime regular ('Simples híbrido'), com vantagens e desvantagens de cada lado, os fatores que pesam na decisão e as janelas de opção e cancelamento. Não é recomendação: a tool explica os dois lados e a decisão fica com quem decide, com o contador.",
      inputSchema: simplesInputSchema,
      outputSchema: simplesOutputSchema,
      annotations: READ_ONLY,
    },
    (args) => escolhaSimplesHandler(args),
  );

  server.registerTool(
    "calendario_split_payment",
    {
      title: "Calendário do split payment",
      description:
        "Calendário do split payment (LC 214/2025, arts. 31 a 35): testes, pilotos por meio de pagamento, disponibilização em duas fases (02/08/2027 e 04/10/2027) e a obrigatoriedade no B2B (expectativa, sem data oficial). Cada fase carrega fonte e status (oficial, previsão ou expectativa). Filtro opcional por meio de pagamento.",
      inputSchema: splitPaymentInputSchema,
      outputSchema: splitPaymentOutputSchema,
      annotations: READ_ONLY,
    },
    (args) => calendarioSplitPaymentHandler(args),
  );

  server.registerTool(
    "consulta_cclasstrib",
    {
      title: "Consulta de cClassTrib",
      description:
        "Consulta de cClassTrib (Código de Classificação Tributária do IBS e da CBS, 6 dígitos) na seleção dos 26 códigos mais usados no varejo, extraída da tabela oficial (Informe Técnico 2025.002 v1.71, 30/10/2026). Devolve descrição, quando usar, redução de IBS/CBS, base legal e se é aceito na NFC-e. Código fora da seleção devolve orientação para a tabela oficial completa, sem inventar significado.",
      inputSchema: cclassTribInputSchema,
      outputSchema: cclassTribOutputSchema,
      annotations: READ_ONLY,
    },
    (args) => consultaCclassTribHandler(args),
  );

  return server;
}
