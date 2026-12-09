import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import FormNotice from "../components/auth/FormNotice.jsx";
import SubmitButton from "../components/auth/SubmitButton.jsx";
import { useAuth } from "../contexts/useAuth.js";
import { getOrderHistory } from "../services/paymentApi.js";

const roleLabels = {
  admin: "Administrador",
  employee: "Empleado",
  customer: "Cliente",
};

const orderStatusLabels = {
  pending: "Pendiente",
  approved: "Aprobado",
  declined: "Rechazado",
  voided: "Anulado",
  error: "Error",
  inventory_conflict: "Requiere revisión",
};

const priceFormatter = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const dateFormatter = new Intl.DateTimeFormat("es-CO", {
  dateStyle: "medium",
  timeStyle: "short",
});

export default function Cuenta() {
  const { signOut, user } = useAuth();
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [orders, setOrders] = useState([]);
  const [ordersError, setOrdersError] = useState("");
  const [ordersLoading, setOrdersLoading] = useState(true);
  const navigate = useNavigate();
  const permissions = Array.isArray(user.permissions) ? user.permissions : [];
  const roleLabel = roleLabels[user.role] || user.role || "Sin rol asignado";

  useEffect(() => {
    let isMounted = true;

    getOrderHistory()
      .then((history) => {
        if (isMounted) setOrders(history);
      })
      .catch((requestError) => {
        if (isMounted) setOrdersError(requestError.message);
      })
      .finally(() => {
        if (isMounted) setOrdersLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  async function handleSignOut() {
    setError("");
    setIsLoading(true);
    try {
      await signOut();
      navigate("/login", { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 items-center px-4 py-12 sm:px-6">
      <section className="w-full rounded-3xl border border-white/10 bg-white/[0.035] p-6 shadow-2xl shadow-violet-950/20 sm:p-9">
        <span className="inline-flex rounded-full border border-emerald-300/20 bg-emerald-400/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-emerald-300">
          Sesión activa
        </span>
        <h1 className="mt-4 text-3xl font-black tracking-tight text-white">
          Hola, {user.name || user.email}
        </h1>
        <p className="mt-2 text-sm text-zinc-400">{user.email}</p>
        <p className="mt-4 inline-flex rounded-full border border-violet-300/20 bg-violet-400/10 px-3 py-1 text-xs font-semibold text-violet-200">
          Rol: {roleLabel}
        </p>

        <section className="mt-8 border-t border-white/10 pt-6">
          <h2 className="text-lg font-bold text-white">Mis pedidos</h2>
          <p className="mt-1 text-sm text-zinc-400">
            Consulta los productos y el estado de tus compras.
          </p>

          {ordersLoading && (
            <p aria-live="polite" className="mt-4 text-sm text-zinc-400">
              Cargando tus pedidos...
            </p>
          )}
          {ordersError && (
            <div className="mt-4">
              <FormNotice>{ordersError}</FormNotice>
            </div>
          )}
          {!ordersLoading && !ordersError && orders.length === 0 && (
            <p className="mt-4 rounded-xl border border-white/10 bg-white/[0.025] px-4 py-3 text-sm text-zinc-400">
              Todavía no tienes pedidos registrados.
            </p>
          )}
          {orders.length > 0 && (
            <div className="mt-5 grid gap-4">
              {orders.map((order) => (
                <article
                  className="rounded-2xl border border-white/10 bg-white/[0.025] p-4"
                  key={order.reference}
                >
                  <header className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="break-all text-sm font-semibold text-white">
                        Pedido {order.reference}
                      </h3>
                      <p className="mt-1 text-xs text-zinc-500">
                        {dateFormatter.format(new Date(order.createdAt))}
                      </p>
                    </div>
                    <span className="rounded-full border border-violet-300/20 bg-violet-400/10 px-3 py-1 text-xs font-semibold text-violet-200">
                      {orderStatusLabels[order.status] || "Estado no reconocido"}
                    </span>
                  </header>

                  <ul className="mt-4 divide-y divide-white/10 border-y border-white/10">
                    {order.items.map((item) => (
                      <li
                        className="flex justify-between gap-4 py-3 text-sm"
                        key={`${item.sku}-${item.name}`}
                      >
                        <span className="text-zinc-300">
                          {item.name} × {item.quantity}
                        </span>
                        <span className="shrink-0 font-medium text-white">
                          {priceFormatter.format(item.lineTotalInCents / 100)}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <p className="mt-3 text-right text-sm font-bold text-white">
                    Total:{" "}
                    {priceFormatter.format(order.amountInCents / 100)}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>

        <div className="mt-8 border-t border-white/10 pt-6">
          <h2 className="text-sm font-semibold text-white">Permisos de tu cuenta</h2>
          {permissions.length > 0 ? (
            <ul className="mt-3 flex flex-wrap gap-2">
              {permissions.map((permission) => (
                <li
                  className="rounded-full border border-violet-300/20 bg-violet-400/10 px-3 py-1 text-xs text-violet-200"
                  key={permission}
                >
                  {permission}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-zinc-500">
              El Backend no asignó permisos a esta cuenta.
            </p>
          )}
        </div>

        {error && <div className="mt-6"><FormNotice>{error}</FormNotice></div>}
        <div className="mt-6 max-w-xs">
          <form onSubmit={(event) => { event.preventDefault(); void handleSignOut(); }}>
            <SubmitButton isLoading={isLoading}>Cerrar sesión</SubmitButton>
          </form>
        </div>
      </section>
    </main>
  );
}
