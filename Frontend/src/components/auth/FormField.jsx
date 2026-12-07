import { useState } from "react";

export default function FormField({
  autoComplete,
  error,
  id,
  label,
  maxLength,
  minLength,
  onChange,
  placeholder,
  required = true,
  type = "text",
  value,
}) {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === "password";
  const inputType = isPassword && showPassword ? "text" : type;

  return (
    <div>
      <label className="mb-2 block text-sm font-medium text-zinc-200" htmlFor={id}>
        {label}
      </label>
      <div className="relative">
        <input
          aria-describedby={error ? `${id}-error` : undefined}
          aria-invalid={Boolean(error)}
          autoComplete={autoComplete}
          className={`w-full rounded-xl border bg-black/20 px-4 py-3 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:ring-2 ${
            isPassword ? "pr-20" : ""
          } ${
            error
              ? "border-rose-400/70 focus:border-rose-300 focus:ring-rose-400/20"
              : "border-white/10 focus:border-violet-300/70 focus:ring-violet-400/20"
          }`}
          id={id}
          maxLength={maxLength}
          minLength={minLength}
          name={id}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
          type={inputType}
          value={value}
        />
        {isPassword && (
          <button
            aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
            className="absolute inset-y-0 right-3 my-auto h-fit rounded px-1 text-xs font-medium text-violet-300 hover:text-violet-200 focus-visible:outline-2 focus-visible:outline-violet-300"
            onClick={() => setShowPassword((visible) => !visible)}
            type="button"
          >
            {showPassword ? "Ocultar" : "Ver"}
          </button>
        )}
      </div>
      {error && (
        <p className="mt-2 text-xs text-rose-300" id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  );
}
