import { request } from "./authApi.js";

export async function getProducts() {
  const data = await request("/products");
  if (!Array.isArray(data?.products)) {
    throw new Error("El Backend respondió con una lista de productos no válida.");
  }
  return data.products;
}
