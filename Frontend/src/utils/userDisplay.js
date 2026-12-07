export function getUserDisplayName(user) {
  if (!user) return "";

  if (typeof user.name === "string" && user.name.trim()) {
    return user.name.trim();
  }

  const fullName = [user.firstName, user.lastName]
    .filter((value) => typeof value === "string" && value.trim())
    .join(" ");

  return fullName || user.email || "";
}
