import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { businessDate } from "@/lib/dailyPrices";
import { getDb, type PolleriaDb } from "@/lib/db";
import {
  filterTicketsByFolio,
  listTicketsBetween,
  mergeHistoryTickets,
  summarizeTickets,
} from "@/lib/historyRepository";
import { buildSalesCsv, downloadSalesCsv, salesCsvFileName } from "@/lib/salesCsv";
import {
  fetchRemoteSales,
  type RemoteSalesError,
  type RemoteSalesResult,
} from "@/lib/salesHistoryApi";
import type { HistoryTicket, LocalTicket, RemoteSale } from "@/types/sale";

const VISIBLE_LIMIT = 500;

export interface UseHistoryOptions {
  /** `null` desactiva la lectura local (modo admin); por defecto usa la base activa. */
  db?: PolleriaDb | null;
  fetchRemote?: (from: string, to: string) => Promise<RemoteSalesResult>;
}

export interface UseHistoryResult {
  from: string;
  to: string;
  search: string;
  setFrom: (value: string) => void;
  setTo: (value: string) => void;
  setSearch: (value: string) => void;
  tickets: HistoryTicket[];
  visible: HistoryTicket[];
  summary: ReturnType<typeof summarizeTickets>;
  loading: boolean;
  remoteLoading: boolean;
  remoteError: RemoteSalesError | null;
  error: string | null;
  hasMore: boolean;
  exportCsv: () => Promise<boolean>;
  reload: () => void;
}

const emptyRemote: RemoteSalesResult = { sales: [], error: null };

export function useHistory(options: UseHistoryOptions = {}): UseHistoryResult {
  const today = useMemo(() => businessDate(new Date()), []);
  const localEnabled = options.db !== null;
  const [deps] = useState(() => ({
    localEnabled: options.db !== null,
    db: options.db ?? getDb(),
    fetchRemote:
      options.fetchRemote ??
      ((from: string, to: string): Promise<RemoteSalesResult> =>
        fetchRemoteSales(from, to)),
  }));
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(today);
  const [search, setSearch] = useState("");
  const [localTickets, setLocalTickets] = useState<LocalTicket[]>([]);
  const [remoteTickets, setRemoteTickets] = useState<RemoteSale[]>([]);
  const [loading, setLoading] = useState(localEnabled);
  const [remoteLoading, setRemoteLoading] = useState(false);
  const [remoteError, setRemoteError] = useState<RemoteSalesError | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const localRequest = useRef(0);
  const remoteRequest = useRef(0);

  const loadLocal = useCallback(async () => {
    const request = ++localRequest.current;
    if (!from || !to) {
      setLocalTickets([]);
      setError("Elige la fecha inicial y la final.");
      setLoading(false);
      return;
    }
    if (from > to) {
      setLocalTickets([]);
      setError("La fecha inicial no puede ser mayor que la final.");
      setLoading(false);
      return;
    }

    if (!deps.localEnabled) {
      setLocalTickets([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const result = await listTicketsBetween(deps.db, from, to);
      if (request !== localRequest.current) return;
      setLocalTickets(result);
    } catch (cause: unknown) {
      if (request !== localRequest.current) return;
      console.warn("HISTORY_LOAD_FAILED", cause);
      setLocalTickets([]);
      setError("No se pudo leer el historial local. Vuelve a intentar.");
    } finally {
      if (request === localRequest.current) setLoading(false);
    }
  }, [deps, from, to]);

  const loadRemote = useCallback(async () => {
    const request = ++remoteRequest.current;
    if (!from || !to || from > to) {
      setRemoteTickets(emptyRemote.sales);
      setRemoteError(null);
      setRemoteLoading(false);
      return;
    }

    setRemoteLoading(true);
    setRemoteError(null);
    try {
      const result = await deps.fetchRemote(from, to);
      if (request !== remoteRequest.current) return;
      setRemoteTickets(result.sales);
      setRemoteError(result.error);
    } catch (cause: unknown) {
      if (request !== remoteRequest.current) return;
      console.warn("REMOTE_HISTORY_LOAD_FAILED", cause);
      setRemoteTickets(emptyRemote.sales);
      setRemoteError("unavailable");
    } finally {
      if (request === remoteRequest.current) setRemoteLoading(false);
    }
  }, [deps, from, to]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadLocal();
      void loadRemote();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadLocal, loadRemote, reloadToken]);

  useEffect(() => {
    const onOnline = () => void loadRemote();
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [loadRemote]);

  const tickets = useMemo(
    () => mergeHistoryTickets(localTickets, remoteTickets),
    [localTickets, remoteTickets],
  );
  const filtered = useMemo(() => filterTicketsByFolio(tickets, search), [tickets, search]);
  const visible = useMemo(() => filtered.slice(0, VISIBLE_LIMIT), [filtered]);
  const summary = useMemo(() => summarizeTickets(tickets), [tickets]);

  const exportCsv = useCallback(async () => {
    try {
      const content = buildSalesCsv(tickets);
      downloadSalesCsv(content, salesCsvFileName(from, to));
      return true;
    } catch (cause: unknown) {
      console.warn("HISTORY_CSV_FAILED", cause);
      setError("No se pudo generar el CSV. Vuelve a intentar.");
      return false;
    }
  }, [from, tickets, to]);

  const reload = useCallback(() => setReloadToken((token) => token + 1), []);

  return {
    from,
    to,
    search,
    setFrom,
    setTo,
    setSearch,
    tickets,
    visible,
    summary,
    loading,
    remoteLoading,
    remoteError,
    error,
    hasMore: filtered.length > VISIBLE_LIMIT,
    exportCsv,
    reload,
  };
}
