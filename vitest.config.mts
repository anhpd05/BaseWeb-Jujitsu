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
      // Phạm vi đo: tầng API (gọi BE, đổi dữ liệu), logic dùng chung (lib, gồm cả tầng HTTP), store toàn cục, component
      // dùng chung và các feature có test (model thuần, màn có tương tác). Không đo trang, CSS, mock lớn.
      include: [
        "src/api/**/*.ts",
        "src/lib/**",
        "src/store/**",
        "src/components/ui/**",
        "src/components/layout/Access.tsx",
        "src/components/layout/withAccess.tsx",
        "src/features/competition/schedule/model.ts",
        "src/features/competition/events/model.ts",
        "src/features/competition/athletes/**",
        "src/features/identity/auth/register.ts",
        "src/features/identity/auth/components/RegisterView.tsx",
        "src/features/identity/missions/**",
        "src/mocks/identity/missions.ts",
      ],
      exclude: ["src/**/*.test.{ts,tsx}", "src/lib/dai-hoi-assets.ts", "src/components/ui/icons.ts", "src/components/ui/index.ts"],
      thresholds: { lines: 50, statements: 50, functions: 50 },
    },
  },
});
