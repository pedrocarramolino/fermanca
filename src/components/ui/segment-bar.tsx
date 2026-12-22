/** Las fases de una sesión como una barra: cada tramo ocupa lo que duró.
 * Decorativa: los nombres y tiempos van siempre también en texto. */
export function SegmentBar({
  segments,
}: {
  segments: { id: string; color: string; seconds: number }[];
}) {
  if (segments.length === 0) return null;
  return (
    <div className="fm-grow-x flex h-2.5 gap-0.5 overflow-hidden rounded-full" aria-hidden>
      {segments.map((segment) => (
        <span
          key={segment.id}
          className="min-w-1 basis-0 rounded-[2px]"
          style={{ backgroundColor: segment.color, flexGrow: segment.seconds }}
        />
      ))}
    </div>
  );
}
