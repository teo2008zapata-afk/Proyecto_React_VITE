import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../contexts/useAuth.js";
import { useCart } from "../contexts/useCart.js";
import { getProducts } from "../services/productApi.js";
import QuantitySelector from "../components/QuantitySelector.jsx";

const priceFormatter = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

function ProductDetailImage({ product }) {
  const [hasError, setHasError] = useState(false);

  if (!product.imageUrl || hasError) {
    return (
      <div className="grid h-full w-full place-items-center bg-gradient-to-br from-violet-950/60 to-zinc-900 text-lg font-semibold text-violet-200">
        Devices Store
      </div>
    );
  }

  return (
    <img
      alt={product.name}
      className="product-image max-h-full max-w-full object-contain"
      onError={() => setHasError(true)}
      src={product.imageUrl}
    />
  );
}

export default function ProductoDetalle() {
  const { productId } = useParams();
  const { user, status: authStatus } = useAuth();
  const { addToCart } = useCart();
  const [result, setResult] = useState({
    productId: null,
    product: null,
    error: "",
  });
  const [cartNotice, setCartNotice] = useState(null);
  const [quantitySelection, setQuantitySelection] = useState({
    productId: null,
    value: "1",
  });
  const quantity =
    quantitySelection.productId === productId ? quantitySelection.value : "1";
  const updateQuantity = (value) =>
    setQuantitySelection({ productId, value });
  const loading = result.productId !== productId;
  const product = loading ? null : result.product;
  const error = loading ? "" : result.error;

  useEffect(() => {
    let isMounted = true;

    getProducts()
      .then((products) => {
        if (!isMounted) return;
        const foundProduct = products.find(
          (item) => String(item.id) === productId,
        );
        setResult({
          productId,
          product: foundProduct || null,
          error: "",
        });
      })
      .catch((requestError) => {
        if (isMounted) {
          setResult({
            productId,
            product: null,
            error: requestError.message,
          });
        }
      });

    return () => {
      isMounted = false;
    };
  }, [productId]);

  const hasStock =
    product && Number.isFinite(Number(product.stock)) && Number(product.stock) > 0;

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
      <Link
        className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.035] px-4 py-2 text-sm font-semibold text-zinc-300 transition hover:border-violet-300/30 hover:bg-violet-400/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-300"
        to="/productos"
      >
        <span aria-hidden="true">&larr;</span>
        Volver al catálogo
      </Link>

      {loading ? (
        <div
          aria-label="Cargando producto"
          className="mt-8 grid gap-6 lg:grid-cols-2"
          role="status"
        >
          <div className="aspect-square animate-pulse rounded-3xl border border-white/10 bg-white/[0.04]" />
          <div className="space-y-5 rounded-3xl border border-white/10 bg-white/[0.025] p-8">
            <div className="h-4 w-32 animate-pulse rounded bg-white/10" />
            <div className="h-10 w-3/4 animate-pulse rounded bg-white/10" />
            <div className="h-8 w-40 animate-pulse rounded bg-white/10" />
            <div className="h-28 animate-pulse rounded bg-white/[0.06]" />
          </div>
        </div>
      ) : error ? (
        <div
          className="mt-8 rounded-2xl border border-rose-300/20 bg-rose-400/10 p-6 text-sm text-rose-200"
          role="alert"
        >
          {error}
        </div>
      ) : product ? (
        <section className="mt-8 grid min-w-0 gap-6 lg:grid-cols-2 lg:items-start lg:gap-10">
          <div className="min-w-0 overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-violet-950/25 via-zinc-900/80 to-zinc-950 p-2 shadow-2xl shadow-violet-950/20">
            <div className="aspect-square w-full overflow-hidden rounded-[1.35rem] bg-[#0d0d14] p-5 sm:p-10">
              <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-[1.5rem]">
                <ProductDetailImage key={product.id} product={product} />
              </div>
            </div>
          </div>

          <div className="min-w-0 rounded-3xl border border-white/10 bg-gradient-to-b from-white/[0.045] to-white/[0.015] p-6 shadow-xl shadow-black/10 sm:p-8 lg:p-9">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex rounded-full border border-violet-300/20 bg-violet-400/10 px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] text-violet-200">
                {product.category || "Producto"}
              </span>
              <span className="rounded-full border border-white/10 bg-black/20 px-3 py-1 text-xs text-zinc-400">
                SKU: {product.sku}
              </span>
            </div>

            <h1 className="mt-5 break-words text-3xl font-black leading-tight tracking-tight text-white sm:text-4xl xl:text-5xl">
              {product.name}
            </h1>

            <div className="mt-7 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/[0.07] bg-black/20 px-5 py-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
                  Precio
                </p>
                <p className="mt-1 text-2xl font-extrabold tracking-tight text-violet-200 sm:text-3xl">
                  {priceFormatter.format(Number(product.price))}
                </p>
              </div>
              <span
                className={`inline-flex items-center gap-2 rounded-full px-3 py-2 text-xs font-semibold ${
                  hasStock
                    ? "bg-emerald-400/10 text-emerald-300"
                    : "bg-zinc-500/15 text-zinc-400"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 rounded-full ${
                    hasStock ? "bg-emerald-400" : "bg-zinc-500"
                  }`}
                />
                {hasStock ? "Disponible" : "Agotado"}
              </span>
            </div>

            <div className="mt-8 border-t border-white/10 pt-6">
              <h2 className="flex items-center gap-2 text-lg font-bold text-white">
                <span className="h-5 w-1 rounded-full bg-violet-400" />
                Descripción
              </h2>
              <p className="mt-3 whitespace-pre-line break-words text-sm leading-7 text-zinc-300 sm:text-base">
                {product.description || "No hay una descripción disponible para este producto."}
              </p>
            </div>

            {hasStock && (
              <QuantitySelector
                id={`detail-quantity-${product.id}`}
                max={product.stock}
                onChange={updateQuantity}
                productName={product.name}
                value={quantity}
              />
            )}

            {cartNotice?.productId === product.id && (
              <p
                aria-live="polite"
                className="mt-5 rounded-xl border border-emerald-300/15 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-200"
                role="status"
              >
                {cartNotice.message}
              </p>
            )}

            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              {!hasStock ? (
                <button
                  className="w-full rounded-xl bg-violet-500 px-5 py-3.5 text-sm font-bold text-white opacity-50"
                  disabled
                  type="button"
                >
                  Agotado
                </button>
              ) : user ? (
                <button
                  className="w-full rounded-xl bg-violet-500 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-violet-950/30 transition hover:-translate-y-0.5 hover:bg-violet-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
                  onClick={() => {
                    const quantityAdded = addToCart(product, quantity);
                    setCartNotice({
                      productId: product.id,
                      message:
                        quantityAdded > 0
                          ? `Agregaste ${quantityAdded} ${
                              quantityAdded === 1 ? "unidad" : "unidades"
                            } de ${product.name} al carrito.`
                          : `Ya tienes todas las unidades disponibles de ${product.name} en el carrito.`,
                    });
                  }}
                  type="button"
                >
                  Agregar al carrito
                </button>
              ) : authStatus === "loading" ? (
                <button
                  className="w-full rounded-xl bg-violet-500 px-5 py-3.5 text-sm font-bold text-white opacity-50"
                  disabled
                  type="button"
                >
                  Verificando sesión...
                </button>
              ) : (
                <Link
                  className="inline-flex w-full items-center justify-center rounded-xl bg-violet-500 px-5 py-3.5 text-center text-sm font-bold text-white transition hover:bg-violet-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300"
                  state={{
                    from: {
                      pathname: `/productos/${encodeURIComponent(product.id)}`,
                    },
                  }}
                  to="/login"
                >
                  Inicia sesión para agregar
                </Link>
              )}
              <Link
                className="inline-flex w-full items-center justify-center rounded-xl border border-white/10 px-5 py-3.5 text-sm font-semibold text-zinc-200 transition hover:border-violet-300/30 hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300"
                to="/carrito"
              >
                Ver carrito
              </Link>
            </div>
          </div>
        </section>
      ) : (
        <div className="mt-8 rounded-3xl border border-white/10 bg-white/[0.025] p-10 text-center shadow-xl shadow-black/10">
          <h1 className="text-2xl font-bold text-white">Producto no encontrado</h1>
          <p className="mt-2 text-sm text-zinc-400">
            Puede que ya no esté disponible en el catálogo.
          </p>
          <Link
            className="mt-5 inline-flex rounded-xl bg-violet-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-400"
            to="/productos"
          >
            Volver al catálogo
          </Link>
        </div>
      )}
    </main>
  );
}
