"use client";

import { useEffect } from "react";
import { useChaosStore } from "@/store/useChaosStore";

/**
 * Carica lo stato salvato in LocalStorage dopo il primo render client.
 * Lo store usa `skipHydration`, quindi server e primo render client
 * producono lo stesso markup e non ci sono mismatch di idratazione.
 */
export function StoreHydrator() {
  useEffect(() => {
    void useChaosStore.persist.rehydrate();
  }, []);
  return null;
}
