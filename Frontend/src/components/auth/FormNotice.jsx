export default function FormNotice({ children, variant = "error" }) {
  const isError = variant === "error";

  return (
    <div
      aria-live={isError ? "assertive" : "polite"}
      className={`rounded-xl border px-4 py-3 text-sm leading-6 ${
        isError
          ? "border-rose-400/25 bg-rose-400/10 text-rose-200"
          : "border-emerald-400/25 bg-emerald-400/10 text-emerald-200"
      }`}
      role={isError ? "alert" : "status"}
    >
      {children}
    </div>
  );
}
