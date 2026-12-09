import { useState } from "react";
import {
  BrowserRouter,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import Contacto from "./pages/contacto.jsx";
import Index from "./pages/index.jsx";
import Nosotros from "./pages/nosotros.jsx";
import Login from "./pages/login.jsx";
import Registro from "./pages/registro.jsx";
import RecuperarContrasena from "./pages/recuperar-contrasena.jsx";
import RestablecerContrasena from "./pages/restablecer-contrasena.jsx";
import Cuenta from "./pages/cuenta.jsx";
import Admin from "./pages/admin.jsx";
import Productos from "./pages/productos.jsx";
import ProductoDetalle from "./pages/producto-detalle.jsx";
import { AuthProvider } from "./contexts/AuthContext.jsx";
import { useAuth } from "./contexts/useAuth.js";
import ProtectedRoute from "./components/auth/ProtectedRoute.jsx";
import AdminSidebar from "./components/AdminSidebar.jsx";
import Footer from "./components/Footer.jsx";
import Header from "./components/Header.jsx";
import Carrito from "./pages/carrito.jsx";
import { CartProvider } from "./contexts/CartContext.jsx";
import PagoResultado from "./pages/pago-resultado.jsx";
import ChatBot from "./components/ChatBot.jsx";

function AppLayout() {
  const { user } = useAuth();
  const location = useLocation();
  const permissions = Array.isArray(user?.permissions) ? user.permissions : [];
  const canAccessAdmin = [
    "users:read",
    "roles:read",
    "products:read",
    "orders:read",
  ].some((permission) => permissions.includes(permission));
  const adminSections = [
    ["users", "users:read"],
    ["roles", "roles:read"],
    ["products", "products:read"],
    ["orders", "orders:read"],
  ].filter(([, permission]) => permissions.includes(permission));
  const defaultAdminTab =
    user?.role === "admin" ? "overview" : adminSections[0]?.[0] || "users";
  const [adminTabSelection, setAdminTabSelection] = useState({
    user: null,
    tab: null,
  });
  const selectedAdminTab =
    adminTabSelection.user === user ? adminTabSelection.tab : null;
  const [usingSiteNavigation, setUsingSiteNavigation] = useState(false);
  const hasSelectedAdminTab =
    (user?.role === "admin" && selectedAdminTab === "overview") ||
    adminSections.some(([section]) => section === selectedAdminTab);
  const activeAdminTab = hasSelectedAdminTab
    ? selectedAdminTab
    : defaultAdminTab;
  const showAdminSections = location.pathname === "/admin";
  const showAdminSidebar =
    canAccessAdmin &&
    (!usingSiteNavigation || location.pathname === "/admin");

  return (
    <>
      <div
        className={`flex flex-1 flex-col ${
          showAdminSidebar ? "lg:flex-row" : ""
        }`}
      >
        {showAdminSidebar ? (
          <AdminSidebar
            activeAdminTab={activeAdminTab}
            onAdminTabChange={(tab) => setAdminTabSelection({ user, tab })}
            onReturnToSite={() => setUsingSiteNavigation(true)}
            showAdminSections={showAdminSections}
            user={user}
          />
        ) : (
          <Header canAccessAdmin={canAccessAdmin} />
        )}
        <div className="flex min-w-0 flex-1 flex-col">
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/nosotros" element={<Nosotros />} />
            <Route path="/pages/nosotros" element={<Nosotros />} />
            <Route path="/contacto" element={<Contacto />} />
            <Route path="/productos" element={<Productos />} />
            <Route path="/productos/:productId" element={<ProductoDetalle />} />
            <Route path="/carrito" element={<Carrito />} />
            <Route
              path="/pago/resultado"
              element={
                <ProtectedRoute requiredPermission="account:read">
                  <PagoResultado />
                </ProtectedRoute>
              }
            />
            <Route path="/login" element={<Login />} />
            <Route path="/registro" element={<Registro />} />
            <Route path="/recuperar-contrasena" element={<RecuperarContrasena />} />
            <Route path="/restablecer-contrasena" element={<RestablecerContrasena />} />
            <Route
              path="/cuenta"
              element={
                <ProtectedRoute requiredPermission="account:read">
                  <Cuenta />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <ProtectedRoute
                  requiredPermissions={[
                    "users:read",
                    "roles:read",
                    "products:read",
                    "orders:read",
                  ]}
                >
                  <Admin tab={activeAdminTab} />
                </ProtectedRoute>
              }
            />
            <Route
              path="*"
              element={
                <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-24 text-center">
                  <h1 className="text-6xl font-black tracking-tight text-white">404</h1>
                  <p className="mt-3 text-zinc-400">La página que buscas no existe.</p>
                </main>
              }
            />
          </Routes>
          {location.pathname !== "/admin" && <Footer />}
        </div>
      </div>
      <ChatBot />
    </>
  );
}

const App = () => (
  <BrowserRouter>
    <AuthProvider>
      <CartProvider>
        <AppLayout />
      </CartProvider>
    </AuthProvider>
  </BrowserRouter>
);

export default App;
