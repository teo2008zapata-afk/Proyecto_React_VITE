import { useState } from "react";
import { Link } from "react-router-dom";
import AuthCard from "./AuthCard.jsx";
import FormField from "./FormField.jsx";
import FormNotice from "./FormNotice.jsx";
import SubmitButton from "./SubmitButton.jsx";
import { requestPasswordReset } from "../../services/authApi.js";
import { isValidEmail } from "../../utils/authValidation.js";

export default function RecoverPassword() {
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState("");
  const [formError, setFormError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSent, setIsSent] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setEmailError("");
    setFormError("");
    setIsSent(false);

    if (!email.trim()) {
      setEmailError("Ingresa tu correo electrónico.");
      return;
    }
    if (!isValidEmail(email)) {
      setEmailError("Escribe un correo electrónico válido.");
      return;
    }

    setIsLoading(true);
    try {
      await requestPasswordReset(email.trim());
      setIsSent(true);
    } catch (error) {
      setFormError(error.message);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <AuthCard
      description="Si existe una cuenta, recibirás instrucciones cuando el correo esté disponible."
      eyebrow="Recuperación de acceso"
      footer={
        <Link className="font-semibold text-violet-300 hover:text-violet-200" to="/login">
          Volver a iniciar sesión
        </Link>
      }
      title="Recuperar contraseña"
    >
      <form className="grid gap-5" noValidate onSubmit={handleSubmit}>
        {formError && <FormNotice>{formError}</FormNotice>}
        {isSent && (
          <FormNotice variant="success">
            Si existe una cuenta, recibirás instrucciones cuando el correo esté disponible.
          </FormNotice>
        )}
        <FormField
          autoComplete="email"
          error={emailError}
          id="email"
          label="Correo electrónico"
          onChange={(event) => {
            setEmail(event.target.value);
            setEmailError("");
            setIsSent(false);
          }}
          placeholder="tu@correo.com"
          type="email"
          value={email}
        />
        <SubmitButton isLoading={isLoading}>Recuperar contraseña</SubmitButton>
      </form>
    </AuthCard>
  );
}
