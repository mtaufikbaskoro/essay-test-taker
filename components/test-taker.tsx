"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Loader2,
  Send,
} from "lucide-react";
import { saveAnswer, submitAttempt } from "@/app/actions/attempt";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { countWords } from "@/lib/grading/normalize";
import { cn } from "@/lib/utils";

type TestQuestion = {
  id: string;
  order: number;
  prompt: string;
  maxScore: number;
};

type TestTakerProps = {
  attemptId: string;
  examTitle: string;
  examDescription?: string | null;
  takerName?: string | null;
  durationMinutes?: number | null;
  startedAt: string;
  questions: TestQuestion[];
  initialAnswers: Record<string, string>;
};

function formatRemaining(seconds: number): string {
  const clamped = Math.max(0, seconds);
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function TestTaker({
  attemptId,
  examTitle,
  examDescription,
  takerName,
  durationMinutes,
  startedAt,
  questions,
  initialAnswers,
}: TestTakerProps) {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>(initialAnswers);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isSubmitting, startSubmitTransition] = useTransition();

  const dirtyRef = useRef<Set<string>>(new Set());
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autoSubmittedRef = useRef(false);

  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(() => {
    if (!durationMinutes) return null;
    const endMs = new Date(startedAt).getTime() + durationMinutes * 60 * 1000;
    return Math.max(0, Math.floor((endMs - Date.now()) / 1000));
  });

  const currentQuestion = questions[currentIdx];
  const currentContent = answers[currentQuestion.id] ?? "";

  const persistAnswer = useCallback(
    async (questionId: string, content: string) => {
      setSaveStatus("saving");
      setSaveError(null);
      const res = await saveAnswer(attemptId, questionId, content);
      if (res.error) {
        setSaveStatus("error");
        setSaveError(res.error);
      } else {
        dirtyRef.current.delete(questionId);
        setSaveStatus("saved");
      }
    },
    [attemptId]
  );

  const flushDirtyAnswers = useCallback(async () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    const dirtyIds = Array.from(dirtyRef.current);
    for (const qId of dirtyIds) {
      await persistAnswer(qId, answers[qId] ?? "");
    }
  }, [answers, persistAnswer]);

  const handleSubmit = useCallback(
    (skipConfirm = false) => {
      if (isSubmitting) return;
      if (!skipConfirm) {
        const unanswered = questions.filter(
          (q) => !(answers[q.id] ?? "").trim()
        ).length;
        const msg =
          unanswered > 0
            ? `Masih ada ${unanswered} soal yang belum dijawab. Yakin ingin mengumpulkan ujian sekarang?`
            : "Yakin ingin mengumpulkan ujian sekarang? Jawaban akan langsung dinilai sistem.";
        if (!confirm(msg)) return;
      }

      startSubmitTransition(async () => {
        await flushDirtyAnswers();
        await submitAttempt(attemptId);
      });
    },
    [answers, attemptId, flushDirtyAnswers, isSubmitting, questions]
  );

  // Countdown timer effect
  useEffect(() => {
    if (remainingSeconds === null) return;

    if (remainingSeconds <= 0 && !autoSubmittedRef.current) {
      autoSubmittedRef.current = true;
      handleSubmit(true);
      return;
    }

    const interval = setInterval(() => {
      const endMs =
        new Date(startedAt).getTime() + (durationMinutes ?? 0) * 60 * 1000;
      const next = Math.max(0, Math.floor((endMs - Date.now()) / 1000));
      setRemainingSeconds(next);
      if (next <= 0 && !autoSubmittedRef.current) {
        autoSubmittedRef.current = true;
        clearInterval(interval);
        handleSubmit(true);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [durationMinutes, handleSubmit, remainingSeconds, startedAt]);

  function handleChange(value: string) {
    const qId = currentQuestion.id;
    setAnswers((prev) => ({ ...prev, [qId]: value }));
    dirtyRef.current.add(qId);
    setSaveStatus("idle");

    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    timerRef.current = setTimeout(() => {
      void persistAnswer(qId, value);
    }, 800);
  }

  function handleSelectQuestion(nextIdx: number) {
    if (nextIdx === currentIdx) return;
    if (dirtyRef.current.has(currentQuestion.id)) {
      void persistAnswer(currentQuestion.id, currentContent);
    }
    setCurrentIdx(nextIdx);
  }

  const answeredCount = questions.filter((q) =>
    (answers[q.id] ?? "").trim()
  ).length;

  return (
    <div className="flex min-h-screen flex-col bg-muted/30">
      <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="min-w-0">
            <h1 className="truncate text-base font-semibold">{examTitle}</h1>
            <p className="text-xs text-muted-foreground">
              {takerName ? `Peserta: ${takerName} • ` : ""}
              {answeredCount}/{questions.length} soal terjawab
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-xs text-muted-foreground">
              {saveStatus === "saving" && (
                <span className="inline-flex items-center gap-1">
                  <Loader2 className="size-3.5 animate-spin" />
                  Menyimpan...
                </span>
              )}
              {saveStatus === "saved" && (
                <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="size-3.5" />
                  Tersimpan
                </span>
              )}
              {saveStatus === "error" && (
                <span className="text-destructive">{saveError}</span>
              )}
            </div>

            {remainingSeconds !== null && (
              <Badge
                variant={remainingSeconds <= 60 ? "destructive" : "secondary"}
                className="gap-1 font-mono"
              >
                <Clock className="size-3.5" />
                {formatRemaining(remainingSeconds)}
              </Badge>
            )}

            <Button
              type="button"
              disabled={isSubmitting}
              onClick={() => handleSubmit(false)}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Menilai...
                </>
              ) : (
                <>
                  <Send className="size-4" />
                  Kumpulkan Ujian
                </>
              )}
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 space-y-6 px-4 py-6 sm:px-6">
        {examDescription && (
          <p className="rounded-lg border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
            {examDescription}
          </p>
        )}

        <div className="flex flex-wrap gap-2">
          {questions.map((q, idx) => {
            const isAnswered = Boolean((answers[q.id] ?? "").trim());
            const isCurrent = idx === currentIdx;

            return (
              <button
                key={q.id}
                type="button"
                onClick={() => handleSelectQuestion(idx)}
                className={cn(
                  "flex size-9 items-center justify-center rounded-md border text-sm font-medium transition-colors",
                  isCurrent
                    ? "border-primary bg-primary text-primary-foreground"
                    : isAnswered
                      ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                      : "border-border bg-card text-muted-foreground hover:bg-muted"
                )}
              >
                {q.order}
              </button>
            );
          })}
        </div>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle className="text-base">
              Soal #{currentQuestion.order}
            </CardTitle>
            <Badge variant="outline">Bobot: {currentQuestion.maxScore} poin</Badge>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="whitespace-pre-wrap text-sm leading-relaxed">
              {currentQuestion.prompt}
            </p>

            <div className="space-y-2">
              <Textarea
                rows={10}
                value={currentContent}
                onChange={(e) => handleChange(e.target.value)}
                placeholder="Tuliskan jawaban esai Anda di sini (format plain text)..."
                disabled={isSubmitting}
                className="resize-y font-sans text-sm leading-relaxed"
              />
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Format: Plain text • Auto-save aktif</span>
                <span>
                  {countWords(currentContent)} kata • {currentContent.length}{" "}
                  karakter
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-border pt-4">
              <Button
                type="button"
                variant="outline"
                disabled={currentIdx === 0 || isSubmitting}
                onClick={() => handleSelectQuestion(currentIdx - 1)}
              >
                <ChevronLeft className="size-4" />
                Sebelumnya
              </Button>

              {currentIdx < questions.length - 1 ? (
                <Button
                  type="button"
                  variant="outline"
                  disabled={isSubmitting}
                  onClick={() => handleSelectQuestion(currentIdx + 1)}
                >
                  Berikutnya
                  <ChevronRight className="size-4" />
                </Button>
              ) : (
                <Button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleSubmit(false)}
                >
                  <Send className="size-4" />
                  Kumpulkan Ujian
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
