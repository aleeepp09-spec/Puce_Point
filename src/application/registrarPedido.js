export class RegistrarPedido {
  constructor(pedidoRepository, almuerzoRepository) {
    this.pedidoRepository = pedidoRepository;
    this.almuerzoRepository = almuerzoRepository;
  }

  async ejecutar(datosPedido) {
    if (!datosPedido.clienteNombre?.trim()) {
      throw new Error("El nombre del cliente es obligatorio");
    }

    if (!["digital", "presencial"].includes(datosPedido.tipoPedido)) {
      throw new Error("El tipo de pedido no es válido");
    }

    if (
      !Array.isArray(datosPedido.detalles) ||
      datosPedido.detalles.length === 0
    ) {
      throw new Error("El pedido debe contener al menos un almuerzo");
    }

    const almuerzosUnicos = new Set(
      datosPedido.detalles.map(detalle => Number(detalle.almuerzoId))
    );

    if (almuerzosUnicos.size !== datosPedido.detalles.length) {
      throw new Error("No debes repetir almuerzos en el pedido");
    }

    const detallesValidados = [];

    for (const detalle of datosPedido.detalles) {
      const almuerzoId = Number(detalle.almuerzoId);
      const cantidad = Number(detalle.cantidad);

      if (!Number.isInteger(almuerzoId) || almuerzoId <= 0) {
        throw new Error("El ID del almuerzo no es válido");
      }

      if (!Number.isInteger(cantidad) || cantidad <= 0) {
        throw new Error("La cantidad debe ser un número entero positivo");
      }

      const almuerzo =
        await this.almuerzoRepository.obtenerPorId(almuerzoId);

      if (!almuerzo) {
        throw new Error(`No existe el almuerzo con ID ${almuerzoId}`);
      }

      if (!almuerzo.disponible) {
        throw new Error(`El almuerzo ${almuerzo.nombre} no está disponible`);
      }

      detallesValidados.push({
        almuerzoId: almuerzo.id,
        cantidad,
        precioUnitario: Number(almuerzo.precio)
      });
    }

    const pedido = {
      clienteNombre: datosPedido.clienteNombre.trim(),
      tipoPedido: datosPedido.tipoPedido,
      detalles: detallesValidados
    };

    return await this.pedidoRepository.crearConDetalles(pedido);
  }
}
