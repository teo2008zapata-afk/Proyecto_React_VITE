import { request } from "./authApi.js";

export async function createMercadoPagoCheckout(items) {
  return request("/payments/mercadopago/checkout", {
    method: "POST",
    body: {
      items: items.map(({ product, quantity }) => ({
        productId: product.id,
        quantity,
      })),
    },
  });
}

export async function verifyMercadoPagoPayment(reference, paymentId) {
  return request("/payments/mercadopago/verify", {
    method: "POST",
    body: { reference, paymentId },
  });
}

export async function getOrderStatus(reference) {
  return request(`/payments/orders/${encodeURIComponent(reference)}`);
}

export async function getOrderHistory() {
  const result = await request("/payments/orders");
  if (!Array.isArray(result?.orders)) {
    throw new Error("El Backend respondió con un historial de pedidos no válido.");
  }
  return result.orders;
}
