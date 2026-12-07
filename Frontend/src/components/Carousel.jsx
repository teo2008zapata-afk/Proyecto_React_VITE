import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getProducts } from "../services/productApi.js";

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
      <div className="absolute inset-0 grid place-items-center bg-gradient-to-br from-violet-950 to-zinc-900 text-lg font-semibold text-violet-200">
        Devices Store
      </div>
    );
  }

  return (
    <img
      alt={product.name}
      className="product-image absolute inset-0 h-full w-full object-cover"
      onError={() => setHasError(true)}
      src={product.imageUrl}
    />
  );
}

const Carousel = () => {
  const [products, setProducts] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;
    getProducts()
      .then((result) => {
        if (isMounted) setProducts(result);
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

  useEffect(() => {
    if (products.length < 2) return undefined;

    const interval = setInterval(() => {
      setCurrentIndex((previous) => (previous + 1) % products.length);
    }, 5000);

    return () => clearInterval(interval);
  }, [products.length]);

  async function reloadProducts() {
    setLoading(true);
    setError("");
    try {
      setProducts(await getProducts());
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  const safeIndex = products.length > 0 ? currentIndex % products.length : 0;
  const currentProduct = products[safeIndex];

  function showPrevious() {
    setCurrentIndex((previous) =>
      previous === 0 ? products.length - 1 : previous - 1,
    );
  }

  function showNext() {
    setCurrentIndex((previous) => (previous + 1) % products.length);
  }

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
      <div className="mb-8 text-center sm:mb-10">
        <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-violet-300/20 bg-violet-400/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-violet-300">
          <span className="h-1.5 w-1.5 rounded-full bg-violet-300" />
          Productos Devices Store
        </span>
        <h1 className="mx-auto max-w-3xl text-4xl font-black tracking-tight text-white sm:text-5xl lg:text-6xl">
          Tecnología para todos
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-base leading-7 text-zinc-400 sm:text-lg">
          Descubre los productos disponibles en nuestro catálogo.
        </p>
      </div>

      {loading ? (
        <div
          aria-live="polite"
          className="grid min-h-72 place-items-center rounded-3xl border border-white/10 bg-zinc-900 text-sm text-zinc-400 sm:min-h-96"
        >
          Cargando productos...
        </div>
      ) : error ? (
        <div
          className="grid min-h-72 place-items-center rounded-3xl border border-rose-300/20 bg-rose-400/10 p-6 text-center sm:min-h-96"
          role="alert"
        >
          <div>
            <p className="text-sm text-rose-200">{error}</p>
            <button
              className="mt-4 rounded-lg border border-rose-200/20 px-4 py-2 text-sm font-semibold text-rose-100 hover:bg-rose-300/10"
              onClick={() => void reloadProducts()}
              type="button"
            >
              Reintentar
            </button>
          </div>
        </div>
      ) : currentProduct ? (
        <>
          <div className="relative isolate min-h-72 overflow-hidden rounded-3xl border border-white/10 bg-zinc-900 shadow-2xl shadow-violet-950/20 sm:min-h-96">
            <ProductImage key={currentProduct.id} product={currentProduct} />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/5" />
            <div className="absolute inset-x-0 bottom-0 p-6 text-left sm:p-10">
              <span className="mb-3 inline-flex rounded-full border border-white/20 bg-black/30 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-violet-200 backdrop-blur">
                {currentProduct.category || "Producto destacado"}
              </span>
              <h2 className="text-2xl font-bold tracking-tight text-white sm:text-4xl">
                {currentProduct.name}
              </h2>
              <p className="mt-2 max-w-xl text-sm leading-6 text-zinc-200 sm:text-base">
                {currentProduct.description || "Encuentra más información en nuestro catálogo."}
              </p>
              <p className="mt-3 text-xl font-bold text-white">
                {priceFormatter.format(Number(currentProduct.price))}
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-4">
                <Link
                  className="rounded-xl bg-violet-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  to="/productos"
                >
                  Ver catálogo
                </Link>
                <span className="text-xs font-medium text-zinc-200">
                  {currentProduct.stock > 0 ? "Disponible" : "Agotado"}
                </span>
                <span className="text-xs font-medium text-zinc-300">
                  Producto {safeIndex + 1} de {products.length}
                </span>
              </div>
            </div>
            {products.length > 1 && (
              <>
                <button
                  aria-label="Producto anterior"
                  className="absolute left-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-white/20 bg-black/40 text-xl text-white backdrop-blur transition hover:scale-105 hover:bg-violet-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:left-5"
                  onClick={showPrevious}
                  type="button"
                >
                  <span aria-hidden="true">&#10094;</span>
                </button>
                <button
                  aria-label="Siguiente producto"
                  className="absolute right-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-white/20 bg-black/40 text-xl text-white backdrop-blur transition hover:scale-105 hover:bg-violet-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:right-5"
                  onClick={showNext}
                  type="button"
                >
                  <span aria-hidden="true">&#10095;</span>
                </button>
              </>
            )}
          </div>

          {products.length > 1 && (
            <div
              aria-label="Seleccionar producto"
              className="mt-5 flex flex-wrap justify-center gap-2"
              role="group"
            >
              {products.map((product, index) => (
                <button
                  aria-current={safeIndex === index ? "true" : undefined}
                  aria-label={`Mostrar ${product.name}`}
                  className={`h-2 rounded-full transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300 ${
                    safeIndex === index
                      ? "w-7 bg-violet-400"
                      : "w-2 bg-zinc-600 hover:bg-zinc-400"
                  }`}
                  key={product.id}
                  onClick={() => setCurrentIndex(index)}
                  type="button"
                />
              ))}
            </div>
          )}
        </>
      ) : (
        <div className="grid min-h-72 place-items-center rounded-3xl border border-white/10 bg-zinc-900 p-6 text-center sm:min-h-96">
          <div>
            <h2 className="text-xl font-bold text-white">Aún no hay productos publicados</h2>
            <p className="mt-2 text-sm text-zinc-400">
              Cuando se agreguen productos activos, aparecerán aquí.
            </p>
            <Link
              className="mt-5 inline-flex rounded-xl border border-white/15 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/5"
              to="/productos"
            >
              Abrir catálogo
            </Link>
          </div>
        </div>
      )}
    </section>
  );
};

export default Carousel;
