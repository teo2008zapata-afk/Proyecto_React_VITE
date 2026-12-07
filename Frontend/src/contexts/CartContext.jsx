import { useCallback, useMemo, useState } from "react";
import CartContext from "./cartContext.js";
import { useAuth } from "./useAuth.js";

const CART_STORAGE_KEY = "devices-store-cart";
const EMPTY_CART_STATE = { userId: null, items: [], error: "" };

function isValidCartItem(item) {
  const product = item?.product;
  return (
    product &&
    (typeof product.id === "string" || typeof product.id === "number") &&
    typeof product.name === "string" &&
    Number.isFinite(Number(product.price)) &&
    Number(product.price) >= 0 &&
    Number.isFinite(Number(product.stock)) &&
    Number(product.stock) >= 0 &&
    Number.isInteger(item.quantity) &&
    item.quantity > 0
  );
}

function readStoredCart(userId) {
  try {
    const storedCart = window.localStorage.getItem(
      `${CART_STORAGE_KEY}:${userId}`,
    );
    if (!storedCart) return { items: [], error: "" };

    const parsedCart = JSON.parse(storedCart);
    if (!Array.isArray(parsedCart) || !parsedCart.every(isValidCartItem)) {
      throw new Error("El formato guardado no es válido.");
    }

    const items = parsedCart
      .map(({ product, quantity }) => ({
        product,
        quantity: Math.min(quantity, Math.floor(Number(product.stock))),
      }))
      .filter((item) => item.quantity > 0);

    return { items, error: "" };
  } catch {
    return {
      items: [],
      error: "No se pudo recuperar el carrito guardado. Al agregar productos se reemplazará.",
    };
  }
}

export function CartProvider({ children }) {
  const { user } = useAuth();
  const userId = user?.id ? String(user.id) : null;
  const [cartState, setCartState] = useState(() => ({
    userId,
    ...(userId ? readStoredCart(userId) : EMPTY_CART_STATE),
  }));

  if (cartState.userId !== userId) {
    setCartState({
      userId,
      ...(userId ? readStoredCart(userId) : EMPTY_CART_STATE),
    });
  }

  const activeCart =
    cartState.userId === userId ? cartState : EMPTY_CART_STATE;
  const { items, error: cartError } = activeCart;

  const saveItems = useCallback((nextItems) => {
    if (!userId) return;

    let error = "";
    try {
      window.localStorage.setItem(
        `${CART_STORAGE_KEY}:${userId}`,
        JSON.stringify(nextItems),
      );
    } catch {
      error = "No se pudo guardar el carrito en este navegador.";
    }

    setCartState((current) =>
      current.userId === userId
        ? { userId, items: nextItems, error }
        : current,
    );
  }, [userId]);

  const addToCart = useCallback((product, quantity = 1) => {
    if (!userId) return 0;

    const stock = Math.floor(Number(product.stock));
    const requestedQuantity = Math.floor(Number(quantity));
    if (
      !Number.isFinite(stock) ||
      stock < 1 ||
      !Number.isFinite(requestedQuantity) ||
      requestedQuantity < 1
    ) {
      return 0;
    }

    const existingItem = items.find(
      (item) => String(item.product.id) === String(product.id),
    );
    const currentQuantity = existingItem?.quantity ?? 0;
    const quantityToAdd = Math.min(
      requestedQuantity,
      Math.max(stock - currentQuantity, 0),
    );
    if (quantityToAdd < 1) return 0;

    const nextItems = existingItem
      ? items.map((item) =>
        String(item.product.id) === String(product.id)
          ? {
              product,
              quantity: item.quantity + quantityToAdd,
            }
          : item,
      )
      : [...items, { product, quantity: quantityToAdd }];
    saveItems(nextItems);
    return quantityToAdd;
  }, [items, saveItems, userId]);

  const setQuantity = useCallback((productId, quantity) => {
    if (!userId) return;
    saveItems(
      items.map((item) =>
        String(item.product.id) === String(productId)
          ? {
              ...item,
              quantity: Math.max(
                1,
                Math.min(Math.floor(quantity), Math.floor(Number(item.product.stock))),
              ),
            }
          : item,
      ),
    );
  }, [items, saveItems, userId]);

  const removeFromCart = useCallback((productId) => {
    if (!userId) return;
    saveItems(
      items.filter(
        (item) => String(item.product.id) !== String(productId),
      ),
    );
  }, [items, saveItems, userId]);

  const clearCart = useCallback(() => {
    if (!userId) return;
    saveItems([]);
  }, [saveItems, userId]);

  const itemCount = items.reduce((count, item) => count + item.quantity, 0);
  const subtotal = items.reduce(
    (total, item) => total + Number(item.product.price) * item.quantity,
    0,
  );
  const value = useMemo(
    () => ({
      items,
      itemCount,
      subtotal,
      cartError,
      isAuthenticated: Boolean(userId),
      addToCart,
      setQuantity,
      removeFromCart,
      clearCart,
    }),
    [
      items,
      itemCount,
      subtotal,
      cartError,
      userId,
      addToCart,
      setQuantity,
      removeFromCart,
      clearCart,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
