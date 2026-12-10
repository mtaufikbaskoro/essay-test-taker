"use server";

import { redirect } from "next/navigation";
import { verifyPassword } from "@/lib/auth";
import { createSession, deleteSession } from "@/lib/session";

export type LoginState = {
  error?: string;
};

export async function login(
  _prevState: LoginState,
  formData: FormData
): Promise<LoginState> {
  const password = formData.get("password");

  if (typeof password !== "string" || password.length === 0) {
    return { error: "Password wajib diisi." };
  }

  const storedHash = process.env.AUTH_PASSWORD_HASH;
  if (!storedHash) {
    return {
      error:
        "Password belum dikonfigurasi pada environment variable (AUTH_PASSWORD_HASH).",
    };
  }

  const isValid = verifyPassword(password, storedHash);
  if (!isValid) {
    return { error: "Password salah. Silakan coba lagi." };
  }

  await createSession();
  redirect("/dashboard");
}

export async function logout(): Promise<void> {
  await deleteSession();
  redirect("/");
}
