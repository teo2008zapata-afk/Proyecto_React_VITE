import { useState } from "react";
import { useNavigate } from "react-router-dom";
import FormNotice from "../components/auth/FormNotice.jsx";
import SubmitButton from "../components/auth/SubmitButton.jsx";
import { useAuth } from "../contexts/useAuth.js";

const roleLabels = {
  admin: "Administrador",
  employee: "Empleado",
  customer: "Cliente",
};

export default function Cuenta() {
  const { signOut, user } = useAuth();
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const permissions = Array.isArray(user.permissions) ? user.permissions : [];
  const roleLabel = roleLabels[user.role] || user.role || "Sin rol asignado";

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
