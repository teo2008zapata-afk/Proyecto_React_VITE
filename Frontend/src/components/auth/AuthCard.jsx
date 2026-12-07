export default function AuthCard({
  children,
  description,
  eyebrow,
  footer,
  size = "default",
  title,
}) {
  const width = size === "wide" ? "max-w-3xl" : "max-w-md";

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 items-center justify-center px-4 py-12 sm:px-6 sm:py-16">
      <section className={`w-full ${width} rounded-3xl border border-white/10 bg-white/[0.035] p-6 shadow-2xl shadow-violet-950/20 sm:p-9`}>
        <header className="mb-8">
          <span className="mb-4 inline-flex rounded-full border border-violet-300/20 bg-violet-400/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-violet-300">
            {eyebrow}
          </span>
          <h1 className="text-3xl font-black tracking-tight text-white">{title}</h1>
          <p className="mt-2 text-sm leading-6 text-zinc-400">{description}</p>
        </header>
        {children}
        {footer && (
          <div className="mt-6 border-t border-white/10 pt-5 text-center text-sm text-zinc-400">
            {footer}
          </div>
        )}
      </section>
    </main>
  );
}
