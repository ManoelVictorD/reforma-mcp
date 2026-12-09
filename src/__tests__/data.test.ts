import { describe, expect, it } from "vitest";
import { loadData, getData, provenance } from "../data.js";
import { reformaDataSchema } from "../data.js";

/**
 * Validação do JSON versionado: o dado é a fonte de verdade das tools,
 * então o esquema é testado com rigor — qualquer campo fora do esperado
 * (alíquota sem fonte, código com CST inconsistente, ano fora da
 * transição) falha aqui, antes de chegar a qualquer tool.
 */
describe("data/reforma.json", () => {
  const data = loadData();

  it("carrega e valida contra o esquema Zod", () => {
    expect(reformaDataSchema.safeParse(data).success).toBe(true);
  });

  it("meta tem versão, datas e aviso", () => {
    expect(data.meta.versao).toBe("1.0.0");
    expect(data.meta.atualizado_em).toBe("2026-12-07");
    expect(data.meta.proxima_revisao_em).toBe("2026-12-16");
    expect(data.meta.aviso).toMatch(/não consultoria tributária/i);
    expect(data.meta.fontes_gerais.length).toBeGreaterThanOrEqual(5);
  });

  it("linha do tempo cobre 2026–2033, ordenada, com fonte e status em cada evento", () => {
    const datas = data.linha_do_tempo.map((e) => e.data);
    const ordenadas = [...datas].sort();
    expect(datas).toEqual(ordenadas);
    expect(data.linha_do_tempo.length).toBeGreaterThanOrEqual(15);
    for (const e of data.linha_do_tempo) {
      expect(e.fonte.length).toBeGreaterThan(0);
      expect(["oficial", "previsao", "expectativa"]).toContain(e.status);
      expect(e.id.length).toBeGreaterThan(0);
    }
    expect(data.linha_do_tempo.some((e) => e.id === "senado-cbs-2026-12-15")).toBe(true);
    expect(data.linha_do_tempo.some((e) => e.id === "transicao-2033")).toBe(true);
  });

  it("alíquotas cobrem 2026–2033; 2027 tem CBS 11,2% e IBS 0,1%", () => {
    const anos = data.aliquotas.map((a) => a.ano);
    expect(anos).toEqual([2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033]);
    const a2027 = data.aliquotas.find((a) => a.ano === 2027);
    expect(a2027?.cbs_pct).toBe(11.2);
    expect(a2027?.ibs_estadual_pct).toBe(0.05);
    expect(a2027?.ibs_municipal_pct).toBe(0.05);
    expect(a2027?.total_iva_pct).toBe(11.3);
    expect(a2027?.status).toBe("oficial");
    // De 2029 em diante não há alíquota numérica fechada: é estimativa.
    for (const a of data.aliquotas.filter((x) => x.ano >= 2029)) {
      expect(a.cbs_pct).toBeNull();
      expect(a.status).toBe("estimativa");
      expect(a.observacao).toMatch(/ESTIMATIVA/);
    }
    // Transição ICMS/ISS: 90/80/70/60/0.
    const icms = Object.fromEntries(
      data.aliquotas.map((a) => [a.ano, a.icms_iss_pct]),
    );
    expect(icms).toMatchObject({ 2029: 90, 2030: 80, 2031: 70, 2032: 60, 2033: 0 });
  });

  it("cClassTrib: 26 códigos, todos com 6 dígitos e CST consistente", () => {
    expect(data.cclasstrib.codigos.length).toBe(26);
    expect(data.cclasstrib.total_codigos).toBe(173);
    expect(data.cclasstrib.tabela).toMatch(/v1\.71/);
    const vistos = new Set<string>();
    for (const c of data.cclasstrib.codigos) {
      expect(c.codigo).toMatch(/^\d{6}$/);
      expect(c.codigo.startsWith(c.cst)).toBe(true);
      expect(vistos.has(c.codigo)).toBe(false);
      vistos.add(c.codigo);
      expect(c.base_legal.length).toBeGreaterThan(0);
    }
    expect(vistos.has("000001")).toBe(true);
    expect(vistos.has("200003")).toBe(true);
    expect(vistos.has("410002")).toBe(true);
  });

  it("Simples tem as 2 opções, janelas e regras", () => {
    expect(data.simples.opcoes.map((o) => o.id).sort()).toEqual([
      "das",
      "regime_regular",
    ]);
    for (const o of data.simples.opcoes) {
      expect(o.vantagens.length).toBeGreaterThanOrEqual(1);
      expect(o.desvantagens.length).toBeGreaterThanOrEqual(1);
    }
    expect(data.simples.janelas.length).toBeGreaterThanOrEqual(3);
    expect(data.simples.regras.join(" ")).toMatch(/irretratável/);
  });

  it("split payment tem as fases de 02/08/2027 e 04/10/2027 como previsão", () => {
    const disp = data.split_payment.fases.find(
      (f) => f.id === "disponivel-2027-08-02",
    );
    expect(disp?.status).toBe("previsao");
    expect(disp?.meios).toContain("pix_qr_estatico");
    const ampl = data.split_payment.fases.find(
      (f) => f.id === "ampliacao-2027-10-04",
    );
    expect(ampl?.status).toBe("previsao");
    const obr = data.split_payment.fases.find(
      (f) => f.id === "obrigatoriedade-b2b-2028",
    );
    expect(obr?.status).toBe("expectativa");
    expect(data.split_payment.regras.join(" ")).toMatch(/3 dias úteis/);
  });

  it("provenance() traz versão, data e aviso em toda resposta", () => {
    const p = provenance();
    expect(p.dados_versao).toBe("1.0.0");
    expect(p.atualizado_em).toBe("2026-12-07");
    expect(p.aviso).toMatch(/contador/);
  });

  it("getData() retorna o mesmo objeto carregado", () => {
    expect(getData()).toBe(data);
  });
});
