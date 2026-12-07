import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import AuthCard from "../components/auth/AuthCard.jsx";
import FormField from "../components/auth/FormField.jsx";
import FormNotice from "../components/auth/FormNotice.jsx";
import SubmitButton from "../components/auth/SubmitButton.jsx";
import { resetPasswordRequest } from "../services/authApi.js";
import { getPasswordCriteria } from "../utils/authValidation.js";

export default function RestablecerContrasena() {
  const [searchParams] = useSearchParams();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const token = searchParams.get("token") || "";
  const passwordCriteria = getPasswordCriteria(password);

  async function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = {};

    if (!token) {
      setFormError("El enlace de recuperación no es válido o está incompleto.");
      return;
    }
    if (!passwordCriteria.every(({ valid }) => valid)) {
      nextErrors.password = "La contraseña debe cumplir todos los criterios.";
    }
    if (!confirmPassword) {
      nextErrors.confirmPassword = "Confirma tu contraseña.";
    } else if (confirmPassword !== password) {
      nextErrors.confirmPassword = "Las contraseñas no coinciden.";
    }

    setErrors(nextErrors);
    setFormError("");
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setIsLoading(true);
    try {
      await resetPasswordRequest({ token, password });
      navigate("/login", {
        replace: true,
        state: { notice: "Contraseña actualizada. Ya puedes iniciar sesión." },
      });
    } catch (error) {
      setFormError(error.message);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <AuthCard
      description="Elige una contraseña nueva para tu cuenta."
      eyebrow="Seguridad de la cuenta"
      footer={
        <Link className="font-semibold text-violet-300 hover:text-violet-200" to="/login">
          Volver a iniciar sesión
        </Link>
      }
      title="Restablecer contraseña"
    >
      <form className="grid gap-5" noValidate onSubmit={handleSubmit}>
        {formError && <FormNotice>{formError}</FormNotice>}
        <FormField
          autoComplete="new-password"
          error={errors.password}
          id="password"
          label="Nueva contraseña"
          maxLength={15}
          minLength={8}
          onChange={(event) => {
            setPassword(event.target.value);
            setErrors((current) => ({ ...current, password: "", confirmPassword: "" }));
          }}
          placeholder="Crea una contraseña"
          type="password"
          value={password}
        />
        <ul aria-label="Criterios de contraseña" className="grid gap-1.5 text-xs">
          {passwordCriteria.map(({ label, valid }) => (
            <li className={valid ? "text-emerald-300" : "text-zinc-500"} key={label}>
              <span aria-hidden="true">{valid ? "Cumple" : "Pendiente"} · </span>
              {label}
            </li>
          ))}
        </ul>
        <FormField
          autoComplete="new-password"
          error={errors.confirmPassword}
          id="confirmPassword"
          label="Confirmar contraseña"
          maxLength={15}
          onChange={(event) => {
            setConfirmPassword(event.target.value);
            setErrors((current) => ({ ...current, confirmPassword: "" }));
          }}
          placeholder="Repite tu contraseña"
          type="password"
          value={confirmPassword}
        />
        <SubmitButton isLoading={isLoading}>Guardar contraseña nueva</SubmitButton>
      </form>
    </AuthCard>
  );
}
