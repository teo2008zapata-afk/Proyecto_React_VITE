import { NavLink } from "react-router-dom";
import { useCart } from "../contexts/useCart.js";
import logo from "../assets/logo.png";

const Footer = () => {
  const { itemCount } = useCart();

  return (
    <>
    <footer className="mt-auto border-t border-white/10 bg-[#07070c] text-zinc-400">
      <div className="mx-auto max-w-7xl px-4 pb-8 pt-12 sm:px-6 sm:pt-16 lg:px-8">
        <div className="grid gap-10 border-b border-white/10 pb-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_0.8fr_1fr_1.2fr] lg:gap-8">
          <section aria-label="Acerca de Mi Tienda">
            <NavLink className="inline-flex rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-400" to="/">
              <img
                className="h-16 w-auto object-contain"
                src={logo}
                alt="Devices Store, tecnología para todos"
              />
            </NavLink>
            <p className="mt-3 max-w-xs text-sm leading-6">
              Innovación y tecnología para el futuro. Soluciones digitales para
              impulsar tus ideas.
            </p>
            <nav className="mt-5 flex flex-wrap gap-2" aria-label="Redes sociales">
              <a className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium transition hover:border-violet-300/30 hover:text-violet-300 focus-visible:outline-2 focus-visible:outline-violet-400" href="https://www.facebook.com/" target="_blank" rel="noreferrer">
                Facebook
              </a>
              <a className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium transition hover:border-violet-300/30 hover:text-violet-300 focus-visible:outline-2 focus-visible:outline-violet-400" href="https://www.instagram.com/" target="_blank" rel="noreferrer">
                Instagram
              </a>
              <a className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium transition hover:border-violet-300/30 hover:text-violet-300 focus-visible:outline-2 focus-visible:outline-violet-400" href="https://www.linkedin.com/" target="_blank" rel="noreferrer">
                LinkedIn
              </a>
            </nav>
          </section>

          <nav aria-label="Enlaces rápidos">
            <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-white">Explora</h2>
            <ul className="grid gap-3 text-sm">
              <li><NavLink className="transition hover:text-violet-300 focus-visible:outline-2 focus-visible:outline-violet-400" to="/">Inicio</NavLink></li>
              <li><NavLink className="transition hover:text-violet-300 focus-visible:outline-2 focus-visible:outline-violet-400" to="/nosotros">¿Quiénes somos?</NavLink></li>
              <li><NavLink className="transition hover:text-violet-300 focus-visible:outline-2 focus-visible:outline-violet-400" to="/contacto">Contacto</NavLink></li>
            </ul>
          </nav>

          <section>
            <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-white">Contacto</h2>
            <address className="grid gap-3 text-sm not-italic">
              <a className="transition hover:text-violet-300" href="mailto:contacto@miempresa.com">contacto@miempresa.com</a>
              <a className="transition hover:text-violet-300" href="tel:+573000000000">+57 300 000 0000</a>
              <span>Medellín, Colombia</span>
            </address>
          </section>

          <section>
            <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-white">Ubicación</h2>
            <iframe
              className="mb-3 block h-40 w-full rounded-xl border border-white/10 bg-zinc-900"
              title="Mapa de ubicación en Medellín, Colombia"
              src="https://www.google.com/maps?q=Medell%C3%ADn%2C%20Colombia&output=embed"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
            <a
              href="https://www.google.com/maps/search/?api=1&query=Medell%C3%ADn%2C%20Colombia"
              target="_blank"
              rel="noreferrer"
              className="text-sm font-medium text-violet-300 transition hover:text-violet-200"
            >
              Ver en Google Maps
            </a>
          </section>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 py-5">
          <div>
            <h2 className="text-sm font-semibold text-white">Pagos seguros</h2>
            <p className="mt-1 text-xs text-zinc-500">
              Los medios disponibles dependen de la configuración de Mercado Pago.
            </p>
          </div>
          <span className="rounded-full border border-violet-300/20 bg-violet-400/10 px-4 py-2 text-sm font-bold text-violet-200">
            Mercado Pago
          </span>
        </div>

        <div className="grid gap-3 pt-6 text-xs leading-5 sm:grid-cols-2">
          <p className="m-0">
            © {new Date().getFullYear()} Mi Tienda. Todos los derechos reservados.
          </p>
          <p className="m-0 sm:text-right">
            El contenido, diseño y logotipo de este sitio son propiedad de Mi
            Tienda y están protegidos por las leyes de propiedad intelectual.
          </p>
        </div>
      </div>
    </footer>
    <NavLink
      aria-label={`Abrir carrito, ${itemCount} ${
        itemCount === 1 ? "producto" : "productos"
      }`}
      className="fixed bottom-24 right-5 z-40 inline-flex min-h-14 items-center gap-2 rounded-full border border-violet-300/30 bg-violet-500 px-5 text-sm font-bold text-white shadow-xl shadow-violet-950/30 transition hover:-translate-y-0.5 hover:bg-violet-400 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white max-[420px]:h-14 max-[420px]:w-14 max-[420px]:justify-center max-[420px]:px-0"
      title="Ir al carrito"
      to="/carrito"
    >
      <svg
        aria-hidden="true"
        className="h-6 w-6 fill-none stroke-current stroke-[1.8]"
        strokeLinecap="round"
        strokeLinejoin="round"
        viewBox="0 0 24 24"
      >
        <path d="M3 3h2l2.4 12.2a2 2 0 0 0 2 1.6h8.8a2 2 0 0 0 2-1.6L22 8H6" />
        <circle cx="10" cy="21" r="1" />
        <circle cx="19" cy="21" r="1" />
      </svg>
      <span className="max-[420px]:sr-only">Carrito</span>
      <span className="grid min-w-6 place-items-center rounded-full bg-white px-1.5 py-1 text-xs font-extrabold leading-none text-violet-700 max-[420px]:absolute max-[420px]:-right-1 max-[420px]:-top-1 max-[420px]:min-w-5 max-[420px]:border-2 max-[420px]:border-[#09090f]">
        {itemCount}
      </span>
    </NavLink>

    <a
      className="fixed bottom-5 right-5 z-40 inline-flex min-h-14 items-center gap-2 rounded-full border border-white/20 bg-emerald-500 px-5 text-sm font-bold text-white shadow-xl shadow-black/30 transition hover:-translate-y-0.5 hover:bg-emerald-400 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white max-[420px]:h-14 max-[420px]:w-14 max-[420px]:justify-center max-[420px]:px-0"
      href="https://wa.me/573000000000?text=Hola%2C%20quiero%20comunicarme%20con%20Mi%20Tienda."
      target="_blank"
      rel="noreferrer"
      aria-label="Contactar a Mi Tienda por WhatsApp"
    >
      <svg className="h-6 w-6 fill-none stroke-current stroke-[1.7]" aria-hidden="true" viewBox="0 0 24 24">
        <path d="M20.5 11.8a8.6 8.6 0 0 1-12.7 7.5L4 20l.8-3.7a8.6 8.6 0 1 1 15.7-4.5Z" />
        <path d="M9.3 8.8c.2-.5.4-.5.7-.5h.5c.2 0 .4.1.5.4l.7 1.7c.1.2.1.4-.1.6l-.5.6c-.2.2-.2.4 0 .6.5.9 1.2 1.5 2.1 1.9.2.1.4.1.6-.1l.7-.8c.2-.2.4-.2.6-.1l1.6.8c.2.1.4.2.4.4 0 .3-.2 1.1-.7 1.5-.5.5-1.2.7-1.9.6-.6-.1-1.4-.3-2.4-.8-1.5-.7-2.7-2-3.3-2.9-.5-.8-.8-1.7-.9-2.3-.1-.6.1-1.2.5-1.6Z" />
      </svg>
      <span className="max-[420px]:sr-only">WhatsApp</span>
    </a>
    </>
  );
};

export default Footer;
