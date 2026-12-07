import { useState } from "react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../contexts/useAuth.js";
import { useCart } from "../contexts/useCart.js";
import { getUserDisplayName } from "../utils/userDisplay.js";
import logo from "../assets/logo.png";

const Header = ({ canAccessAdmin }) => {
    const { user } = useAuth();
    const { itemCount } = useCart();
    const displayName = getUserDisplayName(user);
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const closeMenu = () => setIsMenuOpen(false);

    return (
        <nav aria-label="Navegación principal" className="sticky top-0 z-30 border-b border-white/10 bg-[#09090f]/85 shadow-lg shadow-black/10 backdrop-blur-xl">
            <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
                <NavLink className="flex shrink-0 items-center rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-400" onClick={closeMenu} to="/">
                    <img
                        className="h-12 w-auto object-contain sm:h-14"
                        src={logo}
                        alt="Devices Store, tecnología para todos"
                    />
                </NavLink>
                <button
                    aria-controls="primary-navigation"
                    aria-expanded={isMenuOpen}
                    aria-label={isMenuOpen ? "Cerrar menú" : "Abrir menú"}
                    className="inline-flex items-center justify-center rounded-lg border border-white/10 p-2 text-zinc-200 transition hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-400 lg:hidden"
                    onClick={() => setIsMenuOpen((isOpen) => !isOpen)}
                    type="button"
                >
                    <svg
                        aria-hidden="true"
                        className="size-6"
                        fill="none"
                        stroke="currentColor"
                        strokeLinecap="round"
                        strokeWidth="2"
                        viewBox="0 0 24 24"
                    >
                        {isMenuOpen ? (
                            <path d="m6 6 12 12M18 6 6 18" />
                        ) : (
                            <path d="M4 6h16M4 12h16M4 18h16" />
                        )}
                    </svg>
                </button>
                <ul
                    className={`${isMenuOpen ? "flex" : "hidden"} w-full flex-col items-stretch gap-1 lg:flex lg:w-auto lg:flex-row lg:items-center lg:justify-end lg:gap-2`}
                    id="primary-navigation"
                >
                    <li>
                        <NavLink
                            aria-label={`Carrito de compras, ${itemCount} productos`}
                            className={({ isActive }) =>
                                `inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-400 ${
                                    isActive
                                        ? "bg-violet-400/15 text-violet-300"
                                        : "text-zinc-300 hover:bg-white/5 hover:text-white"
                                }`
                            }
                            onClick={closeMenu}
                            to="/carrito"
                        >
                            <svg
                                aria-hidden="true"
                                className="size-5"
                                fill="none"
                                stroke="currentColor"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="1.8"
                                viewBox="0 0 24 24"
                            >
                                <path d="M3 3h2l2.4 12.2a2 2 0 0 0 2 1.6h8.8a2 2 0 0 0 2-1.6L22 8H6" />
                                <circle cx="10" cy="21" r="1" />
                                <circle cx="19" cy="21" r="1" />
                            </svg>
                            Carrito
                            <span className="rounded-full bg-violet-500 px-2 py-0.5 text-xs font-bold text-white">
                                {itemCount}
                            </span>
                        </NavLink>
                    </li>
                    <li>
                        <NavLink
                            className={({ isActive }) =>
                                `rounded-full px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-400 ${
                                    isActive
                                        ? "bg-violet-400/15 text-violet-300"
                                        : "text-zinc-300 hover:bg-white/5 hover:text-white"
                                }`
                            }
                            onClick={closeMenu}
                            to="/productos"
                        >
                            Productos
                        </NavLink>
                    </li>
                    {canAccessAdmin && (
                        <li>
                            <NavLink
                                className={({ isActive }) =>
                                    `rounded-full px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-400 ${
                                        isActive
                                            ? "bg-violet-400/15 text-violet-300"
                                            : "text-zinc-300 hover:bg-white/5 hover:text-white"
                                    }`
                                }
                                onClick={closeMenu}
                                to="/admin"
                            >
                                Administración
                            </NavLink>
                        </li>
                    )}
                    <li>
                        <NavLink
                            className={({ isActive }) =>
                                `rounded-full px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-400 ${
                                    isActive
                                        ? "bg-violet-400/15 text-violet-300"
                                        : "text-zinc-300 hover:bg-white/5 hover:text-white"
                                }`
                            }
                            onClick={closeMenu}
                            to="/"
                            end
                        >
                            Inicio
                        </NavLink>
                    </li>
                    <li>
                        <NavLink
                            className={({ isActive }) =>
                                `rounded-full px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-400 ${
                                    isActive
                                        ? "bg-violet-400/15 text-violet-300"
                                        : "text-zinc-300 hover:bg-white/5 hover:text-white"
                                }`
                            }
                            onClick={closeMenu}
                            to="/nosotros"
                        >
                            ¿Quiénes somos?
                        </NavLink>
                    </li>
                    <li>
                        <NavLink
                            className={({ isActive }) =>
                                `rounded-full px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-400 ${
                                    isActive
                                        ? "bg-violet-400/15 text-violet-300"
                                        : "text-zinc-300 hover:bg-white/5 hover:text-white"
                                }`
                            }
                            onClick={closeMenu}
                            to="/contacto"
                        >
                            Contacto
                        </NavLink>
                    </li>
                    <li>
                        <NavLink
                            className={({ isActive }) =>
                                `rounded-full px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300 ${
                                    isActive
                                        ? "bg-violet-400 text-zinc-950"
                                        : "bg-violet-500 text-white hover:bg-violet-400"
                                }`
                            }
                            onClick={closeMenu}
                            to={user ? "/cuenta" : "/login"}
                        >
                            {user ? displayName : "Iniciar sesión"}
                        </NavLink>
                    </li>
                </ul>
            </div>
        </nav>
    );
};
export default Header;