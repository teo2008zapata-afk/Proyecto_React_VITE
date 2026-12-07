import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../contexts/useAuth.js";
import { useCart } from "../contexts/useCart.js";
import { createMercadoPagoCheckout } from "../services/paymentApi.js";

const priceFormatter = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

function ProductImage({ product }) {
  const [hasError, setHasError] = useState(false);

  if (!product.imageUrl || hasError) {
    return (
      <div className="flex aspect-square items-center justify-center rounded-xl bg-gradient-to-br from-violet-950/60 to-zinc-900 text-xs font-semibold text-violet-200">
        Devices Store
      </div>
    );
  }

  return (
    <img
      alt={product.name}
      className="product-image aspect-square w-full bg-zinc-900 object-cover"
      onError={() => setHasError(true)}
      src={product.imageUrl}
    />
  );
}

export default function Carrito() {
  const { user, status: authStatus } = useAuth();
  const {
    items,
    itemCount,
    subtotal,
    cartError,
    setQuantity,
    removeFromCart,
    clearCart,
  } = useCart();
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");
  const [cartNotice, setCartNotice] = useState("");

  async function startCheckout() {
    setCheckoutError("");
    setIsCheckingOut(true);
    try {
      const { checkoutUrl } = await createMercadoPagoCheckout(items);
      const destination = new URL(checkoutUrl);
      if (
        destination.protocol !== "https:" ||
        !/(^|\.)mercadopago\.com(\.co)?$/i.test(destination.hostname)
      ) {
        throw new Error("El Backend respondió con una dirección de pago no válida.");
      }
      window.location.assign(destination.href);
    } catch (error) {
      setCheckoutError(error.message);
    } finally {
      setIsCheckingOut(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-8">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-violet-300">
          Devices Store
        </p>
        <h1 className="mt-2 text-3xl font-black tracking-tight text-white sm:text-4xl">
          Tu carrito
        </h1>
        <p className="mt-2 text-sm text-zinc-400">
          {itemCount} {itemCount === 1 ? "producto" : "productos"}
        </p>
      </header>

      {cartError && (
        <p
          className="mb-6 rounded-xl border border-amber-300/20 bg-amber-400/10 px-4 py-3 text-sm text-amber-200"
          role="alert"
        >
          {cartError}
        </p>
      )}

      {cartNotice && (
        <p
          aria-live="polite"
          className="mb-6 rounded-xl border border-emerald-300/20 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-200"
          role="status"
        >
          {cartNotice}
        </p>
      )}

      {items.length === 0 ? (
        <section className="rounded-2xl border border-white/10 bg-white/[0.025] px-6 py-16 text-center">
          <h2 className="text-xl font-bold text-white">
            {authStatus === "loading"
              ? "Verificando tu sesión..."
              : user
                ? "Tu carrito está vacío"
                : "Inicia sesión para usar tu carrito"}
          </h2>
          <p className="mt-2 text-sm text-zinc-400">
            {authStatus === "loading"
              ? "Cargando los productos asociados a tu cuenta."
              : user
                ? "Explora el catálogo y agrega los productos que te interesan."
                : "Inicia sesión para agregar productos y mantener tu carrito separado por cuenta."}
          </p>
          {user ? (
            <Link
              className="mt-6 inline-flex rounded-xl bg-violet-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300"
              to="/productos"
            >
              Ver productos
            </Link>
          ) : authStatus === "loading" ? null : (
            <Link
              className="mt-6 inline-flex rounded-xl bg-violet-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300"
              state={{ from: { pathname: "/carrito" } }}
              to="/login"
            >
              Iniciar sesión
            </Link>
          )}
        </section>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <section aria-label="Productos en el carrito" className="space-y-4">
            {items.map(({ product, quantity }) => (
              <article
                className="grid grid-cols-[5rem_minmax(0,1fr)] gap-4 rounded-2xl border border-white/10 bg-white/[0.025] p-4 sm:grid-cols-[6rem_minmax(0,1fr)_auto]"
                key={product.id}
              >
                <ProductImage product={product} />
                <div className="min-w-0">
                  {product.category && (
                    <p className="text-xs font-semibold uppercase tracking-wide text-violet-300">
                      {product.category}
                    </p>
                  )}
                  <h2 className="mt-1 truncate font-bold text-white">
                    {product.name}
                  </h2>
                  <p className="mt-1 text-sm text-zinc-400">
                    {priceFormatter.format(Number(product.price))} c/u
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <div
                      aria-label={`Cantidad de ${product.name}`}
                      className="inline-flex items-center rounded-lg border border-white/10"
                    >
                      <button
                        aria-label={`Reducir cantidad de ${product.name}`}
                        className="px-3 py-1.5 text-zinc-200 hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40"
                        disabled={quantity <= 1}
                        onClick={() => {
                          const updatedQuantity = quantity - 1;
                          setQuantity(product.id, updatedQuantity);
                          setCartNotice(
                            `Actualizaste ${product.name} a ${updatedQuantity} ${
                              updatedQuantity === 1 ? "unidad" : "unidades"
                            }.`,
                          );
                        }}
                        type="button"
                      >
                        −
                      </button>
                      <span className="min-w-8 text-center text-sm text-white">
                        {quantity}
                      </span>
                      <button
                        aria-label={`Aumentar cantidad de ${product.name}`}
                        className="px-3 py-1.5 text-zinc-200 hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40"
                        disabled={quantity >= Number(product.stock)}
                        onClick={() => {
                          const updatedQuantity = quantity + 1;
                          setQuantity(product.id, updatedQuantity);
                          setCartNotice(
                            `Actualizaste ${product.name} a ${updatedQuantity} ${
                              updatedQuantity === 1 ? "unidad" : "unidades"
                            }.`,
                          );
                        }}
                        type="button"
                      >
                        +
                      </button>
                    </div>
                    <button
                      className="text-sm font-medium text-rose-300 hover:text-rose-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-300"
                      onClick={() => {
                        removeFromCart(product.id);
                        setCartNotice(`${product.name} se quitó del carrito.`);
                      }}
                      type="button"
                    >
                      Quitar
                    </button>
                  </div>
                </div>
                <p className="col-span-2 text-right font-bold text-white sm:col-span-1 sm:self-center">
                  {priceFormatter.format(Number(product.price) * quantity)}
                </p>
              </article>
            ))}

            <button
              className="text-sm font-medium text-zinc-400 underline decoration-white/20 underline-offset-4 hover:text-white"
              onClick={() => {
                clearCart();
                setCartNotice("Vaciaste el carrito. Se eliminaron todos los productos.");
              }}
              type="button"
            >
              Vaciar carrito
            </button>
          </section>

          <aside className="rounded-2xl border border-white/10 bg-white/[0.025] p-5">
            <h2 className="text-lg font-bold text-white">Resumen</h2>
            <div className="mt-5 flex justify-between gap-4 text-sm text-zinc-400">
              <span>Subtotal ({itemCount} productos)</span>
              <span className="font-semibold text-white">
                {priceFormatter.format(subtotal)}
              </span>
            </div>
            <p className="mt-3 text-xs leading-5 text-zinc-500">
              Envío gratis. El pago se procesa de forma segura en Mercado Pago.
            </p>
            {checkoutError && (
              <p
                className="mt-4 rounded-xl border border-rose-300/20 bg-rose-400/10 px-3 py-2 text-sm text-rose-200"
                role="alert"
              >
                {checkoutError}
              </p>
            )}
            {user ? (
              <button
                className="mt-5 inline-flex w-full justify-center rounded-xl bg-violet-500 px-4 py-3 text-sm font-bold text-white transition hover:bg-violet-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300 disabled:cursor-not-allowed disabled:opacity-50"
                disabled={isCheckingOut}
                onClick={() => void startCheckout()}
                type="button"
              >
                {isCheckingOut
                  ? "Conectando con Mercado Pago..."
                  : "Pagar con Mercado Pago"}
              </button>
            ) : (
              <Link
                className="mt-5 inline-flex w-full justify-center rounded-xl bg-violet-500 px-4 py-3 text-sm font-bold text-white transition hover:bg-violet-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300"
                state={{ from: { pathname: "/carrito" } }}
                to="/login"
              >
                Inicia sesión para pagar
              </Link>
            )}
            <Link
              className="mt-6 inline-flex w-full justify-center rounded-xl border border-white/10 px-4 py-2.5 text-sm font-semibold text-zinc-200 transition hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300"
              to="/productos"
            >
              Seguir comprando
            </Link>
          </aside>
        </div>
      )}
    </main>
  );
}
