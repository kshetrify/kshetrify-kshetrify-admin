"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

const Ctx = createContext<(message: string) => void>(() => undefined);
/** Says briefly that something was done. Errors stay next to what caused them instead. */
export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ message: string; id: number } | null>(null);
  const show = useCallback((message: string) => setToast({ message, id: Date.now() }), []);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast]);
  return (
    <Ctx value={show}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-5 z-50 flex justify-center">
        {toast && <p key={toast.id} className="rounded-md bg-leaf-deep px-4 py-2.5 text-white shadow-lg">{toast.message}</p>}
      </div>
    </Ctx>
  );
}
