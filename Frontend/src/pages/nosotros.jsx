const Nosotros = () => (
  <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-16 sm:px-6 lg:px-8">
    <header className="mx-auto mb-12 max-w-3xl text-center">
      <span className="mb-4 inline-flex rounded-full border border-violet-300/20 bg-violet-400/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-violet-300">
        Conoce Devices Store
      </span>
      <h1 className="text-4xl font-black tracking-tight text-white sm:text-5xl">¿Quiénes somos?</h1>
      <p className="mt-5 text-lg leading-8 text-zinc-400">
        Somos una empresa comprometida con la innovación, el desarrollo
        tecnológico y la transformación digital.
      </p>
    </header>

    <div className="grid gap-5 md:grid-cols-2">
      <article className="rounded-2xl border border-white/10 bg-white/[0.03] p-7 shadow-lg shadow-black/10 transition hover:-translate-y-1 hover:border-violet-300/30 hover:bg-white/[0.05] sm:p-9 md:col-span-2">
        <div
          className="mb-5 grid h-12 w-12 place-items-center rounded-xl bg-violet-400/10 text-sm font-bold text-violet-300"
          aria-hidden="true"
        >
          01
        </div>
        <h2 className="text-2xl font-bold text-white">Nuestra historia</h2>
        <p className="mt-3 max-w-3xl leading-7 text-zinc-400">
          Nuestro propósito es ofrecer soluciones tecnológicas que permitan
          mejorar los procesos de las organizaciones, promoviendo el uso de
          herramientas digitales y nuevas tecnologías.
        </p>
      </article>

      <article className="rounded-2xl border border-white/10 bg-white/[0.03] p-7 shadow-lg shadow-black/10 transition hover:-translate-y-1 hover:border-violet-300/30 hover:bg-white/[0.05] sm:p-8">
        <div
          className="mb-5 grid h-12 w-12 place-items-center rounded-xl bg-violet-400/10 text-sm font-bold text-violet-300"
          aria-hidden="true"
        >
          M
        </div>
        <h2 className="text-xl font-bold text-white">Misión</h2>
        <p className="mt-3 leading-7 text-zinc-400">
          Ofrecer soluciones tecnológicas innovadoras que contribuyan al
          crecimiento y desarrollo de nuestros clientes.
        </p>
      </article>

      <article className="rounded-2xl border border-white/10 bg-white/[0.03] p-7 shadow-lg shadow-black/10 transition hover:-translate-y-1 hover:border-violet-300/30 hover:bg-white/[0.05] sm:p-8">
        <div
          className="mb-5 grid h-12 w-12 place-items-center rounded-xl bg-violet-400/10 text-sm font-bold text-violet-300"
          aria-hidden="true"
        >
          V
        </div>
        <h2 className="text-xl font-bold text-white">Visión</h2>
        <p className="mt-3 leading-7 text-zinc-400">
          Ser una empresa reconocida por su innovación, calidad y compromiso
          con la transformación digital.
        </p>
      </article>
    </div>
  </main>
);

export default Nosotros;
