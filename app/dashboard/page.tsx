import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { CheckCircle2, LogOut } from "lucide-react";
import { logout } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { getSession } from "@/lib/session";

async function DashboardContent() {
  await connection();
  const session = await getSession();
  if (!session) {
    redirect("/");
  }

  return (
    <div className="w-full max-w-2xl rounded-xl border border-border bg-card p-8 text-card-foreground shadow-sm">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="size-5" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">
              Berhasil Masuk
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Sesi Anda aktif dan terverifikasi.
            </p>
          </div>
        </div>

        <form action={logout}>
          <Button type="submit" variant="outline">
            <LogOut className="size-4" />
            Keluar
          </Button>
        </form>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <div className="flex flex-1 items-center justify-center bg-muted/40 px-4 py-12">
      <Suspense
        fallback={
          <div className="w-full max-w-2xl rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground shadow-sm">
            Memuat sesi...
          </div>
        }
      >
        <DashboardContent />
      </Suspense>
    </div>
  );
}
