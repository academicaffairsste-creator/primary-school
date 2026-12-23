import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    // Cố định múi giờ để test mốc giờ ngày/đêm ổn định trên mọi máy
    env: { TZ: "Asia/Ho_Chi_Minh" },
  },
});
