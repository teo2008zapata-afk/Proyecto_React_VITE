import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthCard from "../components/auth/AuthCard.jsx";
import FormField from "../components/auth/FormField.jsx";
import FormNotice from "../components/auth/FormNotice.jsx";
import SubmitButton from "../components/auth/SubmitButton.jsx";
import { isValidEmail, getPasswordCriteria } from "../utils/authValidation.js";
import { registerRequest } from "../services/authApi.js";

const documentTypes = [
  { value: "CC", label: "Cédula de ciudadanía" },
  { value: "CE", label: "Cédula de extranjería" },
  { value: "TI", label: "Tarjeta de identidad" },
  { value: "PP", label: "Pasaporte" },
];

const initialValues = {
  firstName: "",
  lastName: "",
  documentType: "",
  documentNumber: "",
  address: "",
  phone: "",
  email: "",
  password: "",
  confirmPassword: "",
  dataTreatmentAccepted: false,
};

function validate(values) {
  const errors = {};

  if (!values.firstName.trim()) {
    errors.firstName = "Ingresa tu nombre.";
  }
  if (!values.lastName.trim()) {
    errors.lastName = "Ingresa tu apellido.";
  }
  if (!documentTypes.some(({ value }) => value === values.documentType)) {
    errors.documentType = "Selecciona un tipo de documento.";
  }
  if (!/^[\p{L}0-9.-]{5,20}$/u.test(values.documentNumber.trim())) {
    errors.documentNumber = "Ingresa un número de documento válido.";
  }
  if (!values.address.trim()) {
    errors.address = "Ingresa tu dirección.";
  }
  if (!/^[+0-9\s()-]{7,20}$/.test(values.phone.trim())) {
    errors.phone = "Ingresa un teléfono válido.";
  }
  if (!values.email.trim()) {
    errors.email = "Ingresa tu correo electrónico.";
  } else if (!isValidEmail(values.email)) {
    errors.email = "Escribe un correo electrónico válido.";
  }
  if (!getPasswordCriteria(values.password).every(({ valid }) => valid)) {
    errors.password = "La contraseña debe cumplir todos los criterios.";
  }
  if (!values.confirmPassword) {
    errors.confirmPassword = "Confirma tu contraseña.";
  } else if (values.confirmPassword !== values.password) {
    errors.confirmPassword = "Las contraseñas no coinciden.";
  }
  if (!values.dataTreatmentAccepted) {
    errors.dataTreatmentAccepted = "Debes aceptar el tratamiento de datos para continuar.";
  }

  return errors;
}

export default function Registro() {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const passwordCriteria = getPasswordCriteria(values.password);

  function updateField(event) {
    const { checked, name, type, value } = event.target;
    setValues((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value,
    }));
    setErrors((current) => ({
      ...current,
      [name]: "",
      ...(name === "password" || name === "confirmPassword"
        ? { password: "", confirmPassword: "" }
        : {}),
    }));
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
      await registerRequest({
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        documentType: values.documentType,
        documentNumber: values.documentNumber.trim(),
        address: values.address.trim(),
        phone: values.phone.trim(),
        email: values.email.trim(),
        password: values.password,
        dataTreatmentAccepted: values.dataTreatmentAccepted,
      });
      navigate("/login", {
        replace: true,
        state: { notice: "Cuenta creada. Ya puedes iniciar sesión." },
      });
    } catch (error) {
      setFormError(error.message);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <AuthCard
      description="Completa tus datos para crear tu cuenta."
      eyebrow="Únete a Devices Store"
      size="wide"
      footer={
        <>
          ¿Ya tienes cuenta?{" "}
          <Link className="font-semibold text-violet-300 hover:text-violet-200" to="/login">
            Iniciar sesión
          </Link>
        </>
      }
      title="Crear una cuenta"
    >
      <form className="grid gap-5" noValidate onSubmit={handleSubmit}>
        {formError && <FormNotice>{formError}</FormNotice>}
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField
            autoComplete="given-name"
            error={errors.firstName}
            id="firstName"
            label="Nombre"
            maxLength={20}
            onChange={updateField}
            placeholder="Tu nombre"
            value={values.firstName}
          />
          <FormField
            autoComplete="family-name"
            error={errors.lastName}
            id="lastName"
            label="Apellido"
            maxLength={20}
            onChange={updateField}
            placeholder="Tu apellido"
            value={values.lastName}
          />
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-medium text-zinc-200" htmlFor="documentType">
              Tipo de documento
            </label>
            <select
              aria-describedby={errors.documentType ? "documentType-error" : undefined}
              aria-invalid={Boolean(errors.documentType)}
              className={`w-full rounded-xl border bg-[#111118] px-4 py-3 text-sm text-white outline-none transition focus:ring-2 ${
                errors.documentType
                  ? "border-rose-400/70 focus:border-rose-300 focus:ring-rose-400/20"
                  : "border-white/10 focus:border-violet-300/70 focus:ring-violet-400/20"
              }`}
              id="documentType"
              name="documentType"
              onChange={updateField}
              required
              value={values.documentType}
            >
              <option value="">Selecciona una opción</option>
              {documentTypes.map(({ label, value }) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
            {errors.documentType && (
              <p className="mt-2 text-xs text-rose-300" id="documentType-error">
                {errors.documentType}
              </p>
            )}
          </div>
          <FormField
            autoComplete="off"
            error={errors.documentNumber}
            id="documentNumber"
            label="Número de documento"
            maxLength={20}
            minLength={5}
            onChange={updateField}
            placeholder="Número de documento"
            value={values.documentNumber}
          />
        </div>
        <FormField
          autoComplete="street-address"
          error={errors.address}
          id="address"
          label="Dirección"
          maxLength={60}
          minLength={4}
          onChange={updateField}
          placeholder="Tu dirección"
          value={values.address}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField
            autoComplete="tel"
            error={errors.phone}
            id="phone"
            label="Teléfono"
            maxLength={20}
            minLength={7}
            onChange={updateField}
            placeholder="+57 300 000 0000"
            type="tel"
            value={values.phone}
          />
          <FormField
            autoComplete="email"
            error={errors.email}
            id="email"
            label="Correo electrónico"
            maxLength={40}
            onChange={updateField}
            placeholder="tu@correo.com"
            type="email"
            value={values.email}
          />
        </div>
        <FormField
          autoComplete="new-password"
          error={errors.password}
          id="password"
          label="Contraseña"
          maxLength={15}
          minLength={8}
          onChange={updateField}
          placeholder="Crea una contraseña"
          type="password"
          value={values.password}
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
          onChange={updateField}
          placeholder="Repite tu contraseña"
          type="password"
          value={values.confirmPassword}
        />
        <div>
          <label className="flex cursor-pointer items-start gap-3 text-sm leading-6 text-zinc-300">
            <input
              checked={values.dataTreatmentAccepted}
              className="mt-1 h-4 w-4 shrink-0 accent-violet-400"
              aria-describedby={
                errors.dataTreatmentAccepted ? "dataTreatmentAccepted-error" : undefined
              }
              aria-invalid={Boolean(errors.dataTreatmentAccepted)}
              name="dataTreatmentAccepted"
              onChange={updateField}
              required
              type="checkbox"
            />
            <span>
              Acepto el tratamiento de mis datos personales para la gestión de mi cuenta.
            </span>
          </label>
          {errors.dataTreatmentAccepted && (
            <p className="mt-2 text-xs text-rose-300" id="dataTreatmentAccepted-error">
              {errors.dataTreatmentAccepted}
            </p>
          )}
        </div>
        <SubmitButton isLoading={isLoading}>Crear cuenta</SubmitButton>
      </form>
    </AuthCard>
  );
}
