import { Suspense } from "react";
import { connection } from "next/server";
import { createExam } from "@/app/actions/exam";
import { AppShell } from "@/components/app-shell";
import { ExamForm } from "@/components/exam-form";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireSession } from "@/lib/require-session";

async function NewExamContent() {
  await connection();
  await requireSession();

  return (
    <>
      <PageHeader
        title="Buat Paket Ujian Baru"
        description="Isi informasi dasar paket ujian esai, lalu tambahkan daftar soal dan kunci jawabannya."
        backHref="/dashboard"
        backLabel="Kembali ke Dashboard"
      />

      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle>Informasi Ujian</CardTitle>
        </CardHeader>
        <CardContent>
          <ExamForm
            action={createExam}
            submitLabel="Buat & Kelola Soal"
            pendingLabel="Membuat ujian..."
          />
        </CardContent>
      </Card>
    </>
  );
}

export default function NewExamPage() {
  return (
    <AppShell>
      <Suspense
        fallback={
          <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
            Memuat form ujian...
          </div>
        }
      >
        <NewExamContent />
      </Suspense>
    </AppShell>
  );
}
