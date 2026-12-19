// Regressao 2026-12-19: o job de console silencioso reprovou com uma
// mensagem do navegador porque o playground referencia elevacao-a11y.css,
// mas o servidor nao servia esse arquivo estatico e respondia JSON, o que
// o navegador recusou como folha de estilo. Este teste trava a rota.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("regressao console css 2026-12-19", () => {
  it("todo css referenciado pelo playground e servido como text/css", () => {
    const html = readFileSync(
      new URL("../../public/playground.html", import.meta.url),
      "utf8",
    );
    const servidor = readFileSync(
      new URL("../http-server.ts", import.meta.url),
      "utf8",
    );
    const referencias = [...html.matchAll(/href="([^"]+\.css)"/g)].map(
      (m) => (m[1] ?? "").replace(/^\//, ""),
    );
    expect(referencias.length).toBeGreaterThan(0);
    for (const referencia of referencias) {
      expect(servidor).toContain(`"/${referencia}"`);
    }
    expect(servidor).toContain('"/elevacao-a11y.css"');
  });
});
