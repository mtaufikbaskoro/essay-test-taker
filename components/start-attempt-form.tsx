import { Play } from "lucide-react";
import { startAttempt } from "@/app/actions/attempt";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type StartAttemptFormProps = {
  examId: string;
  disabled?: boolean;
  compact?: boolean;
};

export function StartAttemptForm({
  examId,
  disabled = false,
  compact = false,
}: StartAttemptFormProps) {
  const action = startAttempt.bind(null, examId);

  return (
    <form
      action={action}
      className={compact ? "flex items-center gap-2" : "flex flex-col gap-2 sm:flex-row sm:items-center"}
    >
      {!compact && (
        <Input
          name="takerName"
          placeholder="Nama peserta (opsional)"
          className="sm:w-56"
          disabled={disabled}
        />
      )}
      <Button type="submit" size={compact ? "sm" : "default"} disabled={disabled}>
        <Play className="size-4" />
        Mulai Tes
      </Button>
    </form>
  );
}
