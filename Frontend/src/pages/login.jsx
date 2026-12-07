import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import AuthCard from "../components/auth/AuthCard.jsx";
import FormField from "../components/auth/FormField.jsx";
import FormNotice from "../components/auth/FormNotice.jsx";
import SubmitButton from "../components/auth/SubmitButton.jsx";
import { useAuth } from "../contexts/useAuth.js";
import { isValidEmail } from "../utils/authValidation.js";

const initialValues = { email: "", password: "", rememberMe: false };

function validate(values) {
  const errors = {};

  if (!values.email.trim()) {
    errors.email = "Ingresa tu correo electrónico.";
  } else if (!isValidEmail(values.email)) {
    errors.email = "Escribe un correo electrónico válido.";
  }

  if (!values.password) {
    errors.password = "Ingresa tu contraseña.";
  }

  return errors;
}

export default function Login() {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { signIn } = useAuth();
  const notice = location.state?.notice;

  function updateField(event) {
    const { checked, name, type, value } = event.target;
    setValues((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value,
    }));
    setErrors((current) => ({ ...current, [name]: "" }));
    setFormError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const validationErrors = validate(values);
    setErrors(validationErrors);
    setFormError("");

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setIsLoading(true);
    try {
      const authenticatedUser = await signIn({
        email: values.email.trim(),
        password: values.password,
        rememberMe: values.rememberMe,
      });
      const hasAdminAccess = ["users:read", "roles:read", "products:read"].some((permission) =>
        authenticatedUser.permissions?.includes(permission),
      );
      const destination = hasAdminAccess
        ? "/admin"
        : location.state?.from?.pathname || "/productos";
      navigate(destination, { replace: true });
    } catch (error) {
      setFormError(error.message);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <AuthCard
      description="Inicia sesión para continuar a tu cuenta."
      eyebrow="Acceso seguro"
      footer={
        <>
          ¿Aún no tienes cuenta?{" "}
          <Link className="font-semibold text-violet-300 hover:text-violet-200" to="/registro">
            Crear una cuenta
          </Link>
        </>
      }
      title="Bienvenido de nuevo"
    >
      <form className="grid gap-5" noValidate onSubmit={handleSubmit}>
        {notice && <FormNotice variant="success">{notice}</FormNotice>}
        {formError && <FormNotice>{formError}</FormNotice>}

        <FormField
          autoComplete="email"
          error={errors.email}
          id="email"
          label="Correo electrónico"
          onChange={updateField}
          placeholder="tu@correo.com"
          type="email"
          value={values.email}
        />
        <FormField
          autoComplete="current-password"
          error={errors.password}
          id="password"
          label="Contraseña"
          onChange={updateField}
          placeholder="Tu contraseña"
          type="password"
          value={values.password}
        />

        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <label className="inline-flex cursor-pointer items-center gap-2 text-zinc-300">
            <input
              checked={values.rememberMe}
              className="h-4 w-4 accent-violet-400"
              name="rememberMe"
              onChange={updateField}
              type="checkbox"
            />
            Recordarme
          </label>
          <Link
            className="font-medium text-violet-300 hover:text-violet-200"
            to="/recuperar-contrasena"
          >
            ¿Olvidaste tu contraseña?
          </Link>
        </div>

        <SubmitButton isLoading={isLoading}>Iniciar sesión</SubmitButton>
      </form>
    </AuthCard>
  );
}
