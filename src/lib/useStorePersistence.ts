"use client";

import { useCallback, useSyncExternalStore } from "react";
import type { CartItem, Product } from "@/types/store";
import { cleanCartItems, safeStorageGet, safeStorageSet } from "./storeUtils";

const EMPTY_CART: CartItem[] = [];
const EMPTY_FAVS: string[] = [];

let cachedCartRaw: string | null = null;
let cachedCartVal: CartItem[] = EMPTY_CART;
const cartListeners = new Set<() => void>();

let cachedFavsRaw: string | null = null;
let cachedFavsVal: string[] = EMPTY_FAVS;
const favsListeners = new Set<() => void>();

function subscribeCart(listener: () => void) {
  cartListeners.add(listener);
  return () => cartListeners.delete(listener);
}

function subscribeFavs(listener: () => void) {
  favsListeners.add(listener);
  return () => favsListeners.delete(listener);
}

function emitCart() {
  cartListeners.forEach((l) => l());
}

function emitFavs() {
  favsListeners.forEach((l) => l());
}

export function usePersistedCart(products: Product[]) {
  const getSnapshot = useCallback((): CartItem[] => {
    try {
      const raw = window.localStorage.getItem("km_cart_v1");
      if (raw === cachedCartRaw && cachedCartRaw !== null) {
        return cachedCartVal;
      }
      const parsed = raw ? (JSON.parse(raw) as unknown) : [];
      const cleaned = cleanCartItems(parsed, products);
      const serialized = JSON.stringify(cleaned);
      if (raw !== serialized) {
        safeStorageSet("km_cart_v1", cleaned);
      }
      cachedCartRaw = serialized;
      cachedCartVal = cleaned;
      return cachedCartVal;
    } catch {
      return cachedCartVal;
    }
  }, [products]);

  const cart = useSyncExternalStore(
    subscribeCart,
    getSnapshot,
    () => EMPTY_CART
  );

  const setCart = useCallback(
    (updater: CartItem[] | ((prev: CartItem[]) => CartItem[])) => {
      const current = getSnapshot();
      const next = typeof updater === "function" ? updater(current) : updater;
      const cleaned = cleanCartItems(next, products);
      cachedCartVal = cleaned;
      cachedCartRaw = JSON.stringify(cleaned);
      safeStorageSet("km_cart_v1", cleaned);
      emitCart();
    },
    [getSnapshot, products]
  );

  return [cart, setCart] as const;
}

export function usePersistedFavorites(products: Product[]) {
  const getSnapshot = useCallback((): string[] => {
    try {
      const raw = window.localStorage.getItem("km_favs_v1");
      if (raw === cachedFavsRaw && cachedFavsRaw !== null) {
        return cachedFavsVal;
      }
      const parsed = safeStorageGet<unknown>("km_favs_v1", []);
      const cleaned = Array.isArray(parsed)
        ? parsed.filter(
            (id): id is string =>
              typeof id === "string" &&
              products.some((p) => p.id === id && p.isActive !== false)
          )
        : [];
      const serialized = JSON.stringify(cleaned);
      if (raw !== serialized) {
        safeStorageSet("km_favs_v1", cleaned);
      }
      cachedFavsRaw = serialized;
      cachedFavsVal = cleaned;
      return cachedFavsVal;
    } catch {
      return cachedFavsVal;
    }
  }, [products]);

  const favorites = useSyncExternalStore(
    subscribeFavs,
    getSnapshot,
    () => EMPTY_FAVS
  );

  const setFavorites = useCallback(
    (updater: string[] | ((prev: string[]) => string[])) => {
      const current = getSnapshot();
      const next = typeof updater === "function" ? updater(current) : updater;
      cachedFavsVal = next;
      cachedFavsRaw = JSON.stringify(next);
      safeStorageSet("km_favs_v1", next);
      emitFavs();
    },
    [getSnapshot]
  );

  return [favorites, setFavorites] as const;
}
