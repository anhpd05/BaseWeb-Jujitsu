import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Test component/logic bằng Vitest + React Testing Library (jsdom). Chạy: `npm test`; coverage: `npm run test:coverage`.
export default defineConfig({
  plugins: [react()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./vitest.setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
    coverage: {
      provider: "v8",
      reporter: ["text-summary", "text"],
      // Phạm vi đo: lớp logic dùng chung và component dùng chung (nơi test có giá trị); không đo trang, CSS, mock lớn.
      include: ["src/lib/**", "src/components/ui/**", "src/components/layout/Access.tsx", "src/components/layout/withAccess.tsx", "src/features/identity/missions/**", "src/mocks/identity/missions.ts"],
      exclude: ["src/**/*.test.{ts,tsx}", "src/lib/http/**", "src/lib/dai-hoi-assets.ts", "src/components/ui/icons.ts", "src/components/ui/index.ts"],
      thresholds: { lines: 50, statements: 50 },
    },
  },
});
