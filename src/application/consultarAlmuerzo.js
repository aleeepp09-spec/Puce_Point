
export class ConsultarAlmuerzo {
  constructor(almuerzoRepository) {
    this.almuerzoRepository = almuerzoRepository;
  }

  async obtenerTodos() {
    return await this.almuerzoRepository.obtenerTodos();
  }

  async ejecutar(id) {
    const almuerzoId = Number(id);

    if (!Number.isInteger(almuerzoId) || almuerzoId <= 0) {
      throw new Error("El ID del almuerzo no es válido");
    }

    const almuerzo = await this.almuerzoRepository.obtenerPorId(almuerzoId);

    if (!almuerzo) {
      throw new Error("No se encontró el almuerzo");
    }

    return almuerzo;
  }
}
