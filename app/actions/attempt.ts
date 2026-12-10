"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { evaluateEssayAnswer } from "@/lib/grading/evaluate";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/require-session";

export async function startAttempt(
  examId: string,
  formData: FormData
): Promise<void> {
  await requireSession();

  const takerNameRaw = String(formData.get("takerName") ?? "").trim();
  const exam = await prisma.exam.findUnique({
    where: { id: examId },
    include: { _count: { select: { questions: true } } },
  });

  if (!exam || exam._count.questions === 0) {
    redirect(`/exams/${examId}`);
  }

  const attempt = await prisma.attempt.create({
    data: {
      examId,
      takerName: takerNameRaw || null,
      status: "IN_PROGRESS",
    },
  });

  revalidatePath("/dashboard");
  revalidatePath("/attempts");
  redirect(`/attempts/${attempt.id}/take`);
}

export async function saveAnswer(
  attemptId: string,
  questionId: string,
  content: string
): Promise<{ savedAt?: string; error?: string }> {
  await requireSession();

  const attempt = await prisma.attempt.findUnique({
    where: { id: attemptId },
    select: { status: true },
  });

  if (!attempt) {
    return { error: "Sesi ujian tidak ditemukan." };
  }
  if (attempt.status !== "IN_PROGRESS") {
    return { error: "Ujian sudah dikumpulkan dan tidak dapat diubah." };
  }

  await prisma.answer.upsert({
    where: {
      attemptId_questionId: {
        attemptId,
        questionId,
      },
    },
    create: {
      attemptId,
      questionId,
      content,
    },
    update: {
      content,
    },
  });

  return { savedAt: new Date().toISOString() };
}

export async function submitAttempt(attemptId: string): Promise<void> {
  await requireSession();

  const attempt = await prisma.attempt.findUnique({
    where: { id: attemptId },
    include: {
      exam: {
        include: {
          questions: {
            orderBy: { order: "asc" },
          },
        },
      },
      answers: true,
    },
  });

  if (!attempt) {
    redirect("/dashboard");
  }

  if (attempt.status === "GRADED") {
    redirect(`/attempts/${attemptId}`);
  }

  const answerByQuestionId = new Map(
    attempt.answers.map((a) => [a.questionId, a.content])
  );

  let totalScore = 0;
  let maxTotalScore = 0;

  const gradedResults = attempt.exam.questions.map((question) => {
    const content = answerByQuestionId.get(question.id) ?? "";
    const result = evaluateEssayAnswer(
      content,
      question.answerKey,
      question.maxScore
    );

    totalScore += result.score;
    maxTotalScore += question.maxScore;

    return {
      questionId: question.id,
      content,
      ratcliffScore: result.ratcliffScore,
      winnowingScore: result.winnowingScore,
      score: result.score,
    };
  });

  await prisma.$transaction(async (tx) => {
    for (const item of gradedResults) {
      await tx.answer.upsert({
        where: {
          attemptId_questionId: {
            attemptId,
            questionId: item.questionId,
          },
        },
        create: {
          attemptId,
          questionId: item.questionId,
          content: item.content,
          ratcliffScore: item.ratcliffScore,
          winnowingScore: item.winnowingScore,
          score: item.score,
        },
        update: {
          ratcliffScore: item.ratcliffScore,
          winnowingScore: item.winnowingScore,
          score: item.score,
        },
      });
    }

    await tx.attempt.update({
      where: { id: attemptId },
      data: {
        status: "GRADED",
        submittedAt: new Date(),
        totalScore: Number(totalScore.toFixed(2)),
        maxTotalScore,
      },
    });
  });

  revalidatePath("/dashboard");
  revalidatePath("/attempts");
  revalidatePath(`/attempts/${attemptId}`);
  redirect(`/attempts/${attemptId}`);
}

export async function deleteAttempt(attemptId: string): Promise<void> {
  await requireSession();

  await prisma.attempt.delete({
    where: { id: attemptId },
  });

  revalidatePath("/dashboard");
  revalidatePath("/attempts");
}
