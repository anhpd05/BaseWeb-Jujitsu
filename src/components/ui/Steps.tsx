import { cn } from "@/lib/cn";

/** Numbered step bar for wizards. Steps before `current` show as done. */
export function Steps({ steps, current }: { steps: string[]; current: number }) {
  return (
    <ol className="steps">
      {steps.map((t, i) => (
        <li key={t} className={cn("s", i === current && "on", i < current && "done")} aria-current={i === current ? "step" : undefined}>
          <i>{i + 1}</i>
          {t}
        </li>
      ))}
    </ol>
  );
}
