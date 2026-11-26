import { Router } from "express";
import { ReservarMesa } from "../application/reservarMesa.js";
import { ConsultarMesas } from "../application/consultarMesas.js";
import { verificarToken, verificarRol } from "./verificarToken.js";

export function mesaController(mesaRepository, reservaRepository) {
  const router = Router();

  const reservarMesa = new ReservarMesa(
    mesaRepository,
    reservaRepository
  );

  const consultarMesas = new ConsultarMesas(
    mesaRepository,
    reservaRepository
  );

  const soloAdministrador = [
    verificarToken,
    verificarRol("admin", "administrador")
  ];

  // El administrador puede consultar el inventario completo de mesas.
  router.get("/", ...soloAdministrador, async (req, res) => {
    try {
      const mesas = await mesaRepository.obtenerTodas();
      res.status(200).json(mesas);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // El administrador ve todas las mesas y el estado de su próxima reserva.
  router.get("/ocupadas", ...soloAdministrador, async (req, res) => {
    try {
      const mesas = await reservaRepository.obtenerOcupadasAhora();
      const totalMesas = mesas.length;
      const totalReservadas = mesas.filter((mesa) => mesa.reserva_id !== null).length;

      res.status(200).json({
        totalMesas,
        totalReservadas,
        totalNoReservadas: totalMesas - totalReservadas,
        datos: mesas
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // Registrar una reserva: solo estudiantes con sesión iniciada.
  router.post(
    "/reservas",
    verificarToken,
    verificarRol("estudiante"),
    async (req, res) => {
      try {
        const reserva = await reservarMesa.ejecutar({
          ...req.body,
          nombreReservante: req.usuario.nombre || req.body.nombreReservante
        });

        res.status(201).json({
          mensaje: "Reserva registrada correctamente",
          datos: reserva
        });
      } catch (error) {
        res.status(400).json({ error: error.message });
      }
    }
  );

  // El historial completo de reservas es exclusivo del administrador.
  router.get("/reservas", ...soloAdministrador, async (req, res) => {
    try {
      const reservas = await reservaRepository.obtenerTodas();
      res.status(200).json(reservas);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // Los estudiantes consultan únicamente mesas disponibles para su horario.
  router.get("/disponibles", verificarToken, verificarRol("estudiante"), async (req, res) => {
    try {
      const { fechaInicio, fechaFin, cantidadPersonas } = req.query;

      const mesas = await consultarMesas.consultarDisponibilidad(
        fechaInicio,
        fechaFin,
        cantidadPersonas
      );

      res.status(200).json({
        mensaje: "Mesas disponibles consultadas correctamente",
        datos: mesas
      });
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  });

  return router;
}
