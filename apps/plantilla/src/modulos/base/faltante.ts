/** Un dato que todavía no se tiene: vacío, o escrito «por confirmar…». Nunca se llena con algo inventado. */
export const falta = (dato: string | null | undefined): boolean => !dato?.trim() || /^por confirmar/i.test(dato.trim());

/** El dato o, mientras no se tenga, «por confirmar». */
export const oPorConfirmar = (dato: string | null | undefined): string => (falta(dato) ? 'por confirmar' : dato!.trim());
