"use client";

import { useState, useTransition } from "react";
import { ArrowDown, ArrowUp, Pencil, Trash2, X } from "lucide-react";
import {
  deleteQuestion,
  moveQuestion,
  updateQuestion,
} from "@/app/actions/question";
import { QuestionForm } from "@/components/question-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

type QuestionItemCardProps = {
  question: {
    id: string;
    order: number;
    prompt: string;
    answerKey: string;
    maxScore: number;
  };
  examId: string;
  isFirst: boolean;
  isLast: boolean;
};

export function QuestionItemCard({
  question,
  examId,
  isFirst,
  isLast,
}: QuestionItemCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [isPending, startTransition] = useTransition();

  const updateAction = updateQuestion.bind(null, question.id, examId);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
        <div className="flex items-center gap-2">
          <Badge variant="outline">Soal #{question.order}</Badge>
          <Badge variant="secondary">Bobot: {question.maxScore}</Badge>
        </div>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            disabled={isFirst || isPending}
            title="Naikkan urutan"
            onClick={() =>
              startTransition(() => moveQuestion(question.id, examId, "up"))
            }
          >
            <ArrowUp className="size-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            disabled={isLast || isPending}
            title="Turunkan urutan"
            onClick={() =>
              startTransition(() => moveQuestion(question.id, examId, "down"))
            }
          >
            <ArrowDown className="size-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            title={isEditing ? "Batal edit" : "Edit soal"}
            onClick={() => setIsEditing((prev) => !prev)}
          >
            {isEditing ? <X className="size-4" /> : <Pencil className="size-4" />}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            disabled={isPending}
            title="Hapus soal"
            className="text-destructive hover:text-destructive"
            onClick={() => {
              if (confirm(`Hapus Soal #${question.order}?`)) {
                startTransition(() => deleteQuestion(question.id, examId));
              }
            }}
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      </CardHeader>

      <CardContent>
        {isEditing ? (
          <QuestionForm
            action={updateAction}
            defaultValues={{
              prompt: question.prompt,
              answerKey: question.answerKey,
              maxScore: question.maxScore,
            }}
            submitLabel="Simpan Perubahan"
            onSuccess={() => setIsEditing(false)}
          />
        ) : (
          <div className="space-y-3">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Pertanyaan
              </p>
              <p className="mt-1 whitespace-pre-wrap text-sm">{question.prompt}</p>
            </div>
            <div className="rounded-lg border border-border bg-muted/40 p-3">
              <p className="text-xs font-medium text-muted-foreground">
                Kunci Jawaban (Plain Text)
              </p>
              <p className="mt-1 whitespace-pre-wrap text-sm text-foreground/90">
                {question.answerKey}
              </p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
