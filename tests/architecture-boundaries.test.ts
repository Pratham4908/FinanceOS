import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "@jest/globals";
import { getMerchantIcon } from "../lib/merchantIcons";

describe("Project Architecture & Clean Boundaries", () => {
  const root = path.resolve(__dirname, "..");

  it("centralizes merchant icon resolution cleanly without screen duplication", () => {
    expect(getMerchantIcon("Swiggy", "Other")).toBe("fast-food-outline");
    expect(getMerchantIcon(undefined, "Food & Dining")).toBe("fast-food-outline");
    expect(getMerchantIcon("Spotify", "Subscriptions")).toBe("play-circle-outline");
    expect(getMerchantIcon("Transfer to Vault", "Savings Sweep")).toBe("swap-horizontal-outline");

    const homeSrc = fs.readFileSync(path.join(root, "app/(tabs)/home.tsx"), "utf8");
    const swipeSrc = fs.readFileSync(path.join(root, "components/SwipeableTransactionItem.tsx"), "utf8");
    expect(homeSrc).toContain("@/lib/merchantIcons");
    expect(swipeSrc).toContain("@/lib/merchantIcons");
    expect(homeSrc).not.toMatch(/const getMerchantIcon\s*=/);
    expect(swipeSrc).not.toMatch(/const getMerchantIcon\s*=/);
  });

  it("keeps modular store decomposition and canonical barrels wired cleanly", () => {
    expect(fs.existsSync(path.join(root, "lib/storeModules/types.ts"))).toBe(true);
    expect(fs.existsSync(path.join(root, "lib/storeModules/demoData.ts"))).toBe(true);
    expect(fs.existsSync(path.join(root, "lib/storeModules/persistence.ts"))).toBe(true);
    expect(fs.existsSync(path.join(root, "lib/domain/index.ts"))).toBe(true);
    expect(fs.existsSync(path.join(root, "lib/smsPresets.ts"))).toBe(true);
  });

  it("never imports server-only Supabase Edge Functions or Vercel API routes into client UI modules", () => {
    const clientDirs = ["app", "components", "lib", "constants"];
    const collect = (dir: string): string[] =>
      fs.existsSync(dir)
        ? fs.readdirSync(dir).flatMap((entry) => {
            const full = path.join(dir, entry);
            if (fs.statSync(full).isDirectory()) return collect(full);
            return /\.(ts|tsx|js|jsx)$/.test(entry) ? [full] : [];
          })
        : [];

    for (const rel of clientDirs) {
      for (const file of collect(path.join(root, rel))) {
        const content = fs.readFileSync(file, "utf8");
        expect(content).not.toMatch(/supabase\/functions|from\s+["'].*api\/advisor/);
      }
    }
  });

  it("keeps root and documentation free of obsolete phase/legacy audit clutter", () => {
    expect(fs.existsSync(path.join(root, "AUDIT_REPORT.md"))).toBe(false);
    expect(fs.existsSync(path.join(root, "push-to-github.bat"))).toBe(false);

    const readme = fs.readFileSync(path.join(root, "README.md"), "utf8");
    const arch = fs.readFileSync(path.join(root, "docs/ARCHITECTURE.md"), "utf8");
    expect(readme).toContain("Wealth Advisor");
    expect(readme).not.toContain("gemini-copilot");
    expect(arch).not.toContain("accountAggregator.ts");
    expect(arch).not.toContain("panSync.ts");
  });
});
