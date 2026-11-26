
import { Almuerzo } from "../domain/almuerzo.js";

export class PostgresAlmuerzoRepository {
  constructor(pool) {
    this.pool = pool;
  }

  async crear(almuerzo) {
    const consulta = `
      INSERT INTO almuerzos (
        nombre,
        descripcion,
        precio,
        fecha_disponibilidad,
        disponible
      )
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `;

    const resultado = await this.pool.query(consulta, [
      almuerzo.nombre,
      almuerzo.descripcion,
      almuerzo.precio,
      almuerzo.fechaDisponibilidad,
      almuerzo.disponible
    ]);

    const fila = resultado.rows[0];

    return new Almuerzo({
      id: fila.id,
      nombre: fila.nombre,
      descripcion: fila.descripcion,
      precio: fila.precio,
      fechaDisponibilidad: fila.fecha_disponibilidad,
      disponible: fila.disponible
    });
  }

  async obtenerTodos() {
    const consulta = `
      SELECT *
      FROM almuerzos
      ORDER BY fecha_disponibilidad, nombre
    `;

    const resultado = await this.pool.query(consulta);

    return resultado.rows.map(fila => new Almuerzo({
      id: fila.id,
      nombre: fila.nombre,
      descripcion: fila.descripcion,
      precio: fila.precio,
      fechaDisponibilidad: fila.fecha_disponibilidad,
      disponible: fila.disponible
    }));
  }

  async obtenerPorId(id) {
    const consulta = `
      SELECT *
      FROM almuerzos
      WHERE id = $1
    `;

    const resultado = await this.pool.query(consulta, [id]);

    if (resultado.rows.length === 0) return null;

    const fila = resultado.rows[0];

    return new Almuerzo({
      id: fila.id,
      nombre: fila.nombre,
      descripcion: fila.descripcion,
      precio: fila.precio,
      fechaDisponibilidad: fila.fecha_disponibilidad,
      disponible: fila.disponible
    });
  }

  async actualizar(id, almuerzo) {
    const consulta = `
      UPDATE almuerzos
      SET nombre = $1,
          descripcion = $2,
          precio = $3,
          fecha_disponibilidad = $4,
          disponible = $5
      WHERE id = $6
      RETURNING *
    `;

    const resultado = await this.pool.query(consulta, [
      almuerzo.nombre,
      almuerzo.descripcion,
      almuerzo.precio,
      almuerzo.fechaDisponibilidad,
      almuerzo.disponible,
      id
    ]);

    if (resultado.rows.length === 0) return null;

    const fila = resultado.rows[0];

    return new Almuerzo({
      id: fila.id,
      nombre: fila.nombre,
      descripcion: fila.descripcion,
      precio: fila.precio,
      fechaDisponibilidad: fila.fecha_disponibilidad,
      disponible: fila.disponible
    });
  }
}
