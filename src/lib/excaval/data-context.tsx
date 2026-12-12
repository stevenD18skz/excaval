"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { ExcavalData } from "./data";

const DataContext = createContext<ExcavalData | null>(null);

/**
 * Entrega a las pantallas los datos que el layout leyó del servidor. Después de
 * cada Server Action, `refresh()` vuelve a renderizar el layout y este valor se
 * actualiza solo: no hay copia local que se desincronice.
 */
export function ExcavalDataProvider({ value, children }: { value: ExcavalData; children: ReactNode }) {
  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useExcavalData<T>(selector: (data: ExcavalData) => T): T {
  const data = useContext(DataContext);
  if (!data) throw new Error("useExcavalData debe usarse dentro del panel (ExcavalDataProvider).");
  return selector(data);
}
