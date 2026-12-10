"use client";

import { useActionState, useEffect, useRef } from "react";
import type { ActionState } from "@/app/actions/exam";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type QuestionFormProps = {
  action: (prevState: ActionState, formData: FormData) => Promise<ActionState>;
  defaultValues?: {
    prompt?: string;
    answerKey?: string;
    maxScore?: number;
  };
  submitLabel: string;
  pendingLabel?: string;
  resetOnSuccess?: boolean;
  onSuccess?: () => void;
};

export function QuestionForm({
  action,
  defaultValues,
  submitLabel,
  pendingLabel = "Menyimpan...",
  resetOnSuccess = false,
  onSuccess,
}: QuestionFormProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, isPending] = useActionState<ActionState, FormData>(
    action,
    {}
  );

  useEffect(() => {
    if (state.success) {
      if (resetOnSuccess) {
        formRef.current?.reset();
      }
      onSuccess?.();
    }
  }, [state.success, resetOnSuccess, onSuccess]);

  return (
    <form ref={formRef} action={formAction} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="question-prompt">Pertanyaan Esai</Label>
        <Textarea
          id="question-prompt"
          name="prompt"
          required
          rows={3}
          defaultValue={defaultValues?.prompt ?? ""}
          placeholder="Tuliskan pertanyaan esai di sini..."
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="question-answer-key">
          Kunci Jawaban (Plain Text — acuan Ratcliff &amp; Winnowing)
        </Label>
        <Textarea
          id="question-answer-key"
          name="answerKey"
          required
          rows={4}
          defaultValue={defaultValues?.answerKey ?? ""}
          placeholder="Tuliskan kunci jawaban ideal dalam format teks biasa..."
        />
      </div>

      <div className="max-w-44 space-y-1.5">
        <Label htmlFor="question-max-score">Bobot Nilai Maksimal</Label>
        <Input
          id="question-max-score"
          name="maxScore"
          type="number"
          min={1}
          required
          defaultValue={defaultValues?.maxScore ?? 10}
        />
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
