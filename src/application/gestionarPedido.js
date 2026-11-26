
export class GestionarPedido {
  constructor(pedidoRepository) {
    this.pedidoRepository = pedidoRepository;
  }

  async actualizarEstado(id, nuevoEstado) {
    const pedidoId = Number(id);

    // Validar ID
    if (!Number.isInteger(pedidoId) || pedidoId <= 0) {
      throw new Error("El ID del pedido no es válido");
    }

    // Validar estado
    const estadosValidos = [
      "pendiente",
      "preparando",
      "listo",
      "entregado",
      "cancelado"
    ];

    if (!estadosValidos.includes(nuevoEstado)) {
      throw new Error("El estado del pedido no es válido");
    }

    // Buscar pedido
    const pedido = await this.pedidoRepository.obtenerPorId(pedidoId);

    if (!pedido) {
      throw new Error("No se encontró el pedido");
    }

    // Definir transiciones permitidas
    const transicionesPermitidas = {
      pendiente: ["preparando", "cancelado"],
      preparando: ["listo", "cancelado"],
      listo: ["entregado"],
      entregado: [],
      cancelado: []
    };

    const siguientesEstados = transicionesPermitidas[pedido.estado];

    // Validar transición
    if (!siguientesEstados.includes(nuevoEstado)) {
      throw new Error(
        `No se puede cambiar el pedido de ${pedido.estado} a ${nuevoEstado}`
      );
    }

    // Actualizar en la base de datos
    return await this.pedidoRepository.actualizarEstado(
      pedidoId,
      nuevoEstado
    );
  }
}
