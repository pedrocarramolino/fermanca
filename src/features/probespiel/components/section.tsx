export function Section({
  title,
  tourId,
  action,
  children,
}: {
  title: string;
  /** Para que el tutorial pueda señalar su cabecera. */
  tourId?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-3">
      <div
        data-tour={tourId}
        className="-mx-2 flex min-h-8 items-center justify-between gap-3 px-2"
      >
        <h2 className="text-lg font-extrabold tracking-tight">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
