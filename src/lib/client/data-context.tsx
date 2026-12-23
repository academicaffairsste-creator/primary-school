"use client";
/**
 * Nạp dữ liệu từ repository một lần cho cả khung app, nạp dữ liệu mẫu ở lần mở đầu tiên.
 * Component đọc qua useAppData(); thao tác ghi gọi repo rồi reload().
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { getRepository, type SproutRepository } from "@/lib/db/repository";
import type { AppData } from "@/lib/db/types";

type State =
  | { status: "loading"; data: null; error: null }
  | { status: "ready"; data: AppData; error: null }
  | { status: "error"; data: null; error: string };

interface AppDataContextValue {
  state: State;
  repo: SproutRepository;
  reload: () => Promise<void>;
}

const Ctx = createContext<AppDataContextValue | null>(null);

export function AppDataProvider({ children }: { children: ReactNode }) {
  const repo = useMemo(() => getRepository(), []);
  const [state, setState] = useState<State>({ status: "loading", data: null, error: null });

  // reload() chỉ ĐỌC lại, không bao giờ nạp dữ liệu mẫu (QA S1: sau khôi phục, reload không được nạp đè).
  // Nạp dữ liệu mẫu chỉ ở lần mở app đầu tiên (effect bên dưới) và chỉ khi máy thật sự trống.
  const load = useCallback(async () => {
    try {
      const data = await repo.loadAll();
      setState({ status: "ready", data, error: null });
    } catch (e) {
      setState({ status: "error", data: null, error: e instanceof Error ? `${e.name}: ${e.message}` : String(e) });
    }
  }, [repo]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await repo.ensureSeeded(new Date());
        const data = await repo.loadAll();
        if (!cancelled) setState({ status: "ready", data, error: null });
      } catch (e) {
        if (!cancelled) setState({ status: "error", data: null, error: e instanceof Error ? `${e.name}: ${e.message}` : String(e) });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [repo]);

  const value = useMemo(() => ({ state, repo, reload: load }), [state, repo, load]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAppData(): AppDataContextValue {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAppData phải nằm trong AppDataProvider");
  return v;
}
