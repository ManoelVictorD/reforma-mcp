// elevacao.test.ts — onda 7 (16/12/2026, piso A85/A88/A89): snapshot
// estrutural da página, guarda anti-innerHTML dinâmico e teto de monolito
// de UI (<=800 linhas). Axe/visual/performance rodam em
// scripts/elevacao-ui.mjs no CI; coverage/mutação têm comandos próprios.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const RAIZ = process.cwd();
const SCAN = ["src", "public"];
const HTML = "public/playground.html";

function arquivos(dir: string): string[] {
  const out: string[] = [];
  for (const nome of readdirSync(join(RAIZ, dir))) {
    const rel = `${dir}/${nome}`;
    if (statSync(join(RAIZ, rel)).isDirectory()) out.push(...arquivos(rel));
    else out.push(rel);
  }
  return out;
}

describe("elevação onda 7", () => {
  it("snapshot estrutural da página (ids em ordem, um h1)", () => {
    const html = readFileSync(join(RAIZ, HTML), "utf8");
    const ids = [...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]);
    expect(ids).toMatchSnapshot();
    expect((html.match(/<h1[ >]/g) ?? []).length).toBeLessThanOrEqual(1);
    expect(html).toContain('lang="pt-BR"');
  });

  it("nenhum innerHTML dinâmico/eval em src (texto via textContent/JSX)", () => {
    for (const dir of SCAN) {
      for (const rel of arquivos(dir)) {
        if (!/\.(ts|tsx|js|mjs)$/.test(rel) || /\.test\./.test(rel)) continue;
        const codigo = readFileSync(join(RAIZ, rel), "utf8")
          .replace(/\/\*[\s\S]*?\*\//g, "")
          .replace(/\/\/.*$/gm, "");
        expect(codigo, rel).not.toMatch(/\.(innerHTML|outerHTML)\s*\+?=/);
        expect(codigo, rel).not.toMatch(/insertAdjacentHTML\s*\(/);
        expect(codigo, rel).not.toMatch(/\beval\s*\(/);
        expect(codigo, rel).not.toContain("dangerouslySetInnerHTML");
      }
    }
  });

  it("regressão 17/12: erro da API limpa o 'Carregando os dados…' do cabeçalho", () => {
    const js = readFileSync(join(RAIZ, "public/playground.js"), "utf8");
    expect(js).toContain('getElementById("meta-dados").textContent =');
    expect(js).toContain("Não foi possível carregar os dados agora");
  });
  it("regressão AUD-09 17/12: <pre> rolável é focável (axe scrollable-region-focusable)", () => {
    const js = readFileSync(join(RAIZ, "public/playground.js"), "utf8");
    expect(js).toContain("pre.tabIndex = 0");
    const html = readFileSync(join(RAIZ, HTML), "utf8");
    expect(html).not.toContain("<pre><code>");
  });
  it("regressão AUD-04 19/12/2026: erro em lista vira li, nunca p dentro de ol (axe list)", () => {
    const js = readFileSync(join(RAIZ, "public/playground.js"), "utf8");
    expect(js).toContain('container.tagName === "UL" || container.tagName === "OL" ? "li" : "p"');
    expect(js).not.toContain('appendChild(el("p", "erro-msg"');
  });
  it("nenhum arquivo de UI acima de 800 linhas (A89)", () => {
    for (const dir of SCAN) {
      for (const rel of arquivos(dir)) {
        if (!/\.(tsx|jsx|html)$/.test(rel) || /\.test\./.test(rel)) continue;
        const linhas = readFileSync(join(RAIZ, rel), "utf8").split("\n").length;
        expect(linhas, rel).toBeLessThanOrEqual(800);
      }
    }
  });
});
