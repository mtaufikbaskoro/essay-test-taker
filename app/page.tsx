import { ShieldCheck } from "lucide-react";
import { LoginForm } from "@/components/login-form";

export default function Home() {
  return (
    <div className="flex flex-1 items-center justify-center bg-muted/40 px-4 py-12">
      <main className="w-full max-w-md rounded-xl border border-border bg-card p-8 text-card-foreground shadow-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-4 flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <ShieldCheck className="size-6" />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Masuk ke Aplikasi
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Masukkan password untuk mengakses halaman utama.
          </p>
        </div>

        <LoginForm />
      </main>
    </div>
  );
}
