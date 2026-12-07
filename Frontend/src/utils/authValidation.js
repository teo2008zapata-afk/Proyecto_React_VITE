const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(email) {
  return EMAIL_PATTERN.test(email.trim());
}

export function getPasswordCriteria(password) {
  return [
    { label: "Al menos 8 caracteres", valid: password.length >= 8 },
    {
      label: "Máximo 15 caracteres",
      valid: password.length <= 15,
    },
    { label: "Una letra mayúscula", valid: /[A-Z]/.test(password) },
    { label: "Una letra minúscula", valid: /[a-z]/.test(password) },
    { label: "Un número", valid: /\d/.test(password) },
  ];
}
