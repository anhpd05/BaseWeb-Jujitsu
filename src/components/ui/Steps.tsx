import { cn } from "@/lib/cn";

/** Numbered step bar for wizards. Steps before `current` show as done. */
export function Steps({ steps, current }: { steps: string[]; current: number }) {
  return (
    <div className="steps">
      {steps.map((t, i) => (
        <div key={t} className={cn("s", i === current && "on", i < current && "done")}>
          <i>{i + 1}</i>
          {t}
        </div>
      ))}
    </div>
  );
}
