
export class RegistrarAlmuerzo {
  constructor(almuerzoRepository) {
    this.almuerzoRepository = almuerzoRepository;
  }

  async ejecutar(datos) {
    const {
      nombre,
      descripcion = "",
      precio,
      fechaDisponibilidad,
      disponible = true
    } = datos;

    if (!nombre?.trim()) {
      throw new Error("El nombre del almuerzo es obligatorio");
    }

    if (!Number.isFinite(Number(precio)) || Number(precio) < 0) {
      throw new Error("El precio no es válido");
    }

    if (!fechaDisponibilidad ||
        Number.isNaN(Date.parse(fechaDisponibilidad))) {
      throw new Error("La fecha de disponibilidad no es válida");
    }

    return await this.almuerzoRepository.crear({
      nombre: nombre.trim(),
      descripcion,
      precio: Number(precio),
      fechaDisponibilidad,
      disponible
    });
  }
}
