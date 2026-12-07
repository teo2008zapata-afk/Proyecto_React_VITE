import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../contexts/useAuth.js";

export default function ProtectedRoute({
  children,
  requiredPermission,
  requiredPermissions,
}) {
  const { refreshSession, sessionError, status, user } = useAuth();
  const location = useLocation();

  if (status === "loading") {
    return (
      <main className="flex flex-1 items-center justify-center px-4 py-20">
        <p aria-live="polite" className="text-sm text-zinc-400">
          Verificando tu sesión...
        </p>
      </main>
    );
  }

  if (status === "error") {
    return (
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center gap-4 px-4 py-20 text-center">
        <p className="text-sm text-rose-200" role="alert">{sessionError}</p>
        <button
          className="rounded-lg border border-white/15 px-4 py-2 text-sm text-white transition hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-violet-300"
          onClick={refreshSession}
          type="button"
        >
          Reintentar
        </button>
      </main>
    );
  }

  if (!user) {
    return <Navigate replace state={{ from: location }} to="/login" />;
  }

  const permissionsToCheck = requiredPermissions || [requiredPermission];
  if (
    permissionsToCheck.some(Boolean) &&
    (!Array.isArray(user.permissions) ||
      !permissionsToCheck.some((permission) => user.permissions.includes(permission)))
  ) {
    return (
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-4 py-20 text-center">
        <h1 className="text-3xl font-bold text-white">Acceso denegado</h1>
        <p className="mt-3 text-zinc-400">
          Tu usuario no tiene permiso para ver esta página.
        </p>
      </main>
    );
  }

  return children;
}
