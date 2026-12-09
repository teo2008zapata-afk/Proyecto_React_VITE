import { request } from "./authApi.js";

function adminRequest(path, options) {
  return request(path, {
    ...options,
    unauthorizedMessage: "Tu sesión expiró. Inicia sesión para continuar.",
  });
}

export async function getAdminUsers() {
  const data = await adminRequest("/admin/users");
  if (!Array.isArray(data?.users)) {
    throw new Error("El Backend respondió con una lista de usuarios no válida.");
  }
  return data.users;
}

export async function createAdminUser(user) {
  return adminRequest("/admin/users", { method: "POST", body: user });
}

export async function updateAdminUser(userId, user) {
  return adminRequest(`/admin/users/${encodeURIComponent(userId)}`, {
    method: "PUT",
    body: user,
  });
}

export async function deleteAdminUser(userId) {
  return adminRequest(`/admin/users/${encodeURIComponent(userId)}`, {
    method: "DELETE",
  });
}

export async function getAdminRoles() {
  const data = await adminRequest("/admin/roles");
  if (!Array.isArray(data?.roles)) {
    throw new Error("El Backend respondió con una lista de roles no válida.");
  }
  return data.roles;
}

export async function getAdminPermissions() {
  const data = await adminRequest("/admin/roles/permissions");
  if (!Array.isArray(data?.permissions)) {
    throw new Error("El Backend respondió con una lista de permisos no válida.");
  }
  return data.permissions;
}

export async function getAdminProducts() {
  const data = await adminRequest("/admin/products");
  if (!Array.isArray(data?.products)) {
    throw new Error("El Backend respondió con una lista de productos no válida.");
  }
  return data.products;
}

export async function getAdminOrders() {
  const data = await adminRequest("/admin/orders");
  if (!Array.isArray(data?.orders)) {
    throw new Error("El Backend respondió con una lista de pedidos no válida.");
  }
  return data.orders;
}

export async function createAdminProduct(product) {
  return adminRequest("/admin/products", { method: "POST", body: product });
}

export async function updateAdminProduct(productId, product) {
  return adminRequest(`/admin/products/${encodeURIComponent(productId)}`, {
    method: "PUT",
    body: product,
  });
}

export async function deleteAdminProduct(productId) {
  return adminRequest(`/admin/products/${encodeURIComponent(productId)}`, {
    method: "DELETE",
  });
}

export async function updateAdminRole(roleCode, role) {
  return adminRequest(`/admin/roles/${encodeURIComponent(roleCode)}`, {
    method: "PUT",
    body: role,
  });
}
