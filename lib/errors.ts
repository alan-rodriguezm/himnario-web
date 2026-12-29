/**
 * Errores con mensaje seguro para el usuario final (constitution: Seguridad de
 * Aplicaciones — "Errores seguros al usuario"). Los mensajes internos de
 * Supabase/Postgres NUNCA deben mostrarse crudos en la UI; se registran solo en
 * logs del servidor/consola de desarrollo y el usuario recibe un mensaje
 * comprensible.
 */

/** Error cuyo mensaje está escrito para el usuario final (validaciones en es-MX). */
export class UserFacingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UserFacingError";
  }
}

/**
 * Convierte cualquier error en un mensaje seguro para mostrar al usuario.
 * Solo los `UserFacingError` conservan su mensaje; el resto recibe el fallback.
 */
export function safeErrorMessage(err: unknown, fallback: string): string {
  return err instanceof UserFacingError ? err.message : fallback;
}
