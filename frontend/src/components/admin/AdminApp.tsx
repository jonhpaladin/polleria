import { useEffect, useState } from "react";

import { AdminDialog } from "@/components/pos/AdminDialog";
import { DailyPricesTab } from "@/components/pos/DailyPricesTab";
import { HistoryTab } from "@/components/pos/HistoryTab";
import { BrandMark } from "@/components/ui/BrandMark";
import { fetchAdminCatalog } from "@/lib/adminApi";
import type { Session } from "@/lib/auth";
import { BRANCH_OPTIONS, type BranchSlug } from "@/lib/branch";
import {
  buildBaseDailyPrices,
  businessDate,
  parseDailyPrice,
} from "@/lib/dailyPrices";
import { fetchDailyPriceSheet, saveRemoteDailyPriceSheet } from "@/lib/dailyPricesApi";
import { formatCents, parseMoneyToCents } from "@/lib/money";
import { fetchDailyReport } from "@/lib/reportsApi";
import { fetchRemoteSales } from "@/lib/salesHistoryApi";
import type { Catalog, Cents } from "@/types/catalog";
import type { DailyPrice, DailyPriceDraft, RemoteDailyPriceSheet } from "@/types/dailyPrice";
import type { RemoteDailyReport } from "@/types/report";

interface AdminAppProps {
  session: Session;
  onLogout: () => void | Promise<void>;
  authExpired?: boolean;
  onReauth?: () => void;
}

type AdminTab = "resumen" | "historial" | "precios" | "catalogo";
type BranchSelection = BranchSlug | "";

function selectedBranchLabel(branchId: BranchSelection): string {
  if (!branchId) return "Todas las sucursales";
  return BRANCH_OPTIONS.find((branch) => branch.id === branchId)?.name ?? branchId;
}

function AdminSummary({ branchId }: { branchId: BranchSlug | null }) {
  const [date, setDate] = useState(() => businessDate(new Date()));
  const [report, setReport] = useState<RemoteDailyReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      setLoading(true);
      setError(null);
      void fetchDailyReport(date, { branchId })
        .then((result) => {
          if (!active) return;
          setReport(result);
          if (result === null) {
            setError("No se pudo consultar el reporte remoto. Revisa la sesión o la conexión.");
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [branchId, date]);

  const totalCents = parseMoneyToCents(report?.total ?? "0.00");
  const averageCents: Cents =
    report && report.ticket_count > 0
      ? (Math.floor(totalCents / report.ticket_count) as Cents)
      : (0 as Cents);

  return (
    <section aria-labelledby="admin-summary-title" className="space-y-4 px-4 pb-24 pt-4">
      <div>
        <h2 id="admin-summary-title" className="text-xl font-black text-stone-900">
          Resumen de ventas
        </h2>
        <p className="mt-1 text-sm text-stone-600">
          {selectedBranchLabel(branchId ?? "")} · solo ventas sincronizadas. Los cortes de caja
          locales de cada tablet no se muestran aquí.
        </p>
      </div>

      <label className="block max-w-xs text-sm font-semibold text-stone-700">
        Día de negocio
        <input
          type="date"
          value={date}
          onChange={(event) => setDate(event.target.value)}
          className="mt-1 h-12 w-full rounded-lg border border-stone-300 bg-white px-3 text-base"
        />
      </label>

      {loading ? <p className="py-8 text-center text-stone-600">Cargando reporte…</p> : null}

      {error ? (
        <p role="alert" className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
          {error}
        </p>
      ) : null}

      {report && !loading ? (
        <>
          <div className="grid grid-cols-3 gap-2">
            <SummaryCard label="Tickets" value={String(report.ticket_count)} />
            <SummaryCard label="Total vendido" value={formatCents(totalCents)} />
            <SummaryCard label="Ticket promedio" value={formatCents(averageCents)} />
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-4">
            <h3 className="font-bold text-stone-900">Por método de pago</h3>
            <ul className="mt-2 space-y-1 text-sm">
              {[
                ["Efectivo", report.by_payment_method.cash ?? "0.00"],
                ["Tarjeta", report.by_payment_method.card ?? "0.00"],
                ["Transferencia", report.by_payment_method.transfer ?? "0.00"],
              ].map(([label, amount]) => (
                <li key={label} className="flex justify-between gap-2">
                  <span className="text-stone-600">{label}</span>
                  <span className="font-semibold tabular-nums text-stone-900">
                    {formatCents(parseMoneyToCents(amount ?? "0.00"))}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-4">
            <h3 className="font-bold text-stone-900">Por categoría</h3>
            {report.categories.length === 0 ? (
              <p className="mt-2 text-sm text-stone-600">Sin ventas en el día.</p>
            ) : (
              <ul className="mt-2 space-y-1 text-sm">
                {report.categories.map((category) => (
                  <li key={category.name} className="flex justify-between gap-2">
                    <span className="text-stone-600">{category.name}</span>
                    <span className="font-semibold tabular-nums text-stone-900">
                      {formatCents(parseMoneyToCents(category.total))}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-4">
            <h3 className="font-bold text-stone-900">Productos</h3>
            {report.products.length === 0 ? (
              <p className="mt-2 text-sm text-stone-600">Sin productos vendidos.</p>
            ) : (
              <ul className="mt-2 space-y-1 text-sm">
                {report.products.slice(0, 12).map((product) => (
                  <li key={product.product_id} className="flex justify-between gap-2">
                    <span className="min-w-0 truncate text-stone-600">
                      {product.name}
                      <span className="ml-1 text-xs text-stone-400">
                        {product.unit === "kg"
                          ? `${(product.grams / 1000).toFixed(3)} kg`
                          : `${product.pieces} pza`}
                      </span>
                    </span>
                    <span className="shrink-0 font-semibold tabular-nums text-stone-900">
                      {formatCents(parseMoneyToCents(product.total))}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      ) : null}
    </section>
  );
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-stone-200 bg-white p-3">
      <p className="text-lg font-black tabular-nums text-brand-700">{value}</p>
      <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">{label}</p>
    </div>
  );
}

function mapRemoteSheet(
  sheet: RemoteDailyPriceSheet,
  catalog: Catalog,
  date: string,
): DailyPrice[] {
  const base = buildBaseDailyPrices(catalog, date, new Date().toISOString());
  const remoteByProduct = new Map(sheet.rows.map((row) => [row.product_id, row]));
  const merged = base.map((row) => {
    const remote = remoteByProduct.get(row.productId);
    if (!remote) return row;
    return {
      ...row,
      unit: remote.unit,
      normalPriceCents: parseMoneyToCents(remote.normal_price),
      promotionPriceCents:
        remote.promotion_price === null ? null : parseMoneyToCents(remote.promotion_price),
      wholesalePriceCents:
        remote.wholesale_price === null ? null : parseMoneyToCents(remote.wholesale_price),
      updatedAtUtc: remote.updated_at_utc,
    };
  });
  const known = new Set(merged.map((row) => row.productId));
  for (const remote of sheet.rows) {
    if (known.has(remote.product_id)) continue;
    merged.push({
      id: `${date}:${remote.product_id}`,
      businessDate: date,
      productId: remote.product_id,
      unit: remote.unit,
      normalPriceCents: parseMoneyToCents(remote.normal_price),
      promotionPriceCents:
        remote.promotion_price === null ? null : parseMoneyToCents(remote.promotion_price),
      wholesalePriceCents:
        remote.wholesale_price === null ? null : parseMoneyToCents(remote.wholesale_price),
      updatedAtUtc: remote.updated_at_utc,
    });
  }
  return merged;
}

function AdminDailyPrices({ branchId }: { branchId: BranchSlug | null }) {
  const [date, setDate] = useState(() => businessDate(new Date()));
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [rows, setRows] = useState<DailyPrice[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!branchId) return;
    let active = true;
    const timer = window.setTimeout(() => {
      setLoading(true);
      setError(null);
      void Promise.all([
        fetchAdminCatalog({ branchId }),
        fetchDailyPriceSheet(date, { branchId }),
      ])
        .then(([nextCatalog, sheetResult]) => {
          if (!active) return;
          setCatalog(nextCatalog);
          if (sheetResult.error) {
            setError("No se pudo consultar la hoja remota; se muestran los precios base.");
            setRows(buildBaseDailyPrices(nextCatalog, date, new Date().toISOString()));
            return;
          }
          setRows(
            sheetResult.sheet
              ? mapRemoteSheet(sheetResult.sheet, nextCatalog, date)
              : buildBaseDailyPrices(nextCatalog, date, new Date().toISOString()),
          );
        })
        .catch(() => {
          if (active) setError("No se pudieron cargar los precios de la sucursal.");
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [branchId, date]);

  if (!branchId) {
    return (
      <p className="px-4 py-10 text-center text-sm text-stone-600">
        Elige una sucursal arriba para consultar o editar sus precios del día.
      </p>
    );
  }

  async function save(drafts: readonly DailyPriceDraft[]): Promise<boolean> {
    if (!catalog || !branchId) return false;
    setSaving(true);
    setError(null);
    try {
      const units = new Map(catalog.products.map((product) => [product.id, product.unit]));
      const nowIso = new Date().toISOString();
      const nextRows: DailyPrice[] = drafts.map((draft) => {
        const normal = parseDailyPrice(draft.normal);
        if (normal === null) throw new Error("Falta el precio normal");
        const productId = draft.productId;
        return {
          id: `${date}:${productId}`,
          businessDate: date,
          productId,
          unit: units.get(productId) ?? "piece",
          normalPriceCents: normal,
          promotionPriceCents: parseDailyPrice(draft.promotion),
          wholesalePriceCents: parseDailyPrice(draft.wholesale),
          updatedAtUtc: nowIso,
        };
      });
      const failure = await saveRemoteDailyPriceSheet(date, nextRows, { branchId });
      if (failure) {
        setError(
          failure === "auth"
            ? "La sesión venció; inicia sesión de nuevo."
            : "No se pudo guardar la hoja remota. Intenta de nuevo.",
        );
        return false;
      }
      setRows(nextRows);
      return true;
    } catch {
      setError("Revisa los precios capturados; hay un valor inválido.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="px-4 pt-4">
        <label className="block max-w-xs text-sm font-semibold text-stone-700">
          Día de negocio
          <input
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
            className="mt-1 h-12 w-full rounded-lg border border-stone-300 bg-white px-3 text-base"
          />
        </label>
      </div>
      <DailyPricesTab
        key={`${branchId}:${date}`}
        catalog={catalog}
        rows={rows}
        businessDate={date}
        loading={loading}
        saving={saving}
        canSave={catalog !== null && !loading}
        error={error}
        onSave={save}
      />
    </div>
  );
}

/** Shell de administrador: solo consulta y edición de precios, sin venta ni Dexie. */
export function AdminApp({
  session,
  onLogout,
  authExpired = false,
  onReauth,
}: AdminAppProps) {
  const [tab, setTab] = useState<AdminTab>("resumen");
  const [branch, setBranch] = useState<BranchSelection>("");
  const [catalogOpen, setCatalogOpen] = useState(false);
  const branchSlug = branch === "" ? null : branch;

  const tabs: { id: AdminTab; label: string }[] = [
    { id: "resumen", label: "Resumen" },
    { id: "historial", label: "Historial" },
    { id: "precios", label: "Precios del día" },
    { id: "catalogo", label: "Catálogo y precios" },
  ];

  return (
    <div className="min-h-dvh overflow-x-hidden bg-cream-50">
      <header className="sticky top-0 z-20 border-b border-stone-200 bg-white/95 backdrop-blur">
        <div className="h-1.5 bg-brand-600" aria-hidden="true" />
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid size-12 shrink-0 place-items-center rounded-full bg-accent-300">
              <BrandMark className="size-10" />
            </span>
            <div className="min-w-0">
              <p className="text-[0.65rem] font-bold uppercase tracking-[0.18em] text-brand-700">
                Pollería El Wero · Administrador
              </p>
              <h1 className="truncate text-xl font-black leading-none tracking-tight text-brand-700">
                {session.user.username}
              </h1>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2 text-sm font-semibold text-stone-700">
              <span className="sr-only">Sucursal</span>
              <select
                aria-label="Sucursal"
                value={branch}
                onChange={(event) => setBranch(event.target.value as BranchSelection)}
                className="h-12 rounded-lg border border-stone-300 bg-white px-3 text-base"
              >
                <option value="">Todas las sucursales</option>
                {BRANCH_OPTIONS.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.name}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={() => void onLogout()}
              className="min-h-12 rounded-full border border-stone-300 px-4 text-sm font-bold text-stone-700"
            >
              Cerrar sesión
            </button>
          </div>
        </div>
      </header>

      {authExpired ? (
        <div className="border-b border-amber-300 bg-amber-50">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2 text-sm text-amber-900">
            <p>La sesión venció o fue revocada; inicia sesión de nuevo para consultar datos.</p>
            {onReauth ? (
              <button
                type="button"
                onClick={onReauth}
                className="min-h-12 rounded-full bg-amber-900 px-4 font-bold text-white"
              >
                Iniciar sesión
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      <main className="mx-auto max-w-6xl">
        <nav aria-label="Secciones" className="border-b border-stone-200 py-3">
          <div className="mx-auto flex max-w-6xl gap-2 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {tabs.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={tab === item.id}
                onClick={() => setTab(item.id)}
                className={`min-h-12 shrink-0 whitespace-nowrap rounded-full px-5 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2 ${tab === item.id ? "bg-brand-600 text-white" : "bg-white text-stone-700 hover:bg-brand-50"}`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </nav>

        {tab === "resumen" ? <AdminSummary branchId={branchSlug} /> : null}
        {tab === "historial" ? (
          <HistoryTab
            key={branch || "all"}
            db={null}
            adminMode
            fetchRemote={(from, to) => fetchRemoteSales(from, to, { branchId: branchSlug })}
          />
        ) : null}
        {tab === "precios" ? <AdminDailyPrices branchId={branchSlug} /> : null}
        {tab === "catalogo" ? (
          <section className="space-y-3 px-4 pb-24 pt-4" aria-labelledby="admin-catalog-title">
            <h2 id="admin-catalog-title" className="text-xl font-black text-stone-900">
              Catálogo y precios
            </h2>
            <p className="text-sm text-stone-600">
              El catálogo de productos es compartido. Elige una sucursal arriba para editar sus
              precios; el estado activo/inactivo es global y solo lo cambia el administrador.
            </p>
            {branchSlug ? (
              <button
                type="button"
                onClick={() => setCatalogOpen(true)}
                className="min-h-12 rounded-lg bg-brand-600 px-5 font-bold text-white"
              >
                Editar catálogo de {selectedBranchLabel(branch)}
              </button>
            ) : (
              <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
                Selecciona Tere, Tlaquepaque o Zapopan para editar precios.
              </p>
            )}
          </section>
        ) : null}
      </main>

      {catalogOpen && branchSlug ? (
        <AdminDialog
          branchId={branchSlug}
          isAdmin
          onClose={() => setCatalogOpen(false)}
          onPublished={() => undefined}
        />
      ) : null}
    </div>
  );
}
