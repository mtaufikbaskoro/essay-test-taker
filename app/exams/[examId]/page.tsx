import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { FileText, Trash2 } from "lucide-react";
import { deleteExam, updateExam } from "@/app/actions/exam";
import { createQuestion } from "@/app/actions/question";
import { AppShell } from "@/components/app-shell";
import { EmptyState } from "@/components/empty-state";
import { ExamForm } from "@/components/exam-form";
import { PageHeader } from "@/components/page-header";
import { QuestionForm } from "@/components/question-form";
import { QuestionItemCard } from "@/components/question-item-card";
import { StartAttemptForm } from "@/components/start-attempt-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/require-session";

async function ExamDetailContent({
  paramsPromise,
}: {
  paramsPromise: Promise<{ examId: string }>;
}) {
  await connection();
  await requireSession();
  const { examId } = await paramsPromise;

  const exam = await prisma.exam.findUnique({
    where: { id: examId },
    include: {
      questions: {
        orderBy: { order: "asc" },
      },
    },
  });

  if (!exam) {
    notFound();
  }

  const updateExamAction = updateExam.bind(null, exam.id);
  const createQuestionAction = createQuestion.bind(null, exam.id);
  const deleteExamAction = deleteExam.bind(null, exam.id);

  return (
    <>
      <PageHeader
        title={exam.title}
        description={`${exam.questions.length} soal • Total bobot ${exam.questions.reduce((s, q) => s + q.maxScore, 0)} poin`}
        backHref="/dashboard"
        backLabel="Kembali ke Dashboard"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <StartAttemptForm
              examId={exam.id}
              disabled={exam.questions.length === 0}
            />
            <form action={deleteExamAction}>
              <Button type="submit" variant="destructive">
                <Trash2 className="size-4" />
                Hapus Ujian
              </Button>
            </form>
          </div>
        }
      />

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader>
              <CardTitle>Pengaturan Ujian</CardTitle>
            </CardHeader>
            <CardContent>
              <ExamForm
                action={updateExamAction}
                defaultValues={{
                  title: exam.title,
                  description: exam.description,
                  durationMinutes: exam.durationMinutes,
                  isPublished: exam.isPublished,
                }}
                submitLabel="Simpan Pengaturan"
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Tambah Soal Esai</CardTitle>
            </CardHeader>
            <CardContent>
              <QuestionForm
                action={createQuestionAction}
                submitLabel="Tambah Soal"
                pendingLabel="Menambahkan..."
                resetOnSuccess
              />
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4 lg:col-span-7">
          <h2 className="text-lg font-semibold tracking-tight">
            Daftar Soal ({exam.questions.length})
          </h2>

          {exam.questions.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="Belum ada soal"
              description="Tambahkan minimal satu soal esai beserta kunci jawabannya di panel sebelah kiri sebelum memulai tes."
            />
          ) : (
            <div className="space-y-4">
              {exam.questions.map((question, idx) => (
                <QuestionItemCard
                  key={question.id}
                  question={question}
                  examId={exam.id}
                  isFirst={idx === 0}
                  isLast={idx === exam.questions.length - 1}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

export default function ExamDetailPage({
  params,
}: PageProps<"/exams/[examId]">) {
  return (
    <AppShell>
      <Suspense
        fallback={
          <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
            Memuat detail ujian...
          </div>
        }
      >
        <ExamDetailContent paramsPromise={params} />
      </Suspense>
    </AppShell>
  );
}
