import { useEffect, useState } from "react";
import { getAdminProducts } from "../services/adminApi.js";

const roleGroups = [
  { code: "admin", label: "Administradores" },
  { code: "employee", label: "Empleados" },
  { code: "customer", label: "Clientes" },
];

const dateFormatter = new Intl.DateTimeFormat("es-CO", {
  dateStyle: "medium",
});

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Fecha no disponible" : dateFormatter.format(date);
}

function StatCard({ detail, label, value }) {
  return (
    <article className="rounded-2xl border border-white/10 bg-white/[0.025] p-5">
      <p className="text-sm font-medium text-zinc-400">{label}</p>
      <p className="mt-3 text-3xl font-black tracking-tight text-white">{value}</p>
      <p className="mt-2 text-xs text-zinc-500">{detail}</p>
    </article>
  );
}

export default function AdminOverview({ refreshKey, roles, users }) {
  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [productsError, setProductsError] = useState("");
  const [requestNumber, setRequestNumber] = useState(0);

  useEffect(() => {
    let isMounted = true;
    getAdminProducts()
      .then((result) => {
        if (isMounted) {
          setProducts(result);
          setProductsError("");
        }
      })
      .catch((error) => {
        if (isMounted) setProductsError(error.message);
      })
      .finally(() => {
        if (isMounted) setLoadingProducts(false);
      });

    return () => {
      isMounted = false;
    };
  }, [refreshKey, requestNumber]);

  const activeUsers = users.filter((account) => account.isActive);
  const activeProducts = products.filter((product) => product.isActive);
  const activeRoles = roles.filter((role) => role.isActive);
  const outOfStockProducts = activeProducts.filter(
    (product) => Number(product.stock) === 0,
  );
  const lowStockProducts = activeProducts
    .filter((product) => Number(product.stock) > 0 && Number(product.stock) <= 5)
    .sort((first, second) => Number(first.stock) - Number(second.stock))
    .slice(0, 5);
  const inventoryAlerts = [...outOfStockProducts, ...lowStockProducts].slice(0, 5);
  const recentUsers = users.slice(0, 5);

  function refreshProducts() {
    setLoadingProducts(true);
    setProductsError("");
    setRequestNumber((current) => current + 1);
  }

  return (
    <section aria-label="Resumen general de administración">
      <header className="mb-6">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-violet-300">
          Panel de control
        </p>
        <h2 className="mt-2 text-2xl font-black tracking-tight text-white">
          Resumen general
        </h2>
        <p className="mt-2 text-sm text-zinc-400">
          Estado de usuarios, catálogo, roles e inventario.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          detail={`${activeUsers.length} cuentas activas`}
          label="Usuarios cargados"
          value={users.length}
        />
        <StatCard
          detail={
            loadingProducts
              ? "Cargando catálogo..."
              : productsError
                ? "No se pudieron consultar"
                : `${products.length} productos en total`
          }
          label="Productos activos"
          value={loadingProducts ? "…" : productsError ? "—" : activeProducts.length}
        />
        <StatCard
          detail={`${roles.length} roles configurados`}
          label="Roles activos"
          value={activeRoles.length}
        />
        <StatCard
          detail="Productos activos con existencias en cero"
          label="Agotados"
          value={loadingProducts ? "…" : productsError ? "—" : outOfStockProducts.length}
        />
      </div>

      {productsError && (
        <div
          className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-300/20 bg-rose-400/10 px-4 py-3 text-sm text-rose-200"
          role="alert"
        >
          <span>{productsError}</span>
          <button
            className="rounded-lg border border-rose-200/20 px-3 py-1.5 font-semibold hover:bg-rose-300/10"
            onClick={refreshProducts}
            type="button"
          >
            Reintentar productos
          </button>
        </div>
      )}

      <div className="mt-6 grid gap-5 xl:grid-cols-2">
        <section className="rounded-2xl border border-white/10 bg-white/[0.025] p-5">
          <h3 className="text-lg font-bold text-white">Usuarios por rol</h3>
          <div className="mt-5 space-y-4">
            {roleGroups.map((group) => {
              const count = users.filter((account) => account.role === group.code).length;
              const percent = users.length
                ? Math.round((count / users.length) * 100)
                : 0;
              return (
                <div key={group.code}>
                  <div className="mb-2 flex justify-between gap-3 text-sm">
                    <span className="text-zinc-300">{group.label}</span>
                    <span className="font-semibold text-white">{count}</span>
                  </div>
                  <div
                    aria-label={`${group.label}: ${percent}%`}
                    className="h-2 overflow-hidden rounded-full bg-white/10"
                    role="img"
                  >
                    <div
                      className="h-full rounded-full bg-violet-400"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <p className="mt-4 text-xs text-zinc-500">
            El resumen usa hasta 500 usuarios, según el límite de consulta del Backend.
          </p>
        </section>

        <section className="rounded-2xl border border-white/10 bg-white/[0.025] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-white">Inventario por revisar</h3>
              <p className="mt-1 text-xs text-zinc-500">
                Productos activos agotados o con 5 unidades o menos.
              </p>
            </div>
            {loadingProducts && (
              <span className="text-xs text-zinc-500">Cargando...</span>
            )}
          </div>
          {inventoryAlerts.length > 0 ? (
            <ul className="mt-4 divide-y divide-white/10">
              {inventoryAlerts.map((product) => (
                <li
                  className="flex items-center justify-between gap-4 py-3"
                  key={product.id}
                >
                  <span className="min-w-0 truncate text-sm font-medium text-zinc-200">
                    {product.name}
                  </span>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${
                      Number(product.stock) === 0
                        ? "bg-rose-400/10 text-rose-300"
                        : "bg-amber-400/10 text-amber-200"
                    }`}
                  >
                    {Number(product.stock) === 0
                      ? "Agotado"
                      : `${product.stock} disponibles`}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-5 rounded-xl border border-white/10 px-4 py-6 text-center text-sm text-zinc-500">
              {productsError
                ? "No se pudo consultar el inventario."
                : loadingProducts
                  ? "Cargando inventario..."
                  : "No hay alertas de inventario."}
            </p>
          )}
        </section>

        <section className="rounded-2xl border border-white/10 bg-white/[0.025] p-5 xl:col-span-2">
          <h3 className="text-lg font-bold text-white">Registros recientes</h3>
          {recentUsers.length > 0 ? (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[36rem] text-left text-sm">
                <thead className="text-xs uppercase tracking-wide text-zinc-500">
                  <tr>
                    <th className="px-3 py-3 font-semibold">Usuario</th>
                    <th className="px-3 py-3 font-semibold">Correo</th>
                    <th className="px-3 py-3 font-semibold">Rol</th>
                    <th className="px-3 py-3 font-semibold">Registro</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {recentUsers.map((account) => (
                    <tr key={account.id}>
                      <td className="px-3 py-3 font-medium text-white">
                        {account.firstName} {account.lastName}
                      </td>
                      <td className="px-3 py-3 text-zinc-400">{account.email}</td>
                      <td className="px-3 py-3 capitalize text-zinc-300">
                        {account.role}
                      </td>
                      <td className="px-3 py-3 text-zinc-400">
                        {formatDate(account.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="mt-4 text-sm text-zinc-500">No hay usuarios registrados.</p>
          )}
        </section>

        <p className="rounded-xl border border-violet-300/10 bg-violet-400/5 px-4 py-3 text-sm text-zinc-400 xl:col-span-2">
          Los pedidos quedan registrados; su administración desde el panel aún no está habilitada.
        </p>
      </div>
    </section>
  );
}
