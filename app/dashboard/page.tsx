import { Suspense } from "react";
import Link from "next/link";
import {
  Award,
  BookOpen,
  ClipboardCheck,
  Clock,
  FileText,
  Plus,
  Settings2,
} from "lucide-react";
import { connection } from "next/server";
import { AppShell } from "@/components/app-shell";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { StartAttemptForm } from "@/components/start-attempt-form";
import { StatCard } from "@/components/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/require-session";

async function DashboardContent() {
  await connection();
  await requireSession();

  const [exams, recentAttempts, gradedStats] = await Promise.all([
    prisma.exam.findMany({
      orderBy: { updatedAt: "desc" },
      include: {
        _count: {
          select: { questions: true, attempts: true },
        },
      },
    }),
    prisma.attempt.findMany({
      take: 5,
      orderBy: { startedAt: "desc" },
      include: {
        exam: { select: { title: true } },
      },
    }),
    prisma.attempt.findMany({
      where: { status: "GRADED", maxTotalScore: { gt: 0 } },
      select: { totalScore: true, maxTotalScore: true },
    }),
  ]);

  const totalAttempts = exams.reduce((acc, e) => acc + e._count.attempts, 0);
  const avgPercent =
    gradedStats.length > 0
      ? Math.round(
          (gradedStats.reduce(
            (sum, a) => sum + (a.totalScore ?? 0) / (a.maxTotalScore ?? 1),
            0
          ) /
            gradedStats.length) *
            100
        )
      : 0;

  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Kelola paket ujian esai, mulai sesi tes, dan pantau hasil penilaian otomatis (Ratcliff & Winnowing)."
        actions={
          <Link href="/exams/new">
            <Button>
              <Plus className="size-4" />
              Buat Ujian Baru
            </Button>
          </Link>
        }
      />

      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Total Paket Ujian"
          value={exams.length}
          icon={BookOpen}
        />
        <StatCard
          label="Total Pengerjaan"
          value={totalAttempts}
          icon={ClipboardCheck}
        />
        <StatCard
          label="Rata-rata Skor"
          value={gradedStats.length > 0 ? `${avgPercent}%` : "—"}
          hint={
            gradedStats.length > 0
              ? `Dari ${gradedStats.length} sesi ternilai`
              : "Belum ada sesi ternilai"
          }
          icon={Award}
        />
      </div>

      <section className="mb-10">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold tracking-tight">
            Daftar Paket Ujian
          </h2>
        </div>

        {exams.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="Belum ada paket ujian"
            description="Buat paket ujian esai pertama Anda, tambahkan pertanyaan beserta kunci jawabannya, lalu mulai tes."
            action={
              <Link href="/exams/new">
                <Button>
                  <Plus className="size-4" />
                  Buat Ujian Pertama
                </Button>
              </Link>
            }
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {exams.map((exam) => (
              <Card key={exam.id} className="flex flex-col justify-between">
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-base">{exam.title}</CardTitle>
                    <Badge variant={exam.isPublished ? "default" : "secondary"}>
                      {exam.isPublished ? "Dipublikasi" : "Draft"}
                    </Badge>
                  </div>
                  {exam.description && (
                    <CardDescription className="line-clamp-2">
                      {exam.description}
                    </CardDescription>
                  )}
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <FileText className="size-3.5" />
                      {exam._count.questions} soal
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="size-3.5" />
                      {exam.durationMinutes
                        ? `${exam.durationMinutes} menit`
                        : "Tanpa batas waktu"}
                    </span>
                    <span>{exam._count.attempts} pengerjaan</span>
                  </div>
                </CardContent>
                <CardFooter className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
                  <Link href={`/exams/${exam.id}`}>
                    <Button variant="outline" size="sm">
                      <Settings2 className="size-4" />
                      Kelola Soal
                    </Button>
                  </Link>
                  <StartAttemptForm
                    examId={exam.id}
                    compact
                    disabled={exam._count.questions === 0}
                  />
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold tracking-tight">
            Pengerjaan Terbaru
          </h2>
          <Link
            href="/attempts"
            className="text-sm font-medium text-primary hover:underline"
          >
            Lihat semua
          </Link>
        </div>

        {recentAttempts.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center text-sm text-muted-foreground">
              Belum ada riwayat pengerjaan tes.
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="divide-y divide-border p-0">
              {recentAttempts.map((attempt) => {
                const isGraded = attempt.status === "GRADED";
                const percent =
                  isGraded && attempt.maxTotalScore
                    ? Math.round(
                        ((attempt.totalScore ?? 0) / attempt.maxTotalScore) * 100
                      )
                    : null;

                return (
                  <div
                    key={attempt.id}
                    className="flex flex-col gap-3 px-6 py-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium">
                        {attempt.exam.title}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {attempt.takerName || "Peserta Tanpa Nama"} •{" "}
                        {new Date(attempt.startedAt).toLocaleString("id-ID")}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      {isGraded ? (
                        <Badge variant="secondary">
                          Skor: {attempt.totalScore}/{attempt.maxTotalScore} (
                          {percent}%)
                        </Badge>
                      ) : (
                        <Badge variant="outline">Sedang Berlangsung</Badge>
                      )}
                      <Link
                        href={
                          isGraded
                            ? `/attempts/${attempt.id}`
                            : `/attempts/${attempt.id}/take`
                        }
                      >
                        <Button variant="outline" size="sm">
                          {isGraded ? "Lihat Hasil" : "Lanjutkan"}
                        </Button>
                      </Link>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        )}
      </section>
    </>
  );
}

export default function DashboardPage() {
  return (
    <AppShell>
      <Suspense
        fallback={
          <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
            Memuat dashboard...
          </div>
        }
      >
        <DashboardContent />
      </Suspense>
    </AppShell>
  );
}
