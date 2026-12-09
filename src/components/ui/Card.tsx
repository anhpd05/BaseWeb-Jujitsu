import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

function CardRoot({ className, ...rest }: HTMLAttributes<HTMLElement>) {
  return <section className={cn("card", className)} {...rest} />;
}

/** Title row with the thick ink rule. `count` renders the small amber note next to the title. */
export function CardHeader({ title, count, actions, level = "h2" }: { title: ReactNode; count?: ReactNode; actions?: ReactNode; level?: "h2" | "h3" }) {
  return (
    <div className="card-h">
      <div className={level}>
        {title}
        {count != null && <small>{count}</small>}
      </div>
      {actions}
    </div>
  );
}

export const CardBody = ({ className, ...rest }: HTMLAttributes<HTMLDivElement>) => <div className={cn("card-b", className)} {...rest} />;

export const CardFooter = ({ className, ...rest }: HTMLAttributes<HTMLDivElement>) => <div className={cn("card-f", className)} {...rest} />;

/** Compound component: `<Card><Card.Header title="…" /><Card.Body>…</Card.Body></Card>`; CardHeader/CardBody/CardFooter vẫn dùng riêng được. */
export const Card = Object.assign(CardRoot, { Header: CardHeader, Body: CardBody, Footer: CardFooter });
