"use client";

import { useActionState } from "react";
import type { ActionState } from "@/app/actions/exam";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type ExamFormProps = {
  action: (prevState: ActionState, formData: FormData) => Promise<ActionState>;
  defaultValues?: {
    title?: string;
    description?: string | null;
    durationMinutes?: number | null;
    isPublished?: boolean;
  };
  submitLabel: string;
  pendingLabel?: string;
};

export function ExamForm({
  action,
  defaultValues,
  submitLabel,
  pendingLabel = "Menyimpan...",
}: ExamFormProps) {
  const [state, formAction, isPending] = useActionState<ActionState, FormData>(
    action,
    {}
  );

  return (
    <form action={formAction} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="exam-title">Judul Ujian</Label>
        <Input
          id="exam-title"
          name="title"
          required
          defaultValue={defaultValues?.title ?? ""}
          placeholder="Contoh: Ujian Tengah Semester — Pemrograman Web"
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="exam-description">Deskripsi (Opsional)</Label>
        <Textarea
          id="exam-description"
          name="description"
          rows={3}
          defaultValue={defaultValues?.description ?? ""}
          placeholder="Petunjuk pengerjaan atau ruang lingkup materi..."
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="exam-duration">Batas Waktu (Menit, Opsional)</Label>
          <Input
            id="exam-duration"
            name="durationMinutes"
            type="number"
            min={1}
            defaultValue={defaultValues?.durationMinutes ?? ""}
            placeholder="Kosongkan jika tanpa batas waktu"
          />
        </div>

        <div className="flex items-end pb-2">
          <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              name="isPublished"
              defaultChecked={defaultValues?.isPublished ?? false}
              className="size-4 rounded border-border accent-primary"
            />
            Publikasikan (siap dikerjakan)
          </label>
        </div>
      </div>

      {state.error && (
        <p
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          {state.error}
        </p>
      )}

      {state.success && (
        <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-700 dark:text-emerald-400">
          {state.success}
        </p>
      )}

      <div className="flex justify-end">
        <Button type="submit" disabled={isPending}>
          {isPending ? pendingLabel : submitLabel}
        </Button>
      </div>
    </form>
  );
}
