
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Conexión a la base de datos
import { pool } from "./persistence/connection.js";

// Repositorios
import { PostgresPedidoRepository } from "./persistence/pedidoRepository.js";
import { PostgresMesaRepository } from "./persistence/mesaRepository.js";
import { PostgresReservaRepository } from "./persistence/reservaRepository.js";
import { PostgresAlmuerzoRepository } from "./persistence/almuerzoRepository.js";
import { PostgresUsuarioRepository } from "./persistence/usuarioRepository.js";

// Controladores
import { pedidoController } from "./presentation/pedidoController.js";
import { mesaController } from "./presentation/mesaController.js";
import { almuerzoController } from "./presentation/almuerzoController.js";
import { authController } from "./presentation/authController.js";

const app = express();

// Middleware
app.use(express.json());

// Configuración de archivos estáticos
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(express.static(path.join(__dirname, "../frontend")));

// Crear repositorios
const pedidoRepository = new PostgresPedidoRepository(pool);
const mesaRepository = new PostgresMesaRepository(pool);
const reservaRepository = new PostgresReservaRepository(pool);
const almuerzoRepository = new PostgresAlmuerzoRepository(pool);
const usuarioRepository = new PostgresUsuarioRepository(pool);

// Registrar rutas de la API
app.use(
  "/pedidos",
  pedidoController(pedidoRepository, almuerzoRepository)
);

app.use("/mesas", mesaController(mesaRepository, reservaRepository));
app.use("/almuerzos", almuerzoController(almuerzoRepository));
app.use("/auth", authController(usuarioRepository));

// Comprobar funcionamiento de la API
app.get("/health", (req, res) => {
  res.status(200).json({
    estado: "OK",
    mensaje: "API funcionando correctamente"
  });
});

// Ruta principal: mostrar la interfaz web
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "../frontend/index.html"));
});

export default app;
