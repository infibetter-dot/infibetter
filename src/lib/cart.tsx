import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { trackAddToCart } from "@/lib/meta-pixel";
import { trackRemoveFromCart } from "@/lib/analytics";

export interface CartItem {
  id: string;
  slug: string;
  name: string;
  price: number;
  image: string | null;
  quantity: number;

  productColorId?: string;
  colorName?: string;
  colorHex?: string;

  variantId?: string;

  deviceModelId?: string;
  deviceModelName?: string;

  // Compatible plug type: US / EU / UK / AU
  plugType?: string;
}

export type CartItemConfiguration = Pick<
  CartItem,
  "productColorId" | "variantId" | "deviceModelId" | "plugType"
>;

interface CartContextValue {
  items: CartItem[];
  add: (item: Omit<CartItem, "quantity">, qty?: number) => void;
  remove: (id: string, configuration?: CartItemConfiguration) => void;
  setQuantity: (
    id: string,
    qty: number,
    configuration?: CartItemConfiguration,
  ) => void;
  clear: () => void;
  count: number;
  subtotal: number;
}

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "nha_cart_v1";

/**
 * Normalize optional configuration values so that undefined, null and
 * empty strings do not create inconsistent cart-line comparisons.
 */
function normalizeOptionalString(value?: string | null): string | undefined {
  if (typeof value !== "string") return undefined;
  const normalized = value.trim();
  return normalized.length > 0 ? normalized : undefined;
}

function normalizeCartItem(item: CartItem): CartItem {
  return {
    ...item,
    id: String(item.id),
    slug: String(item.slug ?? ""),
    name: String(item.name ?? ""),
    price: Number(item.price) || 0,
    quantity: Math.max(1, Math.floor(Number(item.quantity) || 1)),
    image:
      typeof item.image === "string" && item.image.length > 0
        ? item.image.replace(
            "https://fpalovqxiqaispxabsum.supabase.co",
            "https://fgulxfspmekccfsqftxi.supabase.co",
          )
        : null,
    productColorId: normalizeOptionalString(item.productColorId),
    colorName: normalizeOptionalString(item.colorName),
    colorHex: normalizeOptionalString(item.colorHex),
    variantId: normalizeOptionalString(item.variantId),
    deviceModelId: normalizeOptionalString(item.deviceModelId),
    deviceModelName: normalizeOptionalString(item.deviceModelName),
    plugType: normalizeOptionalString(item.plugType),
  };
}

/**
 * Create a stable key for one product configuration.
 * Different colors, variants, device models or plug types remain
 * separate cart lines, even when they share the same product ID.
 */
function getConfigurationKey(
  item: Pick<
    CartItem,
    "productColorId" | "variantId" | "deviceModelId" | "plugType"
  >,
): string {
  return JSON.stringify([
    normalizeOptionalString(item.productColorId) ?? "",
    normalizeOptionalString(item.variantId) ?? "",
    normalizeOptionalString(item.deviceModelId) ?? "",
    normalizeOptionalString(item.plugType) ?? "",
  ]);
}

function isSameConfiguration(
  item: CartItem,
  configuration: CartItemConfiguration,
): boolean {
  return (
    getConfigurationKey(item) === getConfigurationKey(configuration)
  );
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  // Restore cart from localStorage.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);

      if (raw) {
        const parsed: unknown = JSON.parse(raw);

        const storedItems: CartItem[] = Array.isArray(parsed)
          ? parsed
              .filter(
                (item): item is CartItem =>
                  item !== null &&
                  typeof item === "object" &&
                  typeof (item as CartItem).id === "string",
              )
              .map(normalizeCartItem)
          : [];

        setItems(storedItems);
      }
    } catch (error) {
      console.error("Unable to restore cart", error);
    } finally {
      setHydrated(true);
    }
  }, []);

  // Persist all product and configuration fields to localStorage.
  useEffect(() => {
    if (!hydrated) return;

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch (error) {
      console.error("Unable to persist cart", error);
    }
  }, [items, hydrated]);

  const value = useMemo<CartContextValue>(
    () => ({
      items,

      add: (item, qty = 1) => {
        const normalizedItem = {
          ...item,
          id: String(item.id),
          productColorId: normalizeOptionalString(item.productColorId),
          colorName: normalizeOptionalString(item.colorName),
          colorHex: normalizeOptionalString(item.colorHex),
          variantId: normalizeOptionalString(item.variantId),
          deviceModelId: normalizeOptionalString(item.deviceModelId),
          deviceModelName: normalizeOptionalString(item.deviceModelName),
          plugType: normalizeOptionalString(item.plugType),
        };

        const quantity = Math.max(1, Math.floor(Number(qty) || 1));
        const newConfigurationKey = getConfigurationKey(normalizedItem);

        setItems((previous) => {
          const existingIndex = previous.findIndex(
            (product) =>
              product.id === normalizedItem.id &&
              getConfigurationKey(product) === newConfigurationKey,
          );

          if (existingIndex !== -1) {
            return previous.map((product, index) =>
              index === existingIndex
                ? { ...product, quantity: product.quantity + quantity }
                : product,
            );
          }

          return [
            ...previous,
            {
              ...normalizedItem,
              quantity,
            },
          ];
        });

        // Keep existing Meta Pixel AddToCart tracking unchanged.
        trackAddToCart({
          id: String(normalizedItem.id),
          name: normalizedItem.name,
          price: Number(normalizedItem.price),
          quantity,
          currency: "USD",
        });
      },

      remove: (id, configuration) => {
        setItems((previous) => {
          const removedItems = previous.filter(
            (item) =>
              item.id === id &&
              (!configuration || isSameConfiguration(item, configuration)),
          );

          if (removedItems.length > 0) {
            trackRemoveFromCart(removedItems);
          }

          return previous.filter(
            (item) =>
              item.id !== id ||
              (configuration && !isSameConfiguration(item, configuration)),
          );
        });
      },

      setQuantity: (id, qty, configuration) => {
        setItems((previous) => {
          if (qty <= 0) {
            return previous.filter(
              (item) =>
                item.id !== id ||
                (configuration && !isSameConfiguration(item, configuration)),
            );
          }

          const nextQuantity = Math.max(1, Math.floor(Number(qty) || 1));

          return previous.map((item) => {
            const matches =
              item.id === id &&
              (!configuration || isSameConfiguration(item, configuration));

            return matches ? { ...item, quantity: nextQuantity } : item;
          });
        });
      },

      clear: () => setItems([]),

      count: items.reduce((sum, item) => sum + item.quantity, 0),

      subtotal: items.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0,
      ),
    }),
    [items],
  );

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error("useCart must be used inside CartProvider");
  }

  return context;
}
