import { useCallback, useEffect, useState } from "react";
import { getAdminOrders } from "../services/adminApi.js";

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

const statusLabels = {
  pending: "Pendiente",
  approved: "Aprobado",
  declined: "Rechazado",
  voided: "Anulado",
  error: "Error",
  inventory_conflict: "Requiere revisión",
};

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [requestNumber, setRequestNumber] = useState(0);

  const fetchOrders = useCallback(async () => {
    try {
      setOrders(await getAdminOrders());
      setError("");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    getAdminOrders()
      .then((result) => {
        if (isMounted) {
          setOrders(result);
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
  }, [requestNumber]);

  async function refreshOrders() {
    setLoading(true);
    await fetchOrders();
  }

  return (
    <section aria-label="Pedidos de clientes">
      <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-violet-300">
            Ventas
          </p>
          <h2 className="mt-2 text-2xl font-black tracking-tight text-white">
            Pedidos
          </h2>
          <p className="mt-2 text-sm text-zinc-400">
            Clientes, productos y estado de sus pedidos recientes.
          </p>
        </div>
        <button
          className="rounded-xl border border-white/10 px-4 py-2.5 text-sm font-medium text-zinc-200 transition hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300 disabled:cursor-not-allowed disabled:opacity-50"
          disabled={loading}
          onClick={() => {
            setLoading(true);
            setRequestNumber((current) => current + 1);
          }}
          type="button"
        >
          Actualizar pedidos
        </button>
      </header>

      {loading && (
        <p aria-live="polite" className="py-12 text-center text-sm text-zinc-400">
          Cargando pedidos...
        </p>
      )}
      {error && (
        <div
          className="rounded-xl border border-rose-300/20 bg-rose-400/10 px-4 py-3 text-sm text-rose-200"
          role="alert"
        >
          {error}
          <button
            className="ml-3 font-semibold underline underline-offset-2"
            onClick={refreshOrders}
            type="button"
          >
            Reintentar
          </button>
        </div>
      )}
      {!loading && !error && orders.length === 0 && (
        <p className="rounded-2xl border border-white/10 bg-white/[0.025] p-8 text-center text-sm text-zinc-400">
          Todavía no hay pedidos registrados.
        </p>
      )}
      {!loading && !error && orders.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border border-white/10">
          <table className="w-full min-w-[58rem] text-left text-sm">
            <thead className="bg-white/[0.025] text-xs uppercase tracking-wide text-zinc-500">
              <tr>
                <th className="px-4 py-3 font-semibold">Cliente</th>
                <th className="px-4 py-3 font-semibold">Pedido y productos</th>
                <th className="px-4 py-3 font-semibold">Fecha</th>
                <th className="px-4 py-3 font-semibold">Estado</th>
                <th className="px-4 py-3 text-right font-semibold">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {orders.map((order) => (
                <tr key={order.reference}>
                  <td className="px-4 py-4 align-top">
                    <p className="font-semibold text-white">{order.customerName}</p>
                    <p className="mt-1 text-xs text-zinc-400">{order.customerEmail}</p>
                  </td>
                  <td className="px-4 py-4 align-top">
                    <p className="font-mono text-xs text-zinc-400">
                      {order.reference}
                    </p>
                    <ul className="mt-2 space-y-1">
                      {order.items.map((item) => (
                        <li className="text-zinc-200" key={`${item.sku}-${item.name}`}>
                          {item.name} × {item.quantity}
                        </li>
                      ))}
                    </ul>
                  </td>
                  <td className="whitespace-nowrap px-4 py-4 align-top text-zinc-400">
                    {dateFormatter.format(new Date(order.createdAt))}
                  </td>
                  <td className="px-4 py-4 align-top">
                    <span className="rounded-full border border-violet-300/20 bg-violet-400/10 px-3 py-1 text-xs font-semibold text-violet-200">
                      {statusLabels[order.status] || "Estado no reconocido"}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-4 text-right align-top font-semibold text-white">
                    {priceFormatter.format(order.amountInCents / 100)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {!loading && !error && orders.length === 500 && (
        <p className="mt-3 text-xs text-zinc-500">
          Se muestran los 500 pedidos más recientes.
        </p>
      )}
    </section>
  );
}
