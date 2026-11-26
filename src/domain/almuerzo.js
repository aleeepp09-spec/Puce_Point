export class Almuerzo {
  constructor({
    id,
    nombre,
    descripcion = "",
    precio,
    fechaDisponibilidad,
    disponible = true
  }) {
    this.id = id;
    this.nombre = nombre;
    this.descripcion = descripcion;
    this.precio = Number(precio);
    this.fechaDisponibilidad = fechaDisponibilidad;
    this.disponible = disponible;
  }
}