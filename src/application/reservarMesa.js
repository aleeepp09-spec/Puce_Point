import { ReservaMesa } from "../domain/reservaMesa.js";

export class ReservarMesa {
  constructor(mesaRepository, reservaRepository) {
    this.mesaRepository = mesaRepository;
    this.reservaRepository = reservaRepository;
  }

  async ejecutar(datosReserva) {
    const mesaId = Number(datosReserva.mesaId);
    const cantidadPersonas = Number(datosReserva.cantidadPersonas);
    const nombreReservante = String(datosReserva.nombreReservante || "").trim();

    if (!Number.isInteger(mesaId) || mesaId <= 0) {
      throw new Error("Selecciona una mesa válida");
    }

    if (!nombreReservante) {
      throw new Error("El nombre de quien reserva es obligatorio");
    }

    if (!Number.isInteger(cantidadPersonas) || cantidadPersonas <= 0) {
      throw new Error("La cantidad de personas debe ser un número entero mayor que cero");
    }

    const mesa = await this.mesaRepository.obtenerPorId(mesaId);

    if (!mesa || !mesa.activa) {
      throw new Error("La mesa no existe o no está activa");
    }

    if (cantidadPersonas > Number(mesa.capacidad)) {
      throw new Error("La cantidad de personas supera la capacidad de la mesa");
    }

    const { fechaReserva, horaInicio, horaFin } = datosReserva;

    if (
      typeof fechaReserva !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(fechaReserva) ||
      typeof horaInicio !== "string" ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(horaInicio) ||
      typeof horaFin !== "string" ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(horaFin)
    ) {
      throw new Error("Selecciona una fecha y un horario válidos");
    }

    const fechaInicio = `${fechaReserva}T${horaInicio}:00`;
    const fechaFin = `${fechaReserva}T${horaFin}:00`;
    const inicio = new Date(fechaInicio);
    const fin = new Date(fechaFin);

    if (
      Number.isNaN(inicio.getTime()) ||
      Number.isNaN(fin.getTime()) ||
      fin <= inicio
    ) {
      throw new Error("La hora de finalización debe ser posterior a la hora de inicio");
    }

    const reserva = new ReservaMesa({
      mesaId,
      nombreReservante,
      cantidadPersonas,
      fechaInicio,
      fechaFin,
      estado: "pendiente"
    });

    return await this.reservaRepository.crear(reserva);
  }
}
