import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/useAuth.js";
import { getUserDisplayName } from "../utils/userDisplay.js";
import logo from "../assets/logo.png";

const sectionClass = (isActive) =>
  `flex min-h-11 shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300 lg:w-full ${
    isActive
      ? "bg-violet-400/15 text-violet-200"
      : "text-zinc-400 hover:bg-white/5 hover:text-white"
  }`;

export default function AdminSidebar({
  user,
  activeAdminTab,
  onAdminTabChange,
  onReturnToSite,
  showAdminSections,
}) {
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState("");
  const displayName = getUserDisplayName(user);
  const roleLabels = {
    admin: "Administrador",
    employee: "Empleado",
  };
  const roleLabel = roleLabels[user?.role] || user?.role || "Usuario";
  const permissions = Array.isArray(user?.permissions) ? user.permissions : [];
  const sections = [
    ...(user?.role === "admin"
      ? [{ id: "overview", label: "Resumen" }]
      : []),
    { id: "users", label: "Usuarios", permission: "users:read" },
    { id: "roles", label: "Roles y permisos", permission: "roles:read" },
    { id: "products", label: "Productos", permission: "products:read" },
    { id: "orders", label: "Pedidos", permission: "orders:read" },
  ].filter(
    (section) => !section.permission || permissions.includes(section.permission),
  );

  async function handleSignOut() {
    setSignOutError("");
    setIsSigningOut(true);
    try {
      await signOut();
      navigate("/login", { replace: true });
    } catch (error) {
      setSignOutError(error.message);
    } finally {
      setIsSigningOut(false);
    }
  }

  return (
    <aside className="z-20 flex w-full shrink-0 flex-col border-b border-white/10 bg-[#11111a] p-5 shadow-xl shadow-black/10 lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:overflow-y-auto lg:border-b-0 lg:border-r">
      <div className="mb-5 flex justify-center border-b border-white/10 px-2 pb-5">
        <NavLink
          aria-label="Devices Store, ir al inicio"
          className="inline-flex w-full justify-center rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-400"
          to="/"
        >
          <img
            alt="Devices Store"
            className="h-20 w-20 object-contain"
            src={logo}
          />
        </NavLink>
      </div>

      {user && (
        <div className="mb-2 rounded-2xl border border-violet-300/15 bg-violet-400/10 px-3 py-3">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-violet-300">
            Sesión iniciada
          </p>
          <p className="mt-1 truncate text-sm font-bold text-white" title={displayName}>
            {displayName}
          </p>
          <p className="mt-0.5 text-xs text-zinc-400">{roleLabel}</p>
        </div>
      )}

      {showAdminSections && sections.length > 0 && (
        <nav aria-label="Secciones de administración" className="mt-5 border-t border-white/10 pt-4">
          <p className="mb-1 px-3 py-2 text-xs font-bold uppercase tracking-[0.16em] text-zinc-500">
            Administración
          </p>
          <div
            aria-label="Secciones administrativas"
            className="flex gap-1.5 overflow-x-auto rounded-2xl border border-white/5 bg-[#09090f]/50 p-1.5 lg:flex-col lg:overflow-visible"
            role="tablist"
          >
            {sections.map((section) => (
              <button
                key={section.id}
                id={`admin-tab-${section.id}`}
                aria-controls="admin-panel"
                aria-selected={activeAdminTab === section.id}
                className={sectionClass(activeAdminTab === section.id)}
                onClick={() => onAdminTabChange(section.id)}
                role="tab"
                type="button"
              >
                <span
                  aria-hidden="true"
                  className={`size-2 shrink-0 rounded-full ${
                    activeAdminTab === section.id ? "bg-violet-300" : "bg-zinc-600"
                  }`}
                />
                {section.label}
              </button>
            ))}
          </div>
        </nav>
      )}

      <div className="mt-auto border-t border-white/10 pt-4">
        <nav aria-label="Enlace al sitio web" className="mb-2">
          <NavLink
            className="flex items-center gap-3 rounded-xl border border-violet-300/15 bg-violet-400/10 px-3 py-3 text-sm font-semibold text-violet-200 transition hover:border-violet-300/30 hover:bg-violet-400/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300"
            end
            onClick={onReturnToSite}
            to="/"
          >
            <svg
              aria-hidden="true"
              className="size-4 shrink-0"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="1.8"
            >
              <path d="M10 19 3 12l7-7M3 12h18" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Volver al sitio web
          </NavLink>
        </nav>
        {signOutError && (
          <p className="mb-2 rounded-xl border border-rose-300/15 bg-rose-400/10 px-3 py-2 text-sm text-rose-200" role="alert">
            {signOutError}
          </p>
        )}
        <button
          className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold text-rose-300 transition hover:bg-rose-400/10 hover:text-rose-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-300 disabled:cursor-not-allowed disabled:opacity-50"
          disabled={isSigningOut}
          onClick={() => void handleSignOut()}
          type="button"
        >
          <svg
            aria-hidden="true"
            className="size-4 shrink-0"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="1.8"
          >
            <path d="M10 17l5-5-5-5m5 5H3m9-9h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {isSigningOut ? "Cerrando sesión..." : "Cerrar sesión"}
        </button>
      </div>
    </aside>
  );
}
