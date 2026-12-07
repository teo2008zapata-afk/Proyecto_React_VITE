export default function QuantitySelector({
  id,
  productName,
  value,
  max,
  onChange,
  className = "mt-4",
  compact = false,
}) {
  const maxQuantity = Math.max(1, Math.floor(Number(max)));
  const selectedQuantity = Number(value);
  const hasValidQuantity =
    Number.isInteger(selectedQuantity) &&
    selectedQuantity >= 1 &&
    selectedQuantity <= maxQuantity;

  function normalizeValue() {
    const parsedQuantity = Math.floor(Number(value));
    const normalizedQuantity = Number.isFinite(parsedQuantity)
      ? Math.min(Math.max(parsedQuantity, 1), maxQuantity)
      : 1;
    onChange(String(normalizedQuantity));
  }

  return (
    <div className={className}>
      <label
        className={`block font-medium text-zinc-300 ${
          compact ? "mb-1 text-xs" : "mb-2 text-sm"
        }`}
        htmlFor={id}
      >
        Cantidad
        {compact && (
          <span className="ml-1 font-normal text-zinc-500">
            (máx. {maxQuantity})
          </span>
        )}
      </label>
      <div
        aria-label={`Cantidad de ${productName}`}
        className={`inline-flex items-center border border-white/10 bg-black/20 ${
          compact ? "rounded-lg" : "rounded-xl"
        }`}
        role="group"
      >
        <button
          aria-label={`Reducir cantidad de ${productName}`}
          className={`rounded-l-lg text-zinc-200 transition hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40 ${
            compact ? "px-2 py-1 text-base" : "px-4 py-2.5 text-lg"
          }`}
          disabled={!hasValidQuantity || selectedQuantity <= 1}
          onClick={() => onChange(String(selectedQuantity - 1))}
          type="button"
        >
          −
        </button>
        <input
          aria-label={`Cantidad deseada de ${productName}`}
          className={`border-x border-white/10 bg-transparent text-center text-sm font-semibold text-white outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-violet-300 ${
            compact ? "w-10 py-1" : "w-16 py-2.5"
          }`}
          id={id}
          inputMode="numeric"
          max={maxQuantity}
          min="1"
          onBlur={normalizeValue}
          onChange={(event) => onChange(event.target.value)}
          step="1"
          type="number"
          value={value}
        />
        <button
          aria-label={`Aumentar cantidad de ${productName}`}
          className={`rounded-r-lg text-zinc-200 transition hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40 ${
            compact ? "px-2 py-1 text-base" : "px-4 py-2.5 text-lg"
          }`}
          disabled={!hasValidQuantity || selectedQuantity >= maxQuantity}
          onClick={() => onChange(String(selectedQuantity + 1))}
          type="button"
        >
          +
        </button>
      </div>
      {!compact && (
        <p className="mt-1 text-xs text-zinc-500">
          Máximo disponible: {maxQuantity}
        </p>
      )}
    </div>
  );
}
