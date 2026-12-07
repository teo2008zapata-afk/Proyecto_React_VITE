import { useCallback, useEffect, useRef, useState } from "react";
import {
  createAdminProduct,
  deleteAdminProduct,
  getAdminProducts,
  updateAdminProduct,
} from "../services/adminApi.js";
import { normalizeSearchValue } from "../utils/search.js";

const initialProduct = {
  name: "",
  sku: "",
  description: "",
  category: "",
  price: "",
  stock: "0",
  imageUrl: "",
  isActive: true,
};
const inputClass =
  "mt-1 w-full rounded-xl border border-white/10 bg-[#11111a] px-3 py-2.5 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-violet-400 focus:ring-2 focus:ring-violet-400/20";
const labelClass = "block text-sm font-medium text-zinc-300";
const primaryButtonClass =
  "inline-flex items-center justify-center rounded-xl bg-violet-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300 disabled:cursor-not-allowed disabled:opacity-50";
const secondaryButtonClass =
  "inline-flex items-center justify-center rounded-xl border border-white/10 px-4 py-2.5 text-sm font-medium text-zinc-200 transition hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300 disabled:cursor-not-allowed disabled:opacity-50";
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

export default function AdminProducts({ canManage }) {
  const productFormRef = useRef(null);
  const productNameRef = useRef(null);
  const [products, setProducts] = useState([]);
  const [draft, setDraft] = useState(null);
  const [editingProductId, setEditingProductId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [productSearch, setProductSearch] = useState("");
  const productFormOpen = draft !== null;

  const fetchProducts = useCallback(() => getAdminProducts(), []);
  const normalizedProductSearch = normalizeSearchValue(productSearch.trim());
  const filteredProducts = normalizedProductSearch
    ? products.filter((product) =>
        normalizeSearchValue(product.name).includes(normalizedProductSearch),
      )
    : products;

  const refreshProducts = useCallback(async () => {
    try {
      setProducts(await fetchProducts());
      setError("");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [fetchProducts]);

  useEffect(() => {
    let isMounted = true;
    fetchProducts()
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
  }, [fetchProducts]);

  useEffect(() => {
    if (!productFormOpen) return;

    productFormRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
    productNameRef.current?.focus({ preventScroll: true });
  }, [editingProductId, productFormOpen]);

  function startCreate() {
    setEditingProductId(null);
    setDraft({ ...initialProduct });
    setError("");
    setNotice("");
    setFieldErrors({});
  }

  function startEdit(product) {
    setEditingProductId(product.id);
    setDraft({
      name: product.name,
      sku: product.sku,
      description: product.description,
      category: product.category || "",
      price: product.price,
      stock: String(product.stock),
      imageUrl: product.imageUrl || "",
      isActive: product.isActive,
    });
    setError("");
    setNotice("");
    setFieldErrors({});
  }

  function cancelEdit() {
    setDraft(null);
    setEditingProductId(null);
    setFieldErrors({});
  }

  function updateDraft(field, value) {
    setDraft((currentDraft) => ({ ...currentDraft, [field]: value }));
    setFieldErrors((currentErrors) => {
      if (!currentErrors[field]) return currentErrors;
      const nextErrors = { ...currentErrors };
      delete nextErrors[field];
      return nextErrors;
    });
  }

  async function submitProduct(event) {
    event.preventDefault();
    if (!draft) return;

    setSaving(true);
    setError("");
    setNotice("");
    setFieldErrors({});
    try {
      const payload = {
        ...draft,
        name: draft.name.trim(),
        sku: draft.sku.trim(),
        category: draft.category.trim(),
        imageUrl: draft.imageUrl.trim(),
      };
      if (editingProductId) {
        await updateAdminProduct(editingProductId, payload);
        setNotice("El producto se actualizó correctamente.");
      } else {
        await createAdminProduct(payload);
        setNotice("El producto se creó correctamente.");
      }
      cancelEdit();
      setLoading(true);
      await refreshProducts();
    } catch (requestError) {
      setError(requestError.message);
      setFieldErrors(requestError.validationErrors || {});
    } finally {
      setSaving(false);
    }
  }

  async function removeProduct(product) {
    const confirmed = window.confirm(
      `¿Eliminar permanentemente «${product.name}»? Esta acción no se puede deshacer.`,
    );
    if (!confirmed) return;

    setSaving(true);
    setError("");
    setNotice("");
    try {
      await deleteAdminProduct(product.id);
      setNotice("El producto se eliminó permanentemente.");
      if (editingProductId === product.id) cancelEdit();
      setLoading(true);
      await refreshProducts();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section aria-label="Administración de productos">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white">Productos</h2>
          <p className="mt-1 text-sm text-zinc-400">
            {products.length} producto(s) en el catálogo.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            className={secondaryButtonClass}
            disabled={loading}
            onClick={() => {
              setLoading(true);
              void refreshProducts();
            }}
            type="button"
          >
            Actualizar
          </button>
          {canManage && (
            <button className={primaryButtonClass} onClick={startCreate} type="button">
              Crear producto
            </button>
          )}
        </div>
      </div>

      <div className="mb-5 max-w-lg">
        <label
          className="mb-2 block text-sm font-medium text-zinc-300"
          htmlFor="admin-product-search"
        >
          Buscar producto por nombre
        </label>
        <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.035] px-4 transition focus-within:border-violet-300/40 focus-within:ring-2 focus-within:ring-violet-400/15">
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
            className="min-w-0 flex-1 bg-transparent py-3 text-sm text-white outline-none placeholder:text-zinc-500"
            id="admin-product-search"
            onChange={(event) => setProductSearch(event.target.value)}
            placeholder="Escribe el nombre del producto"
            type="search"
            value={productSearch}
          />
          {productSearch && (
            <button
              aria-label="Limpiar búsqueda de productos"
              className="grid size-8 shrink-0 place-items-center rounded-lg text-zinc-400 transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300"
              onClick={() => setProductSearch("")}
              type="button"
            >
              <span aria-hidden="true">×</span>
            </button>
          )}
        </div>
        {normalizedProductSearch && (
          <p aria-live="polite" className="mt-2 text-xs text-zinc-500">
            {filteredProducts.length} de {products.length} producto(s)
            encontrados.
          </p>
        )}
      </div>

      {error && (
        <div
          className="mb-5 rounded-xl border border-rose-300/20 bg-rose-400/10 px-4 py-3 text-sm text-rose-200"
          role="alert"
        >
          {error}
        </div>
      )}
      {notice && (
        <div
          className="mb-5 rounded-xl border border-emerald-300/20 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-200"
          role="status"
        >
          {notice}
        </div>
      )}

      {draft && canManage && (
        <form
          className="mb-6 rounded-2xl border border-violet-300/20 bg-white/[0.035] p-5 sm:p-6"
          onSubmit={(event) => void submitProduct(event)}
          ref={productFormRef}
        >
          <h3 className="mb-5 text-lg font-bold text-white">
            {editingProductId ? "Editar producto" : "Crear producto"}
          </h3>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className={labelClass} htmlFor="productName">
              Nombre
              <input
                autoComplete="off"
                aria-describedby={fieldErrors.name ? "productNameError" : undefined}
                aria-invalid={Boolean(fieldErrors.name)}
                className={inputClass}
                id="productName"
                maxLength={20}
                minLength={2}
                onChange={(event) => updateDraft("name", event.target.value)}
                ref={productNameRef}
                required
                value={draft.name}
              />
              {fieldErrors.name && <span className="mt-1 block text-xs text-rose-300" id="productNameError">{fieldErrors.name}</span>}
            </label>
            <label className={labelClass} htmlFor="productSku">
              SKU
              <input
                autoComplete="off"
                aria-describedby={fieldErrors.sku ? "productSkuError" : undefined}
                aria-invalid={Boolean(fieldErrors.sku)}
                className={inputClass}
                id="productSku"
                maxLength={20}
                onChange={(event) => updateDraft("sku", event.target.value)}
                required
                value={draft.sku}
              />
              {fieldErrors.sku && <span className="mt-1 block text-xs text-rose-300" id="productSkuError">{fieldErrors.sku}</span>}
            </label>
            <label className={labelClass} htmlFor="productCategory">
              Categoría
              <input
                aria-describedby={fieldErrors.category ? "productCategoryError" : undefined}
                aria-invalid={Boolean(fieldErrors.category)}
                className={inputClass}
                id="productCategory"
                maxLength={20}
                onChange={(event) => updateDraft("category", event.target.value)}
                value={draft.category}
              />
              {fieldErrors.category && <span className="mt-1 block text-xs text-rose-300" id="productCategoryError">{fieldErrors.category}</span>}
            </label>
            <label className={labelClass} htmlFor="productPrice">
              Precio (COP)
              <input
                aria-describedby={fieldErrors.price ? "productPriceError" : undefined}
                aria-invalid={Boolean(fieldErrors.price)}
                className={inputClass}
                id="productPrice"
                max="1000000000"
                min="0.01"
                onChange={(event) => updateDraft("price", event.target.value)}
                required
                step="0.01"
                type="number"
                value={draft.price}
              />
              {fieldErrors.price && <span className="mt-1 block text-xs text-rose-300" id="productPriceError">{fieldErrors.price}</span>}
            </label>
            <label className={labelClass} htmlFor="productStock">
              Stock
              <input
                aria-describedby={fieldErrors.stock ? "productStockError" : undefined}
                aria-invalid={Boolean(fieldErrors.stock)}
                className={inputClass}
                id="productStock"
                max="2147483647"
                min="0"
                onChange={(event) => updateDraft("stock", event.target.value)}
                required
                step="1"
                type="number"
                value={draft.stock}
              />
              {fieldErrors.stock && <span className="mt-1 block text-xs text-rose-300" id="productStockError">{fieldErrors.stock}</span>}
            </label>
            <label className={labelClass} htmlFor="productImageUrl">
              URL de imagen
              <input
                aria-describedby={fieldErrors.imageUrl ? "productImageUrlError" : undefined}
                aria-invalid={Boolean(fieldErrors.imageUrl)}
                className={inputClass}
                id="productImageUrl"
                maxLength={2048}
                onChange={(event) => updateDraft("imageUrl", event.target.value)}
                placeholder="https://..."
                type="url"
                value={draft.imageUrl}
              />
              {fieldErrors.imageUrl && <span className="mt-1 block text-xs text-rose-300" id="productImageUrlError">{fieldErrors.imageUrl}</span>}
            </label>
            <label className={`${labelClass} sm:col-span-2 lg:col-span-3`} htmlFor="productDescription">
              Descripción
              <textarea
                aria-describedby={fieldErrors.description ? "productDescriptionError" : undefined}
                aria-invalid={Boolean(fieldErrors.description)}
                className={`${inputClass} min-h-24 resize-y`}
                id="productDescription"
                maxLength={255}
                onChange={(event) =>
                  updateDraft("description", event.target.value)
                }
                value={draft.description}
              />
              {fieldErrors.description && <span className="mt-1 block text-xs text-rose-300" id="productDescriptionError">{fieldErrors.description}</span>}
            </label>
            <label className="flex items-center gap-3 rounded-xl border border-white/10 px-3 py-3 text-sm text-zinc-300">
              <input
                checked={draft.isActive}
                className="size-4 accent-violet-400"
                onChange={(event) =>
                  setDraft({ ...draft, isActive: event.target.checked })
                }
                type="checkbox"
              />
              Producto visible en el catálogo
            </label>
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            <button className={primaryButtonClass} disabled={saving} type="submit">
              {saving ? "Guardando..." : "Guardar producto"}
            </button>
            <button
              className={secondaryButtonClass}
              disabled={saving}
              onClick={cancelEdit}
              type="button"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p aria-live="polite" className="py-12 text-center text-sm text-zinc-400">
          Cargando productos...
        </p>
      ) : filteredProducts.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-3">
          {filteredProducts.map((product) => (
            <article
              className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.025]"
              key={product.id}
            >
              <ProductImage product={product} />
              <div className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-white">{product.name}</h3>
                    <p className="mt-1 text-xs text-zinc-500">
                      SKU: {product.sku}
                      {product.category ? ` · ${product.category}` : ""}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${
                      product.isActive
                        ? "bg-emerald-400/10 text-emerald-300"
                        : "bg-zinc-500/15 text-zinc-400"
                    }`}
                  >
                    {product.isActive ? "Activo" : "Inactivo"}
                  </span>
                </div>
                <p className="mt-3 line-clamp-3 min-h-10 text-sm text-zinc-400">
                  {product.description || "Sin descripción."}
                </p>
                <div className="mt-4 flex items-end justify-between gap-3">
                  <div>
                    <p className="text-lg font-bold text-violet-200">
                      {priceFormatter.format(Number(product.price))}
                    </p>
                    <p className="mt-1 text-xs text-zinc-500">
                      Stock: {product.stock}
                    </p>
                  </div>
                  {canManage && (
                    <div className="flex gap-2">
                      <button
                        className="rounded-lg border border-white/10 px-3 py-2 text-xs font-medium text-zinc-200 hover:bg-white/5"
                        disabled={saving}
                        onClick={() => startEdit(product)}
                        type="button"
                      >
                        Editar
                      </button>
                      <button
                        className="rounded-lg border border-rose-300/20 px-3 py-2 text-xs font-medium text-rose-200 hover:bg-rose-400/10 disabled:opacity-50"
                        disabled={saving}
                        onClick={() => void removeProduct(product)}
                        type="button"
                      >
                        Eliminar
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : products.length > 0 ? (
        <div className="rounded-2xl border border-white/10 bg-white/[0.025] px-6 py-10 text-center">
          <p className="text-sm text-zinc-400">
            No hay productos que coincidan con ese nombre.
          </p>
          <button
            className="mt-4 rounded-lg border border-white/10 px-3 py-2 text-sm font-semibold text-zinc-200 transition hover:bg-white/5"
            onClick={() => setProductSearch("")}
            type="button"
          >
            Limpiar búsqueda
          </button>
        </div>
      ) : (
        <p className="rounded-2xl border border-white/10 p-10 text-center text-sm text-zinc-500">
          Todavía no hay productos en el catálogo.
        </p>
      )}
    </section>
  );
}
