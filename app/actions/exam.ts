"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/require-session";

export type ActionState = {
  error?: string;
  success?: string;
};

function parseExamFields(formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const durationRaw = String(formData.get("durationMinutes") ?? "").trim();
  const isPublished = formData.get("isPublished") === "on" || formData.get("isPublished") === "true";

  if (!title) {
    return { error: "Judul ujian wajib diisi." as const };
  }

  let durationMinutes: number | null = null;
  if (durationRaw !== "") {
    const parsed = Number.parseInt(durationRaw, 10);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      return { error: "Durasi harus berupa angka positif (menit)." as const };
    }
    durationMinutes = parsed;
  }

  return {
    data: {
      title,
      description: description || null,
      durationMinutes,
      isPublished,
    },
  };
}

export async function createExam(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  await requireSession();

  const parsed = parseExamFields(formData);
  if ("error" in parsed) {
    return { error: parsed.error };
  }

  const exam = await prisma.exam.create({
    data: parsed.data,
  });

  revalidatePath("/dashboard");
  redirect(`/exams/${exam.id}`);
}

export async function updateExam(
  examId: string,
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  await requireSession();

  const parsed = parseExamFields(formData);
  if ("error" in parsed) {
    return { error: parsed.error };
  }

  await prisma.exam.update({
    where: { id: examId },
    data: parsed.data,
  });

  revalidatePath("/dashboard");
  revalidatePath(`/exams/${examId}`);
  return { success: "Pengaturan ujian berhasil disimpan." };
}

export async function toggleExamPublish(
  examId: string,
  isPublished: boolean
): Promise<void> {
  await requireSession();

  await prisma.exam.update({
    where: { id: examId },
    data: { isPublished },
  });

  revalidatePath("/dashboard");
  revalidatePath(`/exams/${examId}`);
}

export async function deleteExam(examId: string): Promise<void> {
  await requireSession();

  await prisma.exam.delete({
    where: { id: examId },
  });

  revalidatePath("/dashboard");
  redirect("/dashboard");
}
