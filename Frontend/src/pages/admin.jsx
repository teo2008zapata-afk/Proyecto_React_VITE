import { useCallback, useEffect, useState } from "react";
import {
  createAdminUser,
  deleteAdminUser,
  getAdminPermissions,
  getAdminRoles,
  getAdminUsers,
  updateAdminRole,
  updateAdminUser,
} from "../services/adminApi.js";
import { useAuth } from "../contexts/useAuth.js";
import AdminProducts from "../components/AdminProducts.jsx";
import AdminOrders from "../components/AdminOrders.jsx";
import AdminOverview from "../components/AdminOverview.jsx";
import { getUserDisplayName } from "../utils/userDisplay.js";
import { normalizeSearchValue } from "../utils/search.js";

const fieldClass =
  "mt-1 w-full rounded-xl border border-white/10 bg-[#11111a] px-3 py-2.5 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-violet-400 focus:ring-2 focus:ring-violet-400/20";
const labelClass = "block text-sm font-medium text-zinc-300";
const primaryButtonClass =
  "inline-flex items-center justify-center rounded-xl bg-violet-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300 disabled:cursor-not-allowed disabled:opacity-50";
const secondaryButtonClass =
  "inline-flex items-center justify-center rounded-xl border border-white/10 px-4 py-2.5 text-sm font-medium text-zinc-200 transition hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300 disabled:cursor-not-allowed disabled:opacity-50";
const initialUser = {
  firstName: "",
  lastName: "",
  documentType: "CC",
  documentNumber: "",
  address: "",
  phone: "",
  email: "",
  password: "",
  role: "customer",
  isActive: true,
  dataTreatmentAccepted: false,
};
const roleLabels = {
  admin: "Administrador",
  employee: "Empleado",
  customer: "Cliente",
};

function getRoleLabel(roleCode) {
  return roleLabels[roleCode] || roleCode;
}

function FormField({ children, label, name, ...props }) {
  return (
    <label className={labelClass} htmlFor={name}>
      {label}
      <input className={fieldClass} id={name} name={name} {...props} />
      {children}
    </label>
  );
}

export default function Admin({ tab }) {
  const { user } = useAuth();
  const displayName = getUserDisplayName(user);
  const permissions = Array.isArray(user?.permissions) ? user.permissions : [];
  const canReadUsers = permissions.includes("users:read");
  const canManageUsers = permissions.includes("users:manage");
  const canManageRoles = permissions.includes("roles:manage");
  const canReadRoles = permissions.includes("roles:read");
  const canManageProducts = permissions.includes("products:manage");
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [availablePermissions, setAvailablePermissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [userDraft, setUserDraft] = useState(null);
  const [userSearch, setUserSearch] = useState("");
  const [editingUserId, setEditingUserId] = useState(null);
  const [roleDraft, setRoleDraft] = useState(null);
  const [editingRoleCode, setEditingRoleCode] = useState(null);
  const [overviewRefreshKey, setOverviewRefreshKey] = useState(0);

  const fetchData = useCallback(
    () =>
      Promise.all([
        canReadUsers ? getAdminUsers() : Promise.resolve([]),
        canReadRoles ? getAdminRoles() : Promise.resolve([]),
        canReadRoles ? getAdminPermissions() : Promise.resolve([]),
      ]),
    [canReadRoles, canReadUsers],
  );

  const loadData = useCallback(async () => {
    try {
      const [nextUsers, nextRoles, nextPermissions] = await fetchData();
      setUsers(nextUsers);
      setRoles(nextRoles);
      setAvailablePermissions(nextPermissions);
      setError("");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [fetchData]);

  useEffect(() => {
    let isMounted = true;
    fetchData()
      .then(([nextUsers, nextRoles, nextPermissions]) => {
        if (!isMounted) return;
        setUsers(nextUsers);
        setRoles(nextRoles);
        setAvailablePermissions(nextPermissions);
        setError("");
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
  }, [fetchData]);

  function startCreateUser() {
    setEditingUserId(null);
    setUserDraft({ ...initialUser });
    setError("");
    setNotice("");
  }

  function startEditUser(account) {
    setEditingUserId(account.id);
    setUserDraft({
      firstName: account.firstName,
      lastName: account.lastName,
      documentType: account.documentType,
      documentNumber: account.documentNumber,
      address: account.address,
      phone: account.phone,
      email: account.email,
      role: account.role,
      isActive: account.isActive,
      dataTreatmentAccepted: true,
      password: "",
    });
    setError("");
    setNotice("");
  }

  function cancelUserForm() {
    setUserDraft(null);
    setEditingUserId(null);
  }

  async function submitUser(event) {
    event.preventDefault();
    if (!userDraft) return;

    setSaving(true);
    setError("");
    setNotice("");
    try {
      const payload = {
        firstName: userDraft.firstName,
        lastName: userDraft.lastName,
        documentType: userDraft.documentType,
        documentNumber: userDraft.documentNumber,
        address: userDraft.address,
        phone: userDraft.phone,
        email: userDraft.email,
        role: userDraft.role,
        isActive: userDraft.isActive,
      };
      if (editingUserId) {
        await updateAdminUser(editingUserId, payload);
        setNotice("Los datos del usuario se actualizaron.");
      } else {
        await createAdminUser({
          ...payload,
          password: userDraft.password,
          dataTreatmentAccepted: userDraft.dataTreatmentAccepted,
        });
        setNotice("El usuario se creó correctamente.");
      }
      cancelUserForm();
      setLoading(true);
      await loadData();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  async function removeUser(account) {
    const confirmed = window.confirm(
      `¿Eliminar permanentemente la cuenta de ${account.firstName} ${account.lastName}? Esta acción no se puede deshacer.`,
    );
    if (!confirmed) return;

    setError("");
    setNotice("");
    try {
      await deleteAdminUser(account.id);
      setNotice("La cuenta se eliminó permanentemente.");
      if (editingUserId === account.id) cancelUserForm();
      setLoading(true);
      await loadData();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  function startEditRole(role) {
    setEditingRoleCode(role.roleCode);
    setRoleDraft({
      roleCode: role.roleCode,
      description: role.description,
      permissions: [...role.permissions],
      isActive: role.isActive,
    });
    setError("");
    setNotice("");
  }

  function cancelRoleForm() {
    setRoleDraft(null);
    setEditingRoleCode(null);
  }

  function togglePermission(permissionCode) {
    setRoleDraft((current) => {
      if (!current) return current;
      const exists = current.permissions.includes(permissionCode);
      return {
        ...current,
        permissions: exists
          ? current.permissions.filter((permission) => permission !== permissionCode)
          : [...current.permissions, permissionCode],
      };
    });
  }

  async function submitRole(event) {
    event.preventDefault();
    if (!roleDraft) return;

    setSaving(true);
    setError("");
    setNotice("");
    try {
      await updateAdminRole(editingRoleCode, roleDraft);
      setNotice("Los permisos del rol se actualizaron correctamente.");
      cancelRoleForm();
      setLoading(true);
      await loadData();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  const normalizedUserSearch = normalizeSearchValue(userSearch.trim());
  const filteredUsers = normalizedUserSearch
    ? users.filter((account) =>
        normalizeSearchValue(`${account.firstName} ${account.lastName}`).includes(
          normalizedUserSearch,
        ),
      )
    : users;

  return (
    <main className="w-full flex-1 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-[1600px]">
        <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-violet-300">
              Devices Store
            </p>
            <h1 className="mt-2 text-3xl font-black tracking-tight text-white sm:text-4xl">
              Administración
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-zinc-400">
              Gestiona usuarios, productos, roles y permisos.
            </p>
            {displayName && (
              <p className="mt-3 text-sm font-semibold text-violet-200">
                Sesión iniciada como {displayName}
              </p>
            )}
          </div>
          <button
            className={secondaryButtonClass}
            disabled={loading}
            onClick={() => {
              setLoading(true);
              setOverviewRefreshKey((key) => key + 1);
              void loadData();
            }}
            type="button"
          >
            Actualizar datos
          </button>
        </header>

        <div
          aria-labelledby={`admin-tab-${tab}`}
          className="min-w-0"
          id="admin-panel"
          role="tabpanel"
          tabIndex={0}
        >
          {error && (
            <div
              className="mb-5 rounded-xl border border-rose-300/20 bg-rose-400/10 px-4 py-3 text-sm text-rose-200"
              role="alert"
            >
              {error}
            </div>
          )}
          {notice && (
            <div
              className="mb-5 rounded-xl border border-emerald-300/20 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-200"
              role="status"
            >
              {notice}
            </div>
          )}

          {loading ? (
            <p aria-live="polite" className="py-12 text-center text-sm text-zinc-400">
              Cargando datos administrativos...
            </p>
          ) : tab === "overview" && user?.role === "admin" ? (
            <AdminOverview
              refreshKey={overviewRefreshKey}
              roles={roles}
              users={users}
            />
          ) : tab === "users" ? (
        <section aria-label="Administración de usuarios">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-white">Usuarios</h2>
              <p className="mt-1 text-sm text-zinc-400">
                {normalizedUserSearch
                  ? `${filteredUsers.length} de ${users.length} cuenta(s) encontrada(s).`
                  : `${users.length} cuentas en el sistema.`}
              </p>
            </div>
            {canManageUsers && (
              <button className={primaryButtonClass} onClick={startCreateUser} type="button">
                Crear usuario
              </button>
            )}
          </div>

          <div className="mb-5 max-w-lg">
            <label
              className="mb-2 block text-sm font-medium text-zinc-300"
              htmlFor="admin-user-search"
            >
              Buscar usuario por nombre
            </label>
            <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.035] px-4 transition focus-within:border-violet-300/40 focus-within:ring-2 focus-within:ring-violet-400/15">
              <svg
                aria-hidden="true"
                className="size-5 shrink-0 text-violet-300"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.8"
                viewBox="0 0 24 24"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-4-4" />
              </svg>
              <input
                autoComplete="off"
                className="min-w-0 flex-1 bg-transparent py-3 text-sm text-white outline-none placeholder:text-zinc-500"
                id="admin-user-search"
                onChange={(event) => setUserSearch(event.target.value)}
                placeholder="Escribe el nombre o apellido"
                type="search"
                value={userSearch}
              />
              {userSearch && (
                <button
                  aria-label="Limpiar búsqueda de usuarios"
                  className="grid size-8 shrink-0 place-items-center rounded-lg text-zinc-400 transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300"
                  onClick={() => setUserSearch("")}
                  type="button"
                >
                  <span aria-hidden="true">×</span>
                </button>
              )}
            </div>
          </div>

          {userDraft && canManageUsers && (
            <form
              className="mb-6 rounded-2xl border border-violet-300/20 bg-white/[0.035] p-5 sm:p-6"
              onSubmit={(event) => void submitUser(event)}
            >
              <h3 className="mb-5 text-lg font-bold text-white">
                {editingUserId ? "Editar usuario" : "Crear usuario"}
              </h3>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <FormField
                  autoComplete="given-name"
                  label="Nombre"
                  maxLength={20}
                  name="firstName"
                  onChange={(event) =>
                    setUserDraft({ ...userDraft, firstName: event.target.value })
                  }
                  required
                  value={userDraft.firstName}
                />
                <FormField
                  autoComplete="family-name"
                  label="Apellido"
                  maxLength={20}
                  name="lastName"
                  onChange={(event) =>
                    setUserDraft({ ...userDraft, lastName: event.target.value })
                  }
                  required
                  value={userDraft.lastName}
                />
                <label className={labelClass} htmlFor="documentType">
                  Tipo de documento
                  <select
                    className={fieldClass}
                    id="documentType"
                    onChange={(event) =>
                      setUserDraft({ ...userDraft, documentType: event.target.value })
                    }
                    value={userDraft.documentType}
                  >
                    <option value="CC">Cédula de ciudadanía</option>
                    <option value="CE">Cédula de extranjería</option>
                    <option value="TI">Tarjeta de identidad</option>
                    <option value="PP">Pasaporte</option>
                  </select>
                </label>
                <FormField
                  label="Número de documento"
                  maxLength={20}
                  minLength={5}
                  name="documentNumber"
                  onChange={(event) =>
                    setUserDraft({ ...userDraft, documentNumber: event.target.value })
                  }
                  required
                  value={userDraft.documentNumber}
                />
                <FormField
                  autoComplete="street-address"
                  label="Dirección"
                  maxLength={60}
                  minLength={4}
                  name="address"
                  onChange={(event) =>
                    setUserDraft({ ...userDraft, address: event.target.value })
                  }
                  required
                  value={userDraft.address}
                />
                <FormField
                  autoComplete="tel"
                  label="Teléfono"
                  maxLength={20}
                  minLength={7}
                  name="phone"
                  onChange={(event) =>
                    setUserDraft({ ...userDraft, phone: event.target.value })
                  }
                  required
                  value={userDraft.phone}
                />
                <FormField
                  autoComplete="email"
                  label="Correo electrónico"
                  maxLength={40}
                  name="email"
                  onChange={(event) =>
                    setUserDraft({ ...userDraft, email: event.target.value })
                  }
                  required
                  type="email"
                  value={userDraft.email}
                />
                {!editingUserId && (
                  <FormField
                    autoComplete="new-password"
                    label="Contraseña temporal"
                    minLength={8}
                    maxLength={15}
                    name="password"
                    onChange={(event) =>
                      setUserDraft({ ...userDraft, password: event.target.value })
                    }
                    required
                    type="password"
                    value={userDraft.password}
                  />
                )}
                {canReadRoles && (
                  <label className={labelClass} htmlFor="userRole">
                    Rol
                    <select
                      className={fieldClass}
                      disabled={editingUserId === user.id}
                      id="userRole"
                      onChange={(event) =>
                        setUserDraft({ ...userDraft, role: event.target.value })
                      }
                      value={userDraft.role}
                    >
                      {roles
                        .filter((role) => role.isActive)
                        .map((role) => (
                          <option key={role.roleCode} value={role.roleCode}>
                            {role.description}
                          </option>
                        ))}
                    </select>
                  </label>
                )}
                <label className="flex items-center gap-3 self-end rounded-xl border border-white/10 px-3 py-3 text-sm text-zinc-300">
                  <input
                    checked={userDraft.isActive}
                    className="size-4 accent-violet-400"
                    disabled={editingUserId === user.id}
                    onChange={(event) =>
                      setUserDraft({ ...userDraft, isActive: event.target.checked })
                    }
                    type="checkbox"
                  />
                  Cuenta activa
                </label>
                {!editingUserId && (
                  <label className="flex items-start gap-3 self-end rounded-xl border border-white/10 px-3 py-3 text-sm text-zinc-300 sm:col-span-2 lg:col-span-3">
                    <input
                      checked={userDraft.dataTreatmentAccepted}
                      className="mt-0.5 size-4 accent-violet-400"
                      onChange={(event) =>
                        setUserDraft({
                          ...userDraft,
                          dataTreatmentAccepted: event.target.checked,
                        })
                      }
                      required
                      type="checkbox"
                    />
                    Confirmo que el usuario aceptó el tratamiento de datos.
                  </label>
                )}
              </div>
              <div className="mt-5 flex flex-wrap gap-3">
                <button className={primaryButtonClass} disabled={saving} type="submit">
                  {saving ? "Guardando..." : "Guardar usuario"}
                </button>
                <button
                  className={secondaryButtonClass}
                  disabled={saving}
                  onClick={cancelUserForm}
                  type="button"
                >
                  Cancelar
                </button>
              </div>
            </form>
          )}

          <div className="overflow-x-auto rounded-2xl border border-white/10 bg-white/[0.025]">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="border-b border-white/10 bg-white/[0.035] text-xs uppercase tracking-wide text-zinc-400">
                <tr>
                  <th className="px-4 py-3 font-semibold">Usuario</th>
                  <th className="px-4 py-3 font-semibold">Documento</th>
                  <th className="px-4 py-3 font-semibold">Rol</th>
                  <th className="px-4 py-3 font-semibold">Estado</th>
                  {canManageUsers && <th className="px-4 py-3 font-semibold">Acciones</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-zinc-300">
                {filteredUsers.map((account) => (
                  <tr key={account.id}>
                    <td className="px-4 py-4">
                      <p className="font-semibold text-white">
                        {account.firstName} {account.lastName}
                      </p>
                      <p className="mt-1 text-xs text-zinc-500">{account.email}</p>
                    </td>
                    <td className="px-4 py-4">
                      {account.documentType} {account.documentNumber}
                    </td>
                    <td className="px-4 py-4">{getRoleLabel(account.role)}</td>
                    <td className="px-4 py-4">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                          account.isActive
                            ? "bg-emerald-400/10 text-emerald-300"
                            : "bg-zinc-500/15 text-zinc-400"
                        }`}
                      >
                        {account.isActive ? "Activo" : "Inactivo"}
                      </span>
                    </td>
                    {canManageUsers && (
                      <td className="px-4 py-4">
                        <div className="flex gap-2">
                          <button
                            className="rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-white/5"
                            onClick={() => startEditUser(account)}
                            type="button"
                          >
                            Editar
                          </button>
                          <button
                            className="rounded-lg border border-rose-300/20 px-3 py-1.5 text-xs font-medium text-rose-200 hover:bg-rose-400/10 disabled:cursor-not-allowed disabled:opacity-40"
                            disabled={account.id === user.id}
                            onClick={() => void removeUser(account)}
                            title={
                              account.id === user.id
                                ? "No puedes eliminar tu propia cuenta."
                                : undefined
                            }
                            type="button"
                          >
                            Eliminar
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
                {filteredUsers.length === 0 && (
                  <tr>
                    <td
                      className="px-4 py-10 text-center text-zinc-500"
                      colSpan={canManageUsers ? 5 : 4}
                    >
                      {users.length === 0
                        ? "No hay usuarios para mostrar."
                        : "No se encontraron usuarios con ese nombre."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
          ) : tab === "roles" ? (
        <section aria-label="Administración de roles">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-white">Roles y permisos</h2>
              <p className="mt-1 text-sm text-zinc-400">
                Define qué puede consultar o administrar cada rol.
              </p>
            </div>
          </div>

          {roleDraft && canManageRoles && (
            <form
              className="mb-6 rounded-2xl border border-violet-300/20 bg-white/[0.035] p-5 sm:p-6"
              onSubmit={(event) => void submitRole(event)}
            >
              <h3 className="mb-5 text-lg font-bold text-white">
                Editar permisos del rol
              </h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  disabled={Boolean(editingRoleCode)}
                  label="Código del rol"
                  maxLength={40}
                  name="roleCode"
                  onChange={(event) =>
                    setRoleDraft({ ...roleDraft, roleCode: event.target.value })
                  }
                  pattern="[a-z][a-z0-9_-]{1,39}"
                  placeholder="ej. supervisor"
                  required
                  value={roleDraft.roleCode}
                />
                <FormField
                  label="Nombre o descripción"
                  maxLength={100}
                  name="roleDescription"
                  onChange={(event) =>
                    setRoleDraft({ ...roleDraft, description: event.target.value })
                  }
                  required
                  value={roleDraft.description}
                />
                <label className="flex items-center gap-3 rounded-xl border border-white/10 px-3 py-3 text-sm text-zinc-300">
                  <input
                    checked={roleDraft.isActive}
                    className="size-4 accent-violet-400"
                    disabled={roleDraft.isActive}
                    onChange={() => setRoleDraft({ ...roleDraft, isActive: true })}
                    type="checkbox"
                  />
                  Rol activo
                </label>
              </div>
              <fieldset className="mt-6">
                <legend className="text-sm font-semibold text-white">Permisos</legend>
                <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {availablePermissions.map((permission) => (
                    <label
                      className="flex items-start gap-3 rounded-xl border border-white/10 px-3 py-3 text-sm text-zinc-300"
                      key={permission.code}
                    >
                      <input
                        checked={roleDraft.permissions.includes(permission.code)}
                        className="mt-0.5 size-4 accent-violet-400"
                        onChange={() => togglePermission(permission.code)}
                        type="checkbox"
                      />
                      <span>
                        <span className="block font-medium text-white">{permission.code}</span>
                        <span className="mt-1 block text-xs text-zinc-500">
                          {permission.description}
                        </span>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="mt-5 flex flex-wrap gap-3">
                <button className={primaryButtonClass} disabled={saving} type="submit">
                  {saving ? "Guardando..." : "Guardar permisos"}
                </button>
                <button
                  className={secondaryButtonClass}
                  disabled={saving}
                  onClick={cancelRoleForm}
                  type="button"
                >
                  Cancelar
                </button>
              </div>
            </form>
          )}

          <div className="grid gap-4 lg:grid-cols-2">
            {roles.map((role) => (
              <article
                className="rounded-2xl border border-white/10 bg-white/[0.025] p-5"
                key={role.roleCode}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-white">{role.description}</h3>
                    <p className="mt-1 font-mono text-xs text-zinc-500">{role.roleCode}</p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                      role.isActive
                        ? "bg-emerald-400/10 text-emerald-300"
                        : "bg-zinc-500/15 text-zinc-400"
                    }`}
                  >
                    {role.isActive ? "Activo" : "Inactivo"}
                  </span>
                </div>
                <p className="mt-3 text-xs text-zinc-500">
                  {role.assignedUsers} usuario(s) asignado(s)
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {role.permissions.map((permission) => (
                    <span
                      className="rounded-full border border-violet-300/15 bg-violet-400/10 px-2.5 py-1 text-xs text-violet-200"
                      key={permission}
                    >
                      {permission}
                    </span>
                  ))}
                  {role.permissions.length === 0 && (
                    <span className="text-xs text-zinc-500">Sin permisos asignados.</span>
                  )}
                </div>
                {canManageRoles && (
                  <div className="mt-5 flex flex-wrap gap-2 border-t border-white/10 pt-4">
                    <button
                      className={secondaryButtonClass}
                      onClick={() => startEditRole(role)}
                      type="button"
                    >
                      Editar permisos
                    </button>
                  </div>
                )}
              </article>
            ))}
            {roles.length === 0 && (
              <p className="rounded-2xl border border-white/10 p-8 text-center text-sm text-zinc-500 lg:col-span-2">
                No hay roles para mostrar.
              </p>
            )}
          </div>
        </section>
          ) : tab === "orders" ? (
            <AdminOrders />
          ) : (
            <AdminProducts canManage={canManageProducts} />
          )}
        </div>
      </div>
    </main>
  );
}
