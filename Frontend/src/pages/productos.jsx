import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../contexts/useAuth.js";
import { getProducts } from "../services/productApi.js";
import { useCart } from "../contexts/useCart.js";
import { normalizeSearchValue } from "../utils/search.js";
import QuantitySelector from "../components/QuantitySelector.jsx";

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
      <div className="flex aspect-[4/3] items-center justify-center bg-gradient-to-br from-violet-950/60 to-zinc-900 text-sm font-semibold text-violet-200">
        Devices Store
      </div>
    );
  }

  return (
    <img
      alt={product.name}
      className="product-image aspect-[4/3] w-full bg-zinc-900 object-cover"
      onError={() => setHasError(true)}
      src={product.imageUrl}
    />
  );
}

export default function Productos() {
  const { user, status: authStatus } = useAuth();
  const { addToCart } = useCart();
  const [products, setProducts] = useState([]);
  const [quantities, setQuantities] = useState({});
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cartNotice, setCartNotice] = useState("");

  const fetchProducts = useCallback(async () => {
    try {
      setProducts(await getProducts());
      setError("");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    getProducts()
      .then((result) => {
        if (isMounted) {
          setProducts(result);
          setError("");
        }
      })
      .catch((requestError) => {
        if (isMounted) setError(requestError.message);
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const normalizedSearchTerm = normalizeSearchValue(searchTerm.trim());
  const filteredProducts = normalizedSearchTerm
    ? products.filter((product) =>
        normalizeSearchValue(product.name).includes(normalizedSearchTerm),
      )
    : products;

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <header className="min-w-0 flex-1">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-violet-300">
            Devices Store
          </p>
          <h1 className="mt-2 text-3xl font-black tracking-tight text-white sm:text-4xl">
            Catálogo de productos
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-zinc-400">
            Explora los productos disponibles en nuestra tienda.
          </p>
        </header>

        <div className="w-full lg:mr-12 lg:w-[22rem] lg:shrink-0">
          <label
            className="mb-2 block text-sm font-semibold text-zinc-200"
            htmlFor="product-search"
          >
            Buscar por nombre
          </label>
          <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.035] px-4 transition focus-within:border-violet-300/40 focus-within:ring-2 focus-within:ring-violet-400/15">
            <svg
              aria-hidden="true"
              className="size-5 shrink-0 text-violet-300"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.8"
              viewBox="0 0 24 24"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-4-4" />
            </svg>
            <input
              autoComplete="off"
              className="min-w-0 flex-1 bg-transparent py-3.5 text-sm text-white outline-none placeholder:text-zinc-500"
              id="product-search"
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Escribe el nombre del producto"
              type="search"
              value={searchTerm}
            />
            {searchTerm && (
              <button
                aria-label="Limpiar búsqueda"
                className="grid size-8 shrink-0 place-items-center rounded-lg text-zinc-400 transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300"
                onClick={() => setSearchTerm("")}
                type="button"
              >
                <span aria-hidden="true">×</span>
              </button>
            )}
          </div>
          {normalizedSearchTerm && (
            <p aria-live="polite" className="mt-2 text-xs text-zinc-500">
              {filteredProducts.length}{" "}
              {filteredProducts.length === 1
                ? "producto encontrado"
                : "productos encontrados"}
            </p>
          )}
        </div>
      </div>

      {error && (
        <div
          className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-300/20 bg-rose-400/10 px-4 py-3 text-sm text-rose-200"
          role="alert"
        >
          <span>{error}</span>
          <button
            className="rounded-lg border border-rose-200/20 px-3 py-1.5 font-semibold hover:bg-rose-300/10"
            onClick={() => {
              setLoading(true);
              void fetchProducts();
            }}
            type="button"
          >
            Reintentar
          </button>
        </div>
      )}

      {cartNotice && (
        <p
          aria-live="polite"
          className="mb-5 rounded-xl border border-emerald-300/20 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-200"
          role="status"
        >
          {cartNotice}
        </p>
      )}

      {loading ? (
        <p aria-live="polite" className="py-16 text-center text-sm text-zinc-400">
          Cargando catálogo...
        </p>
      ) : filteredProducts.length > 0 ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {filteredProducts.map((product) => (
            <article
              className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.025] transition hover:-translate-y-1 hover:border-violet-300/25"
              key={product.id}
            >
              <Link
                aria-label={`Ver detalles de ${product.name}`}
                className="block focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-violet-300"
                to={`/productos/${encodeURIComponent(product.id)}`}
              >
                <ProductImage product={product} />
              </Link>
              <div className="p-4">
                <div className="flex items-center justify-between gap-2">
                  {product.category && (
                    <p className="text-xs font-semibold uppercase tracking-wide text-violet-300">
                      {product.category}
                    </p>
                  )}
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${
                      product.stock > 0
                        ? "bg-emerald-400/10 text-emerald-300"
                        : "bg-zinc-500/15 text-zinc-400"
                    } ${product.category ? "" : "ml-auto"}`}
                  >
                    {product.stock > 0 ? "Disponible" : "Agotado"}
                  </span>
                </div>
                <div className="mt-1 flex min-w-0 items-start justify-between gap-2">
                  <h2 className="min-w-0 text-lg font-bold text-white">
                    <Link
                      className="rounded-sm hover:text-violet-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300"
                      to={`/productos/${encodeURIComponent(product.id)}`}
                    >
                      {product.name}
                    </Link>
                  </h2>
                  <p className="shrink-0 pt-1.5 text-sm font-bold text-violet-200 sm:text-base">
                    {priceFormatter.format(Number(product.price))}
                  </p>
                </div>
                <p className="mt-1 line-clamp-2 min-h-10 text-sm text-zinc-400">
                  {product.description || "Consulta los detalles de este producto."}
                </p>
                {Number.isFinite(Number(product.stock)) &&
                Number(product.stock) > 0 ? (
                  <div className="mt-3 grid grid-cols-[minmax(0,auto)_minmax(0,1fr)] items-end gap-2">
                    <QuantitySelector
                      className="min-w-0"
                      compact
                      id={`catalog-quantity-${product.id}`}
                      max={product.stock}
                      onChange={(quantity) =>
                        setQuantities((current) => ({
                          ...current,
                          [product.id]: quantity,
                        }))
                      }
                      productName={product.name}
                      value={quantities[product.id] ?? "1"}
                    />
                    {user ? (
                      <button
                        className="min-h-9 min-w-0 w-full rounded-xl bg-violet-500 px-2 py-2 text-xs font-semibold text-white transition hover:bg-violet-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
                        onClick={() => {
                          const quantityAdded = addToCart(
                            product,
                            quantities[product.id] ?? 1,
                          );
                          setCartNotice(
                            quantityAdded > 0
                              ? `Agregaste ${quantityAdded} ${
                                  quantityAdded === 1 ? "unidad" : "unidades"
                                } de ${product.name} al carrito.`
                              : `Ya tienes todas las unidades disponibles de ${product.name} en el carrito.`,
                          );
                        }}
                        type="button"
                      >
                        Agregar al carrito
                      </button>
                    ) : authStatus === "loading" ? (
                      <button
                        className="min-h-9 min-w-0 w-full rounded-xl bg-violet-500 px-2 py-2 text-xs font-semibold text-white opacity-50 sm:text-sm"
                        disabled
                        type="button"
                      >
                        Verificando sesión...
                      </button>
                    ) : (
                      <Link
                        className="flex min-h-9 min-w-0 w-full items-center justify-center rounded-xl bg-violet-500 px-2 py-2 text-center text-xs font-semibold text-white transition hover:bg-violet-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300 sm:text-sm"
                        state={{ from: { pathname: "/productos" } }}
                        to="/login"
                      >
                        Inicia sesión para agregar
                      </Link>
                    )}
                  </div>
                ) : (
                  <button
                    className="mt-3 w-full rounded-xl bg-violet-500 px-4 py-2.5 text-sm font-semibold text-white opacity-50"
                    disabled
                    type="button"
                  >
                    Agotado
                  </button>
                )}
                <Link
                  className="mt-3 block rounded-xl border border-white/10 px-4 py-2.5 text-center text-sm font-semibold text-zinc-200 transition hover:border-violet-300/40 hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300"
                  to={`/productos/${encodeURIComponent(product.id)}`}
                >
                  Ver detalles
                </Link>
              </div>
            </article>
          ))}
        </div>
      ) : products.length > 0 ? (
        <div className="rounded-2xl border border-white/10 bg-white/[0.025] px-6 py-12 text-center">
          <h2 className="text-lg font-bold text-white">
            No encontramos productos
          </h2>
          <p className="mt-2 text-sm text-zinc-400">
            Prueba con otro término o limpia la búsqueda.
          </p>
          <button
            className="mt-5 rounded-xl border border-violet-300/20 px-4 py-2 text-sm font-semibold text-violet-200 transition hover:bg-violet-400/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300"
            onClick={() => setSearchTerm("")}
            type="button"
          >
            Limpiar búsqueda
          </button>
        </div>
      ) : (
        <p className="rounded-2xl border border-white/10 p-10 text-center text-sm text-zinc-500">
          Aún no hay productos publicados.
        </p>
      )}
    </main>
  );
}
