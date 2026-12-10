"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/require-session";
import type { ActionState } from "@/app/actions/exam";

function parseQuestionFields(formData: FormData) {
  const prompt = String(formData.get("prompt") ?? "").trim();
  const answerKey = String(formData.get("answerKey") ?? "").trim();
  const maxScoreRaw = String(formData.get("maxScore") ?? "10").trim();

  if (!prompt) {
    return { error: "Pertanyaan esai wajib diisi." as const };
  }
  if (!answerKey) {
    return { error: "Kunci jawaban wajib diisi untuk penilaian otomatis." as const };
  }

  const maxScore = Number.parseInt(maxScoreRaw, 10);
  if (!Number.isFinite(maxScore) || maxScore <= 0) {
    return { error: "Bobot nilai maksimal harus berupa angka positif." as const };
  }

  return {
    data: {
      prompt,
      answerKey,
      maxScore,
    },
  };
}

export async function createQuestion(
  examId: string,
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  await requireSession();

  const parsed = parseQuestionFields(formData);
  if ("error" in parsed) {
    return { error: parsed.error };
  }

  const lastQuestion = await prisma.question.findFirst({
    where: { examId },
    orderBy: { order: "desc" },
    select: { order: true },
  });

  await prisma.question.create({
    data: {
      examId,
      order: (lastQuestion?.order ?? 0) + 1,
      ...parsed.data,
    },
  });

  revalidatePath(`/exams/${examId}`);
  revalidatePath("/dashboard");
  return { success: "Soal berhasil ditambahkan." };
}

export async function updateQuestion(
  questionId: string,
  examId: string,
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  await requireSession();

  const parsed = parseQuestionFields(formData);
  if ("error" in parsed) {
    return { error: parsed.error };
  }

  await prisma.question.update({
    where: { id: questionId },
    data: parsed.data,
  });

  revalidatePath(`/exams/${examId}`);
  return { success: "Soal berhasil diperbarui." };
}

export async function deleteQuestion(
  questionId: string,
  examId: string
): Promise<void> {
  await requireSession();

  await prisma.$transaction(async (tx) => {
    await tx.question.delete({
      where: { id: questionId },
    });

    const remaining = await tx.question.findMany({
      where: { examId },
      orderBy: { order: "asc" },
      select: { id: true },
    });

    for (let i = 0; i < remaining.length; i++) {
      await tx.question.update({
        where: { id: remaining[i].id },
        data: { order: i + 1 },
      });
    }
  });

  revalidatePath(`/exams/${examId}`);
  revalidatePath("/dashboard");
}

export async function moveQuestion(
  questionId: string,
  examId: string,
  direction: "up" | "down"
): Promise<void> {
  await requireSession();

  const questions = await prisma.question.findMany({
    where: { examId },
    orderBy: { order: "asc" },
    select: { id: true, order: true },
  });

  const idx = questions.findIndex((q) => q.id === questionId);
  if (idx === -1) return;

  const targetIdx = direction === "up" ? idx - 1 : idx + 1;
  if (targetIdx < 0 || targetIdx >= questions.length) return;

  const current = questions[idx];
  const target = questions[targetIdx];

  await prisma.$transaction([
    prisma.question.update({
      where: { id: current.id },
      data: { order: target.order },
    }),
    prisma.question.update({
      where: { id: target.id },
      data: { order: current.order },
    }),
  ]);

  revalidatePath(`/exams/${examId}`);
}
