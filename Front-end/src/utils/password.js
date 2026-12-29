export const PASSWORD_HINT = "Minimal 8 karakter, berisi huruf dan angka.";

/** Aturan yang sama dengan backend (Password::defaults). Mengembalikan pesan error atau null. */
export function getPasswordError(password) {
  if (password.length < 8) return "Kata sandi minimal 8 karakter.";
  if (!/\p{L}/u.test(password)) return "Kata sandi harus berisi minimal satu huruf.";
  if (!/\p{N}/u.test(password)) return "Kata sandi harus berisi minimal satu angka.";
  return null;
}
