import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/__tests__/**/*.test.ts"],
    coverage: {
      provider: "v8",
      reportOnFailure: true,
      reporter: ["text", "html"],
      include: ["src/**/*.ts"],
      exclude: ["src/stdio.ts", "src/http-server.ts", "src/check-data.ts", "src/__tests__/**", '**/*.test.*', '**/__tests__/**'],
      // Elevação onda 7 (16/12/2026): thresholds ratchet no piso medido; meta >=90/85/90/90.
      thresholds: { statements: 95, branches: 91, functions: 97, lines: 96 },
    },
  },
});
