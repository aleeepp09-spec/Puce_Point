
import { Router } from "express";

import { RegistrarAlmuerzo } from "../application/registrarAlmuerzo.js";
import { ConsultarAlmuerzo } from "../application/consultarAlmuerzo.js";
import { ActualizarAlmuerzo } from "../application/actualizarAlmuerzo.js";

import { verificarToken, verificarRol } from "./verificarToken.js";

export function almuerzoController(almuerzoRepository) {
  const router = Router();

  const registrarAlmuerzo = new RegistrarAlmuerzo(almuerzoRepository);
  const consultarAlmuerzo = new ConsultarAlmuerzo(almuerzoRepository);
  const actualizarAlmuerzo = new ActualizarAlmuerzo(almuerzoRepository);

  // Registrar almuerzo
  router.post(
    "/",
    verificarToken,
    verificarRol("administrador"),
    async (req, res) => {
      try {
        const resultado = await registrarAlmuerzo.ejecutar(req.body);
        res.status(201).json(resultado);
      } catch (error) {
        res.status(400).json({ error: error.message });
      }
    }
  );

  // Consultar todos los almuerzos
  router.get("/", async (req, res) => {
    try {
      const resultado = await consultarAlmuerzo.obtenerTodos();
      res.status(200).json(resultado);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // Consultar un almuerzo
  router.get("/:id", async (req, res) => {
    try {
      const resultado = await consultarAlmuerzo.ejecutar(req.params.id);
      res.status(200).json(resultado);
    } catch (error) {
      const status = error.message === "No se encontró el almuerzo" ? 404 : 400;
      res.status(status).json({ error: error.message });
    }
  });

  // Actualizar almuerzo
  router.put(
    "/:id",
    verificarToken,
    verificarRol("administrador"),
    async (req, res) => {
      try {
        const resultado = await actualizarAlmuerzo.ejecutar(
          req.params.id,
          req.body
        );
        res.status(200).json(resultado);
      } catch (error) {
        const status = error.message === "No se encontró el almuerzo" ? 404 : 400;
        res.status(status).json({ error: error.message });
      }
    }
  );

  return router;
}
