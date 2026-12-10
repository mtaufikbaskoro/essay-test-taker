import Link from "next/link";
import { BookOpenCheck, ClipboardList, LogOut, Plus } from "lucide-react";
import { logout } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type AppShellProps = {
  children: React.ReactNode;
  className?: string;
};

export function AppShell({ children, className }: AppShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-muted/30">
      <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <Link
              href="/dashboard"
              className="flex items-center gap-2 font-semibold tracking-tight text-foreground"
            >
              <BookOpenCheck className="size-5 text-primary" />
              <span>Essay Test Taker</span>
            </Link>

            <nav className="hidden items-center gap-1 sm:flex">
              <Link
                href="/dashboard"
                className="rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                Dashboard
              </Link>
              <Link
                href="/attempts"
                className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <ClipboardList className="size-4" />
                Riwayat Hasil
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <Link href="/exams/new">
              <Button size="sm">
                <Plus className="size-4" />
                <span className="hidden sm:inline">Buat Ujian</span>
              </Button>
            </Link>
            <form action={logout}>
              <Button type="submit" variant="outline" size="sm">
                <LogOut className="size-4" />
                <span className="hidden sm:inline">Keluar</span>
              </Button>
            </form>
          </div>
        </div>
      </header>

      <main className={cn("mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6", className)}>
        {children}
      </main>
    </div>
  );
}
