const contactDetails = [
  {
    title: "Correo electrónico",
    detail: "contacto@miempresa.com",
    icon: "@",
  },
  {
    title: "Teléfono",
    detail: "+57 300 000 0000",
    icon: "T",
  },
  {
    title: "Dirección",
    detail: "Medellín, Colombia",
    icon: "D",
  },
  {
    title: "Horario de atención",
    detail: "Lunes a viernes, de 8:00 a. m. a 5:00 p. m.",
    icon: "H",
  },
];

const Contacto = () => (
  <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-16 sm:px-6 lg:px-8">
    <header className="mx-auto mb-12 max-w-3xl text-center">
      <span className="mb-4 inline-flex rounded-full border border-violet-300/20 bg-violet-400/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-violet-300">
        Estamos para ayudarte
      </span>
      <h1 className="text-4xl font-black tracking-tight text-white sm:text-5xl">Contáctanos</h1>
      <p className="mt-5 text-lg leading-8 text-zinc-400">
        Estamos disponibles para atender tus inquietudes.
      </p>
    </header>

    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {contactDetails.map(({ title, detail, icon }) => (
        <article
          className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 shadow-lg shadow-black/10 transition hover:-translate-y-1 hover:border-violet-300/30 hover:bg-white/[0.05]"
          key={title}
        >
          <div
            className="mb-5 grid h-11 w-11 place-items-center rounded-xl bg-violet-400/10 text-lg font-bold text-violet-300"
            aria-hidden="true"
          >
            {icon}
          </div>
          <h2 className="text-base font-semibold text-white">{title}</h2>
          <p className="mt-2 text-sm leading-6 text-zinc-400">{detail}</p>
        </article>
      ))}
    </div>
  </main>
);

export default Contacto;
