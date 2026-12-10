import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { ClipboardList, Trash2 } from "lucide-react";
import { deleteAttempt } from "@/app/actions/attempt";
import { AppShell } from "@/components/app-shell";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/require-session";

async function AttemptsContent() {
  await connection();
  await requireSession();

  const attempts = await prisma.attempt.findMany({
    orderBy: { startedAt: "desc" },
    include: {
      exam: { select: { title: true } },
    },
  });

  return (
    <>
      <PageHeader
        title="Riwayat Pengerjaan & Hasil"
        description="Daftar seluruh sesi tes esai beserta skor penilaian otomatis sistem."
        backHref="/dashboard"
        backLabel="Kembali ke Dashboard"
      />

      {attempts.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="Belum ada riwayat pengerjaan"
          description="Mulai salah satu paket ujian dari Dashboard untuk melihat hasil penilaian otomatis di sini."
          action={
            <Link href="/dashboard">
              <Button>Ke Dashboard</Button>
            </Link>
          }
        />
      ) : (
        <Card>
          <CardContent className="divide-y divide-border p-0">
            {attempts.map((attempt) => {
              const isGraded = attempt.status === "GRADED";
              const percent =
                isGraded && attempt.maxTotalScore
                  ? Math.round(
                      ((attempt.totalScore ?? 0) / attempt.maxTotalScore) * 100
                    )
                  : null;
              const deleteAction = deleteAttempt.bind(null, attempt.id);

              return (
                <div
                  key={attempt.id}
                  className="flex flex-col gap-3 px-6 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">{attempt.exam.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {attempt.takerName || "Peserta Tanpa Nama"} • Mulai:{" "}
                      {new Date(attempt.startedAt).toLocaleString("id-ID")}
                      {attempt.submittedAt
                        ? ` • Selesai: ${new Date(attempt.submittedAt).toLocaleString("id-ID")}`
                        : ""}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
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
                        {isGraded ? "Lihat Detail" : "Lanjutkan"}
                      </Button>
                    </Link>

                    <form action={deleteAction}>
                      <Button
                        type="submit"
                        variant="ghost"
                        size="icon-sm"
                        title="Hapus riwayat"
                        className="text-destructive hover:text-destructive"
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </form>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}
    </>
  );
}

export default function AttemptsPage() {
  return (
    <AppShell>
      <Suspense
        fallback={
          <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
            Memuat riwayat pengerjaan...
          </div>
        }
      >
        <AttemptsContent />
      </Suspense>
    </AppShell>
  );
}
