import Dexie from "dexie";
import { afterEach, describe, expect, it } from "vitest";

import {
  BackupBranchMismatchError,
  buildBackup,
  restoreBackup,
  validateBackup,
} from "@/lib/backup";
import { createDb, type PolleriaDb } from "@/lib/db";
import type { BackupPayload } from "@/types/backup";

const openDbs: PolleriaDb[] = [];

function branchDb(name: string): PolleriaDb {
  const db = createDb(name);
  openDbs.push(db);
  return db;
}

afterEach(async () => {
  for (const db of openDbs.splice(0)) {
    db.close();
    await Dexie.delete(db.name);
  }
});

function emptyBackup(overrides: Partial<BackupPayload> = {}): BackupPayload {
  return {
    format: "polleria-backup",
    version: 1,
    exportedAt: "2026-12-28T18:00:00.000Z",
    counts: { tickets: 0, outbox: 0, cashCuts: 0, dailyPrices: 0 },
    lastLocalFolio: 0,
    tickets: [],
    outbox: [],
    cashCuts: [],
    dailyPrices: [],
    ...overrides,
  };
}

describe("respaldo identificado por sucursal", () => {
  it("buildBackup incluye la sucursal de la base activa", async () => {
    const backup = await buildBackup(branchDb("polleria:tere"));

    expect(backup.branchId).toBe("tere");
    expect(validateBackup(backup).ok).toBe(true);
  });

  it("bloquea restaurar un respaldo de otra sucursal", async () => {
    const backup = emptyBackup({ branchId: "tere" });
    const zapopan = branchDb("polleria:zapopan");

    await expect(restoreBackup(zapopan, backup)).rejects.toBeInstanceOf(
      BackupBranchMismatchError,
    );
  });

  it("permite restaurar en la misma sucursal", async () => {
    const backup = emptyBackup({ branchId: "tere" });
    const tere = branchDb("polleria:tere");

    const result = await restoreBackup(tere, backup);

    expect(result.tickets).toEqual({ added: 0, skipped: 0 });
  });

  it("trata un respaldo sin sucursal como legado de Tlaquepaque", async () => {
    const legacy = emptyBackup();
    const tere = branchDb("polleria:tere");
    const tlaquepaque = branchDb("polleria:tlaquepaque");

    await expect(restoreBackup(tere, legacy)).rejects.toBeInstanceOf(
      BackupBranchMismatchError,
    );
    await expect(restoreBackup(tlaquepaque, legacy)).resolves.toBeDefined();
  });

  it("rechaza un branchId desconocido al validar", () => {
    const result = validateBackup({ ...emptyBackup(), branchId: "otra" });

    expect(result.ok).toBe(false);
  });
});
