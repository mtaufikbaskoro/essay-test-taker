import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { TestTaker } from "@/components/test-taker";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/require-session";

async function TakeAttemptContent({
  paramsPromise,
}: {
  paramsPromise: Promise<{ attemptId: string }>;
}) {
  await connection();
  await requireSession();
  const { attemptId } = await paramsPromise;

  const attempt = await prisma.attempt.findUnique({
    where: { id: attemptId },
    include: {
      exam: {
        include: {
          questions: {
            orderBy: { order: "asc" },
            select: {
              id: true,
              order: true,
              prompt: true,
              maxScore: true,
            },
          },
        },
      },
      answers: {
        select: {
          questionId: true,
          content: true,
        },
      },
    },
  });

  if (!attempt) {
    notFound();
  }

  if (attempt.status === "GRADED") {
    redirect(`/attempts/${attempt.id}`);
  }

  if (attempt.exam.questions.length === 0) {
    redirect(`/exams/${attempt.examId}`);
  }

  const initialAnswers: Record<string, string> = {};
  for (const ans of attempt.answers) {
    initialAnswers[ans.questionId] = ans.content;
  }

  return (
    <TestTaker
      attemptId={attempt.id}
      examTitle={attempt.exam.title}
      examDescription={attempt.exam.description}
      takerName={attempt.takerName}
      durationMinutes={attempt.exam.durationMinutes}
      startedAt={attempt.startedAt.toISOString()}
      questions={attempt.exam.questions}
      initialAnswers={initialAnswers}
    />
  );
}

export default function TakeAttemptPage({
  params,
}: PageProps<"/attempts/[attemptId]/take">) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-muted/30 p-8 text-sm text-muted-foreground">
          Memuat sesi ujian...
        </div>
      }
    >
      <TakeAttemptContent paramsPromise={params} />
    </Suspense>
  );
}
