/** Fila de lista (historial, amigos, grupos, avisos): el mismo aspecto que
 * las tarjetas de vidrio, pero sin su desenfoque, que repetido en decenas
 * de filas haría ir a tirones el desplazamiento en el móvil. */
export const LIST_ROW =
  "bg-card/75 dark:bg-card/60 ring-foreground/8 rounded-2xl p-3.5 shadow-[0_10px_24px_-20px_rgba(14,60,55,0.5)] ring-1 transition-[background-color,transform] hover:bg-card";

/** Añadido para las filas que son un enlace o botón entero. */
export const LIST_ROW_PRESSABLE =
  "focus-visible:ring-ring/50 focus-visible:ring-3 focus-visible:outline-none active:scale-[0.985]";
