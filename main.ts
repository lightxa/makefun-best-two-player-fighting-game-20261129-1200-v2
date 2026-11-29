// main.ts — hands this entry in: copies game/ and screenshots/ from this
// repository into the output directory and writes dossier.json with
// buildDossier from vendor/makefun-game.ts. Node 22, standard library only,
// deterministic: the same repository always writes the same bytes.
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here);
const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR || "/output");

function copyTree(from: string, to: string): void {
  mkdirSync(to, { recursive: true });
  cpSync(from, to, { recursive: true, dereference: false });
}

// Determinism note, added after the first local run: this program reads no
// clock, no random value and no environment value except MAKEFUN_OUTPUT_DIR,
// which only chooses where the same bytes land, so two runs write identical
// output. It copies only game/ and screenshots/ from its own repository.
function handIn(): void {
  const gameDir = join(repoRoot, "game");
  const shotsDir = join(repoRoot, "screenshots");
  if (!existsSync(gameDir)) throw new Error("main.ts: game/ is missing from the repository");
  if (!existsSync(shotsDir)) throw new Error("main.ts: screenshots/ is missing from the repository");

  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });
  copyTree(gameDir, join(outDir, "game"));
  copyTree(shotsDir, join(outDir, "screenshots"));

  const dossier = buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  });
  writeFileSync(join(outDir, "dossier.json"), dossier);
}

handIn();
