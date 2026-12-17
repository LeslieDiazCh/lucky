/** Error esperado, con el código HTTP y un mensaje que se puede mostrar. */
export class Falla extends Error {
  estado: number;
  constructor(estado: number, mensaje: string) { super(mensaje); this.estado = estado; }
}
