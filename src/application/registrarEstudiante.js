import bcrypt from "bcryptjs";

const DOMINIO_ESTUDIANTIL = "@pucesm.edu.ec";

export class RegistrarEstudiante {
  constructor(usuarioRepository) {
    this.usuarioRepository = usuarioRepository;
  }

  async ejecutar({ nombre, correo, password }) {
    const nombreLimpio = String(nombre || "").trim();
    const correoLimpio = String(correo || "").trim().toLowerCase();

    if (!nombreLimpio || !correoLimpio || !password) {
      throw new Error("Nombre, correo institucional y contraseña son obligatorios");
    }

    if (nombreLimpio.length > 100) {
      throw new Error("El nombre no puede superar los 100 caracteres");
    }

    if (!/^[^\s@]+@pucesm\.edu\.ec$/.test(correoLimpio)) {
      throw new Error("Debes utilizar tu correo institucional terminado en @pucesm.edu.ec");
    }

    if (String(password).length < 8) {
      throw new Error("La contraseña debe tener al menos 8 caracteres");
    }

    const existente = await this.usuarioRepository.obtenerPorCorreo(correoLimpio);
    if (existente) {
      throw new Error("Ya existe una cuenta registrada con ese correo");
    }

    const passwordHash = await bcrypt.hash(password, 12);

    try {
      const usuario = await this.usuarioRepository.crear({
        nombre: nombreLimpio,
        correo: correoLimpio,
        password: passwordHash,
        rol: "estudiante"
      });

      return {
        mensaje: "Cuenta de estudiante creada correctamente. Ya puedes iniciar sesión.",
        usuario: {
          id: usuario.id,
          nombre: usuario.nombre,
          correo: usuario.correo,
          rol: usuario.rol
        }
      };
    } catch (error) {
      if (error.code === "23505") {
        throw new Error("Ya existe una cuenta registrada con ese correo");
      }
      throw error;
    }
  }
}
