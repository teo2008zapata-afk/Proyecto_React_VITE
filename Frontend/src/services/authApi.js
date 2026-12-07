const API_BASE_URL = import.meta.env.VITE_API_URL?.replace(/\/+$/, "");

export const isAuthApiConfigured = Boolean(API_BASE_URL);

export async function request(
  path,
  { body, method = "GET", unauthorizedMessage } = {},
) {
  if (!API_BASE_URL) {
    throw new Error(
      "El acceso no está conectado todavía. Configura VITE_API_URL para conectar el Backend.",
    );
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      credentials: "include",
      headers: {
        Accept: "application/json",
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error(
        "No se pudo conectar al Backend. Verifica su dirección y disponibilidad.",
        { cause: error },
      );
    }

    throw error;
  }

  let data = null;
  if (response.headers.get("content-type")?.includes("application/json")) {
    try {
      data = await response.json();
    } catch {
      throw new Error("El Backend respondió con datos JSON no válidos.");
    }
  }

  if (!response.ok) {
    const message =
      response.status === 401
        ? unauthorizedMessage || "El correo o la contraseña no son correctos."
        : response.status === 403
          ? "Tu cuenta no tiene permiso para realizar esta acción."
          : data?.message || "No se pudo completar la solicitud. Inténtalo de nuevo.";
    const error = new Error(message);
    error.status = response.status;
    if (data?.errors && typeof data.errors === "object" && !Array.isArray(data.errors)) {
      error.validationErrors = Object.fromEntries(
        Object.entries(data.errors).filter(([, value]) => typeof value === "string"),
      );
    }
    throw error;
  }

  return data;
}

function getUserFromResponse(data) {
  if (typeof data !== "object" || data === null || !("user" in data)) {
    throw new Error("El Backend respondió con un formato de usuario no válido.");
  }

  if (data.user !== null && typeof data.user !== "object") {
    throw new Error("El Backend respondió con un formato de usuario no válido.");
  }

  return data.user;
}

export async function signInRequest({ email, password, rememberMe }) {
  const data = await request("/auth/login", {
    method: "POST",
    body: { email, password, rememberMe },
  });
  const user = getUserFromResponse(data);

  if (!user) {
    throw new Error("El Backend no devolvió los datos del usuario.");
  }

  return user;
}

export async function getCurrentUser() {
  try {
    const data = await request("/auth/me");
    return getUserFromResponse(data);
  } catch (error) {
    if (error.status === 401) {
      return null;
    }

    throw error;
  }
}

export async function signOutRequest() {
  await request("/auth/logout", { method: "POST" });
}

export async function registerRequest({
  firstName,
  lastName,
  documentType,
  documentNumber,
  address,
  phone,
  email,
  password,
  dataTreatmentAccepted,
}) {
  await request("/auth/register", {
    method: "POST",
    body: {
      firstName,
      lastName,
      documentType,
      documentNumber,
      address,
      phone,
      email,
      password,
      dataTreatmentAccepted,
    },
  });
}

export async function requestPasswordReset(email) {
  await request("/auth/forgot-password", {
    method: "POST",
    body: { email },
  });
}

export async function resetPasswordRequest({ token, password }) {
  await request("/auth/reset-password", {
    method: "POST",
    body: { token, password },
  });
}
