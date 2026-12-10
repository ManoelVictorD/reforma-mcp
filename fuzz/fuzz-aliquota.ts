// fuzz-aliquota.ts — A46 (fast-check): a tool `consulta_aliquota`
// (src/tools/aliquota.ts) recebe argumentos JSON do cliente MCP —
// entrada não confiável. Propriedades (do contrato da tool):
// - aliquotaInputSchema.safeParse NUNCA lança, qualquer que seja o JSON;
// - se a validação passa, consultaAliquota devolve um objeto que passa
//   em aliquotaOutputSchema, OU lança ToolError (erro esperado e
//   documentado: ano sem dado, tratamento inválido) — nenhuma outra
//   exceção escapa;
// - a resposta devolve o mesmo ano pedido.
// Roda SÓ no job `fuzz` (fuzz/vitest.fuzz.config.ts): o `npm test`
// padrão não pega este arquivo (sem sufixo .test).
import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import {
  aliquotaInputSchema,
  aliquotaOutputSchema,
  consultaAliquota,
} from '../src/tools/aliquota.js';
import { ToolError } from '../src/tool-handler.js';

const NUM_RUNS = Number(process.env.FUZZ_RUNS ?? 1000);

function checkResult(valor: unknown): void {
  // Invariante central: a validação Zod nunca lança — JSON estranho
  // vira safeParse falho, nunca exceção.
  const parsed = aliquotaInputSchema.safeParse(valor);
  if (!parsed.success) return;
  try {
    const out = consultaAliquota(parsed.data);
    expect(out.ano).toBe(parsed.data.ano);
    const checked = aliquotaOutputSchema.safeParse(out);
    expect(checked.success).toBe(true);
  } catch (error) {
    // Único erro admitido depois da validação: o ToolError documentado.
    expect(error).toBeInstanceOf(ToolError);
  }
}

describe('fuzz: consultaAliquota', () => {
  it('nunca lança fora do ToolError, para JSON arbitrário', () => {
    fc.assert(
      fc.property(fc.jsonValue(), (valor) => {
        checkResult(valor);
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it('nunca lança fora do ToolError, para objetos quase-válidos', () => {
    fc.assert(
      fc.property(
        fc.record({
          ano: fc.integer({ min: 2020, max: 2040 }),
          tratamento: fc.constantFrom(
            'padrao',
            'reducao_60',
            'reducao_30',
            'aliquota_zero',
            'invalido',
            '',
          ),
        }),
        (valor) => {
          checkResult(valor);
        },
      ),
      { numRuns: NUM_RUNS },
    );
  });

  it('responde 2027 padrão e rejeita 2026 (sanidade)', () => {
    const out = consultaAliquota({ ano: 2027 });
    expect(out.ano).toBe(2027);
    expect(aliquotaOutputSchema.safeParse(out).success).toBe(true);
    expect(aliquotaInputSchema.safeParse({ ano: 2026 }).success).toBe(false);
    expect(aliquotaInputSchema.safeParse({ ano: 2034 }).success).toBe(false);
  });
});
