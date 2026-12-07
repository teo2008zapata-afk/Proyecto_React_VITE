import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useCart } from "../contexts/useCart.js";
import {
  getOrderStatus,
  verifyMercadoPagoPayment,
} from "../services/paymentApi.js";

const priceFormatter = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const statusMessages = {
  pending: "Mercado Pago aún está confirmando el pago.",
  approved: "Pago aprobado. Tu pedido quedó registrado.",
  declined: "El pago fue rechazado. Puedes verificarlo o intentarlo nuevamente.",
  voided: "El pago fue anulado.",
  error: "Mercado Pago no pudo completar el pago.",
  inventory_conflict:
    "Mercado Pago aprobó el pago, pero debemos revisar la disponibilidad del inventario. Comunícate con soporte.",
};

export default function PagoResultado() {
  const [searchParams] = useSearchParams();
  const reference = searchParams.get("reference") || "";
  const paymentId =
    searchParams.get("payment_id") ||
    searchParams.get("collection_id") ||
    searchParams.get("id") ||
    "";
  const { clearCart } = useCart();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(Boolean(reference));
  const [error, setError] = useState(
    reference ? "" : "No encontramos la referencia del pedido.",
  );
  const [refreshNumber, setRefreshNumber] = useState(0);

  useEffect(() => {
    if (!reference) return undefined;

    let isMounted = true;
    const fetchStatus = paymentId
      ? verifyMercadoPagoPayment(reference, paymentId)
      : getOrderStatus(reference);

    fetchStatus
      .then((result) => {
        if (!isMounted) return;
        setOrder(result);
        setError("");
        if (
          result.status === "approved" ||
          result.status === "inventory_conflict"
        ) {
          clearCart();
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
  }, [clearCart, paymentId, reference, refreshNumber]);

  function refreshStatus() {
    setError("");
    setLoading(true);
    setRefreshNumber((current) => current + 1);
  }

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
      <section className="rounded-2xl border border-white/10 bg-white/[0.025] p-6 sm:p-8">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-violet-300">
          Pago con Mercado Pago
        </p>
        <h1 className="mt-2 text-3xl font-black tracking-tight text-white">
          Estado de tu pedido
        </h1>

        {loading && (
          <p aria-live="polite" className="mt-6 text-sm text-zinc-400">
            Verificando el pago con Mercado Pago...
          </p>
        )}

        {error && (
          <p
            className="mt-6 rounded-xl border border-rose-300/20 bg-rose-400/10 px-4 py-3 text-sm text-rose-200"
            role="alert"
          >
            {error}
          </p>
        )}

        {order && (
          <>
            <p
              className={`mt-6 rounded-xl border px-4 py-3 text-sm ${
                order.status === "approved"
                  ? "border-emerald-300/20 bg-emerald-400/10 text-emerald-200"
                  : order.status === "inventory_conflict" ||
                      order.status === "declined" ||
                      order.status === "error" ||
                      order.status === "voided"
                    ? "border-amber-300/20 bg-amber-400/10 text-amber-200"
                    : "border-violet-300/20 bg-violet-400/10 text-violet-200"
              }`}
              role="status"
            >
              {statusMessages[order.status] || "Estado de pago no reconocido."}
            </p>

            <dl className="mt-6 grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-zinc-500">Referencia</dt>
                <dd className="mt-1 break-all font-mono text-zinc-200">
                  {order.reference}
                </dd>
              </div>
              <div>
                <dt className="text-zinc-500">Total</dt>
                <dd className="mt-1 font-semibold text-white">
                  {priceFormatter.format(order.amountInCents / 100)}
                </dd>
              </div>
            </dl>

            <ul className="mt-6 divide-y divide-white/10 border-y border-white/10">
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

            {order.status === "pending" && (
              <button
                className="mt-6 inline-flex rounded-xl border border-white/10 px-4 py-2.5 text-sm font-semibold text-zinc-200 transition hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300 disabled:opacity-50"
                disabled={loading}
                onClick={refreshStatus}
                type="button"
              >
                Verificar pago nuevamente
              </button>
            )}
          </>
        )}

        <Link
          className="mt-7 inline-flex rounded-xl bg-violet-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300"
          to="/productos"
        >
          Volver a la tienda
        </Link>
      </section>
    </main>
  );
}
