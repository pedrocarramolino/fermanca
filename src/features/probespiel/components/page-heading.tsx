import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export function PageHeading({
  title,
  subtitle,
  back,
  eyebrow,
}: {
  title: string;
  subtitle?: string;
  /** Las pantallas que son pestaña del dock no lo llevan. */
  back?: { href: string; label: string };
  eyebrow?: string;
}) {
  return (
    <div className="flex flex-col gap-1">
      {back && (
        <Link
          href={back.href}
          className="text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 -ml-1 flex min-h-9 w-fit items-center gap-1 rounded-full px-1 text-sm font-semibold focus-visible:ring-3 focus-visible:outline-none"
        >
          <ArrowLeft className="size-4" aria-hidden />
          {back.label}
        </Link>
      )}
      {eyebrow && <p className="text-primary text-sm font-bold">{eyebrow}</p>}
      <h1 className="text-2xl leading-tight font-extrabold tracking-tight text-balance break-words">
        {title}
      </h1>
      {subtitle && <p className="text-muted-foreground text-sm">{subtitle}</p>}
    </div>
  );
}
