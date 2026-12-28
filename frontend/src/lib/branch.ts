export type BranchSlug = "tere" | "tlaquepaque" | "zapopan";

export interface BranchOption {
  id: BranchSlug;
  name: string;
  address: string;
}

export const BRANCH_OPTIONS: readonly BranchOption[] = [
  { id: "tere", name: "Tere", address: "Juan Álvarez 1430A" },
  { id: "tlaquepaque", name: "Tlaquepaque", address: "Porvenir 275" },
  { id: "zapopan", name: "Zapopan", address: "Emiliano Zapata 40" },
];

export const LEGACY_DB_NAME = "polleria";
export const LEGACY_BRANCH_ID: BranchSlug = "tlaquepaque";

export function branchDbName(branchId: string): string {
  return `polleria:${branchId}`;
}

export function isBranchSlug(value: string): value is BranchSlug {
  return value === "tere" || value === "tlaquepaque" || value === "zapopan";
}

/** Devuelve la sucursal solo si el nombre corresponde a una base por sucursal. */
export function branchIdFromDbName(name: string): BranchSlug | null {
  const prefix = "polleria:";
  if (!name.startsWith(prefix)) return null;
  const candidate = name.slice(prefix.length);
  return isBranchSlug(candidate) ? candidate : null;
}

export function branchById(branchId: string): BranchOption | null {
  return BRANCH_OPTIONS.find((branch) => branch.id === branchId) ?? null;
}
