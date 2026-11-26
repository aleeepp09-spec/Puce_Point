
export class ActualizarAlmuerzo {
  constructor(almuerzoRepository) {
    this.almuerzoRepository = almuerzoRepository;
  }

  async ejecutar(id, datos) {
    const almuerzoId = Number(id);

    if (!Number.isInteger(almuerzoId) || almuerzoId <= 0) {
      throw new Error("El ID del almuerzo no es válido");
    }

    const almuerzoExistente =
      await this.almuerzoRepository.obtenerPorId(almuerzoId);

    if (!almuerzoExistente) {
      throw new Error("No se encontró el almuerzo");
    }

    const nombre = datos.nombre ?? almuerzoExistente.nombre;
    const descripcion = datos.descripcion ?? almuerzoExistente.descripcion;
    const precio = datos.precio ?? almuerzoExistente.precio;
    const fechaDisponibilidad =
      datos.fechaDisponibilidad ?? almuerzoExistente.fechaDisponibilidad;
    const disponible = datos.disponible ?? almuerzoExistente.disponible;

    if (!nombre.trim()) {
      throw new Error("El nombre del almuerzo es obligatorio");
    }

    if (!Number.isFinite(Number(precio)) || Number(precio) < 0) {
      throw new Error("El precio no es válido");
    }

    if (
      !fechaDisponibilidad ||
      Number.isNaN(Date.parse(fechaDisponibilidad))
    ) {
      throw new Error("La fecha de disponibilidad no es válida");
    }

    return await this.almuerzoRepository.actualizar(almuerzoId, {
      nombre: nombre.trim(),
      descripcion,
      precio: Number(precio),
      fechaDisponibilidad,
      disponible
    });
  }
}
