export class ReservaMesa {
  constructor({
    id,
    mesaId,
    nombreReservante,
    cantidadPersonas,
    fechaInicio,
    fechaFin,
    estado = "pendiente"
  }) {
    this.id = id;
    this.mesaId = mesaId;
    this.nombreReservante = nombreReservante;
    this.cantidadPersonas = cantidadPersonas;
    this.fechaInicio = fechaInicio;
    this.fechaFin = fechaFin;
    this.canal = "digital";
    this.estado = estado;
  }
}
