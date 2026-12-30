"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Provider } from "react-redux";
import type { Mode } from "@/lib/server/config";
import { makeStore } from "@/store";
import { loaded, readShelf } from "@/store/shelf";
import { ToastProvider } from "./Toast";

export function Providers({ mode, children }: { mode: Mode; children: ReactNode }) {
  const [store] = useState(() => makeStore(mode));

  useEffect(() => {
    const key = `ks-shelf-${mode}`;
    store.dispatch(loaded(readShelf(key)));
    let last = store.getState().shelf;
    const stop = store.subscribe(() => {
      const now = store.getState().shelf;
      if (now === last) return;
      last = now;
      try {
        localStorage.setItem(key, JSON.stringify(now));
      } catch {
        /* storage is off: the copy lasts until the page is reloaded */
      }
    });
    // another tab saved something
    const onStorage = (e: StorageEvent) => {
      if (e.key === key) store.dispatch(loaded(readShelf(key)));
    };
    window.addEventListener("storage", onStorage);
    return () => {
      stop();
      window.removeEventListener("storage", onStorage);
    };
  }, [store, mode]);

  return (
    <Provider store={store}>
      <ToastProvider>{children}</ToastProvider>
    </Provider>
  );
}
