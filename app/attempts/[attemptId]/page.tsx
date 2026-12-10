import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Award, CheckCircle2, Fingerprint, Percent, Scale } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/require-session";

function formatPct(value: number | null | undefined): string {
  if (typeof value !== "number") return "0%";
  return `${Math.round(value * 100)}%`;
}

async function AttemptResultContent({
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
          },
        },
      },
      answers: true,
    },
  });

  if (!attempt) {
    notFound();
  }

  if (attempt.status === "IN_PROGRESS") {
    redirect(`/attempts/${attempt.id}/take`);
  }

  const answerMap = new Map(attempt.answers.map((a) => [a.questionId, a]));
  const totalScore = attempt.totalScore ?? 0;
  const maxTotalScore = attempt.maxTotalScore ?? 0;
  const finalPercent =
    maxTotalScore > 0 ? Math.round((totalScore / maxTotalScore) * 100) : 0;

  const avgRatcliff =
    attempt.answers.length > 0
      ? attempt.answers.reduce((s, a) => s + (a.ratcliffScore ?? 0), 0) /
        attempt.answers.length
      : 0;
  const avgWinnowing =
    attempt.answers.length > 0
      ? attempt.answers.reduce((s, a) => s + (a.winnowingScore ?? 0), 0) /
        attempt.answers.length
      : 0;

  return (
    <>
      <PageHeader
        title={`Hasil: ${attempt.exam.title}`}
        description={`${attempt.takerName || "Peserta Tanpa Nama"} • Dikumpulkan pada ${
          attempt.submittedAt
            ? new Date(attempt.submittedAt).toLocaleString("id-ID")
            : "-"
        }`}
        backHref="/attempts"
        backLabel="Semua Riwayat"
        actions={
          <Link href={`/exams/${attempt.examId}`}>
            <Button variant="outline">Lihat Paket Ujian</Button>
          </Link>
        }
      />

      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Skor Total"
          value={`${totalScore} / ${maxTotalScore}`}
          icon={Award}
        />
        <StatCard
          label="Persentase Akhir"
          value={`${finalPercent}%`}
          icon={Percent}
        />
        <StatCard
          label="Rata-rata Ratcliff"
          value={formatPct(avgRatcliff)}
          hint="Gestalt Pattern Matching"
          icon={Scale}
        />
        <StatCard
          label="Rata-rata Winnowing"
          value={formatPct(avgWinnowing)}
          hint="k-gram Fingerprinting"
          icon={Fingerprint}
        />
      </div>

      <div className="space-y-4">
        <h2 className="text-lg font-semibold tracking-tight">
          Rincian Penilaian Per Soal
        </h2>

        {attempt.exam.questions.map((question) => {
          const answer = answerMap.get(question.id);
          const score = answer?.score ?? 0;

          return (
            <Card key={question.id}>
              <CardHeader className="flex flex-col gap-3 pb-3 sm:flex-row sm:items-center sm:justify-between">
                <CardTitle className="text-base">
                  Soal #{question.order}
                </CardTitle>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline">
                    Ratcliff: {formatPct(answer?.ratcliffScore)}
                  </Badge>
                  <Badge variant="outline">
                    Winnowing: {formatPct(answer?.winnowingScore)}
                  </Badge>
                  <Badge variant="secondary" className="gap-1">
                    <CheckCircle2 className="size-3.5" />
                    Skor: {score} / {question.maxScore}
                  </Badge>
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    Pertanyaan
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-sm">
                    {question.prompt}
                  </p>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="rounded-lg border border-border bg-background p-3">
                    <p className="text-xs font-medium text-muted-foreground">
                      Jawaban Test-Taker (Plain Text)
                    </p>
                    <p className="mt-1.5 whitespace-pre-wrap text-sm">
                      {answer?.content?.trim() ? (
                        answer.content
                      ) : (
                        <span className="italic text-muted-foreground">
                          (Tidak dijawab)
                        </span>
                      )}
                    </p>
                  </div>

                  <div className="rounded-lg border border-border bg-muted/40 p-3">
                    <p className="text-xs font-medium text-muted-foreground">
                      Kunci Jawaban
                    </p>
                    <p className="mt-1.5 whitespace-pre-wrap text-sm">
                      {question.answerKey}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </>
  );
}

export default function AttemptResultPage({
  params,
}: PageProps<"/attempts/[attemptId]">) {
  return (
    <AppShell>
      <Suspense
        fallback={
          <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
            Memuat hasil penilaian...
          </div>
        }
      >
        <AttemptResultContent paramsPromise={params} />
      </Suspense>
    </AppShell>
  );
}
