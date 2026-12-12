"use client";

/**
 * Everything the user saves lives here: saved/read posts, notes, project
 * status, quiz scores and flashcard schedules.
 *
 * - Signed in (Supabase configured): stored in the `user_items` table and
 *   synced across devices.
 * - Signed out, or Supabase not configured: stored in this browser. Signing in
 *   later copies those items into the account.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";

export type Kind = "post" | "project" | "quiz" | "card";

export interface PostData {
  saved?: boolean;
  read?: boolean;
  notes?: string;
}
export interface ProjectData {
  status?: "not-started" | "in-progress" | "done";
}
export interface QuizData {
  best: number;
  last: number;
  total: number;
  attempts: number;
  lastAt: string;
}

type Items = Record<string, unknown>; // key: `${kind}:${key}`
const LOCAL_KEY = "kb.items.v1";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
export const supabase: SupabaseClient | null = url && anon ? createClient(url, anon) : null;

interface Ctx {
  ready: boolean;
  user: User | null;
  accountsEnabled: boolean;
  get<T>(kind: Kind, key: string): T | undefined;
  set<T extends object>(kind: Kind, key: string, data: T): void;
  update<T extends object>(kind: Kind, key: string, patch: Partial<T>): void;
  list<T>(kind: Kind): Array<{ key: string; data: T }>;
  signOut(): Promise<void>;
  syncError: string | null;
}

const UserDataContext = createContext<Ctx | null>(null);

function readLocal(): Items {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_KEY) ?? "{}");
  } catch {
    return {};
  }
}
function writeLocal(items: Items) {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(items));
  } catch {
    /* storage full or disabled */
  }
}
const k = (kind: Kind, key: string) => `${kind}:${key}`;

export function UserDataProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<Items>({});
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const userRef = useRef<User | null>(null);

  // Load from the account (and merge in anything saved on this device first).
  const loadRemote = useCallback(async (u: User) => {
    if (!supabase) return;
    const { data, error } = await supabase.from("user_items").select("kind,key,data");
    if (error) {
      setSyncError(error.message);
      return;
    }
    const remote: Items = {};
    for (const row of data ?? []) remote[k(row.kind, row.key)] = row.data;

    const local = readLocal();
    const toUpload = Object.entries(local).filter(([key]) => !(key in remote));
    if (toUpload.length) {
      const rows = toUpload.map(([key, d]) => {
        const i = key.indexOf(":");
        return { user_id: u.id, kind: key.slice(0, i), key: key.slice(i + 1), data: d };
      });
      const { error: upErr } = await supabase.from("user_items").upsert(rows);
      if (upErr) setSyncError(upErr.message);
      else localStorage.removeItem(LOCAL_KEY);
      for (const [key, d] of toUpload) remote[key] = d;
    }
    setItems(remote);
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      if (supabase) {
        const { data } = await supabase.auth.getSession();
        const u = data.session?.user ?? null;
        if (cancelled) return;
        userRef.current = u;
        setUser(u);
        if (u) await loadRemote(u);
        else setItems(readLocal());
      } else {
        setItems(readLocal());
      }
      if (!cancelled) setReady(true);
    }
    init();

    const sub = supabase?.auth.onAuthStateChange((event, session) => {
      const u = session?.user ?? null;
      const changed = u?.id !== userRef.current?.id;
      userRef.current = u;
      setUser(u);
      if (!changed) return;
      if (u) loadRemote(u);
      else setItems(readLocal());
    });
    return () => {
      cancelled = true;
      sub?.data.subscription.unsubscribe();
    };
  }, [loadRemote]);

  const persist = useCallback((kind: Kind, key: string, data: unknown, next: Items) => {
    const u = userRef.current;
    if (supabase && u) {
      supabase
        .from("user_items")
        .upsert({ user_id: u.id, kind, key, data, updated_at: new Date().toISOString() })
        .then(({ error }) => setSyncError(error ? error.message : null));
    } else {
      writeLocal(next);
    }
  }, []);

  const set = useCallback(
    <T extends object>(kind: Kind, key: string, data: T) => {
      setItems((prev) => {
        const next = { ...prev, [k(kind, key)]: data };
        persist(kind, key, data, next);
        return next;
      });
    },
    [persist],
  );

  const update = useCallback(
    <T extends object>(kind: Kind, key: string, patch: Partial<T>) => {
      setItems((prev) => {
        const data = { ...((prev[k(kind, key)] as object) ?? {}), ...patch };
        const next = { ...prev, [k(kind, key)]: data };
        persist(kind, key, data, next);
        return next;
      });
    },
    [persist],
  );

  const value = useMemo<Ctx>(
    () => ({
      ready,
      user,
      accountsEnabled: !!supabase,
      syncError,
      get: <T,>(kind: Kind, key: string) => items[k(kind, key)] as T | undefined,
      set,
      update,
      list: <T,>(kind: Kind) =>
        Object.entries(items)
          .filter(([key]) => key.startsWith(`${kind}:`))
          .map(([key, data]) => ({ key: key.slice(kind.length + 1), data: data as T })),
      signOut: async () => {
        await supabase?.auth.signOut();
      },
    }),
    [items, ready, user, set, update, syncError],
  );

  return <UserDataContext.Provider value={value}>{children}</UserDataContext.Provider>;
}

export function useUserData() {
  const ctx = useContext(UserDataContext);
  if (!ctx) throw new Error("useUserData must be used inside UserDataProvider");
  return ctx;
}
