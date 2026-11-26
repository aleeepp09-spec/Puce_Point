import { Router } from "express";
import { IniciarSesion } from "../application/iniciarSesion.js";
import { RegistrarEstudiante } from "../application/registrarEstudiante.js";

export function authController(usuarioRepository) {
  const router = Router();

  const iniciarSesion = new IniciarSesion(usuarioRepository);
  const registrarEstudiante = new RegistrarEstudiante(usuarioRepository);

  router.post("/registro-estudiante", async (req, res) => {
    try {
      const resultado = await registrarEstudiante.ejecutar(req.body);
      res.status(201).json(resultado);
    } catch (error) {
      const status = error.message.startsWith("Ya existe") ? 409 : 400;
      res.status(status).json({ error: error.message });
    }
  });

  router.post("/login", async (req, res) => {
    try {
      const { correo, password } = req.body;
      const resultado = await iniciarSesion.ejecutar(correo, password);
      res.status(200).json(resultado);
    } catch (error) {
      const status = error.message === "Credenciales incorrectas" ? 401 : 400;
      res.status(status).json({ error: error.message });
    }
  });

  return router;
}
