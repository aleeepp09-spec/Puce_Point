
import { test } from 'vitest';
import assert from 'node:assert/strict';

import { RegistrarPedido } from '../src/application/registrarPedido.js';
import { ConsultarMesas } from '../src/application/consultarMesas.js';
import { ReservarMesa } from '../src/application/reservarMesa.js';
import { PostgresReservaRepository } from '../src/persistence/reservaRepository.js';

// Datos de prueba
const almuerzo = {
  id: 1,
  nombre: 'Almuerzo del día',
  precio: 3.50,
  disponible: true
};

const mesa = {
  id: 1,
  numero: 1,
  capacidad: 4,
  activa: true
};

const fecha = new Date(Date.now() + 7 * 86400000)
  .toISOString()
  .slice(0, 10);

const reserva = {
  mesaId: 1,
  nombreReservante: 'Estudiante de prueba',
  cantidadPersonas: 4,
  fechaReserva: fecha,
  horaInicio: '10:00',
  horaFin: '12:00'
};

// QA-01: Registrar pedidos
test('QA-01: registra un pedido digital y rechaza datos inválidos', async () => {
  let pedidoGuardado = null;

  const pedidoRepository = {
    crearConDetalles: async (pedido) => {
      pedidoGuardado = {
        id: 1,
        ...pedido
      };

      return pedidoGuardado;
    }
  };

  const almuerzoRepository = {
    obtenerPorId: async (id) => {
      return id === 1 ? almuerzo : null;
    }
  };

  const registrarPedido = new RegistrarPedido(
    pedidoRepository,
    almuerzoRepository
  );

  // Caso exitoso
  const resultado = await registrarPedido.ejecutar({
    clienteNombre: 'Estudiante de prueba',
    tipoPedido: 'digital',
    detalles: [
      {
        almuerzoId: 1,
        cantidad: 2
      }
    ]
  });

  assert.equal(resultado.id, 1);
  assert.equal(resultado.tipoPedido, 'digital');
  assert.equal(resultado.detalles[0].cantidad, 2);
  assert.ok(pedidoGuardado);

  // Caso inválido
  await assert.rejects(
    registrarPedido.ejecutar({
      clienteNombre: '',
      tipoPedido: 'digital',
      detalles: [
        {
          almuerzoId: 1,
          cantidad: 1
        }
      ]
    }),
    /nombre del cliente es obligatorio/
  );
});

// QA-02: Consultar disponibilidad de mesas
test('QA-02: consulta mesas disponibles y rechaza horarios inválidos', async () => {
  const mesaRepository = {
    obtenerTodas: async () => [
      { id: 1, numero: 1, capacidad: 4, activa: true },
      { id: 2, numero: 2, capacidad: 6, activa: true },
      { id: 3, numero: 3, capacidad: 4, activa: false }
    ]
  };

  const reservaRepository = {
    obtenerTodas: async () => [
      {
        mesaId: 1,
        fechaInicio: `${fecha}T10:00:00`,
        fechaFin: `${fecha}T12:00:00`,
        estado: 'confirmada'
      }
    ]
  };

  const consultarMesas = new ConsultarMesas(
    mesaRepository,
    reservaRepository
  );

  // Caso exitoso
  const disponibles = await consultarMesas.consultarDisponibilidad(
    `${fecha}T10:00:00`,
    `${fecha}T12:00:00`,
    4
  );

  assert.equal(disponibles.length, 1);
  assert.equal(disponibles[0].id, 2);

  // Caso inválido
  await assert.rejects(
    consultarMesas.consultarDisponibilidad(
      `${fecha}T12:00:00`,
      `${fecha}T10:00:00`,
      4
    ),
    /rango de fechas no es válido/
  );
});

// QA-03: Evitar reservas duplicadas
test('QA-03: rechaza una reserva cuando la mesa ya está reservada', async () => {
  const consultasEjecutadas = [];

  const cliente = {
    query: async (sql, parametros) => {
      consultasEjecutadas.push({
        sql,
        parametros
      });

      if (sql.includes('SELECT id FROM mesas')) {
        return { rows: [{ id: 1 }] };
      }

      if (sql.includes('SELECT id') && sql.includes('reservas_mesa')) {
        return { rows: [{ id: 10 }] };
      }

      return { rows: [] };
    },

    release: () => {}
  };

  const pool = {
    connect: async () => cliente
  };

  const repository = new PostgresReservaRepository(pool);

  // Caso de error: ya existe una reserva
  await assert.rejects(
    repository.crear({
      mesaId: 1,
      nombreReservante: 'Estudiante 1',
      cantidadPersonas: 4,
      fechaInicio: `${fecha}T10:00:00`,
      fechaFin: `${fecha}T12:00:00`,
      canal: 'digital',
      estado: 'pendiente'
    }),
    /mesa ya está reservada en ese horario/
  );

  // Comprueba el bloqueo de la mesa
  const bloqueo = consultasEjecutadas.find(
    consulta => consulta.sql.includes('FOR UPDATE')
  );

  assert.ok(bloqueo);

  // Comprueba la búsqueda de conflictos
  const conflicto = consultasEjecutadas.find(
    consulta =>
      consulta.sql.includes('reservas_mesa') &&
      consulta.sql.includes('fecha_inicio')
  );

  assert.ok(conflicto);

  // Comprueba que se canceló la transacción
  assert.ok(
    consultasEjecutadas.some(
      consulta => consulta.sql === 'ROLLBACK'
    )
  );

  // Comprueba que no se insertó otra reserva
  assert.equal(
    consultasEjecutadas.some(
      consulta => consulta.sql.includes('INSERT INTO reservas_mesa')
    ),
    false
  );
});

// QA-04: Respetar la capacidad de las mesas
test('QA-04: permite reservar dentro de la capacidad y rechaza superarla', async () => {
  let reservaGuardada = null;

  const mesaRepository = {
    obtenerPorId: async (id) => {
      return id === 1 ? mesa : null;
    }
  };

  const reservaRepository = {
    crear: async (datos) => {
      reservaGuardada = datos;

      return {
        id: 1,
        ...datos
      };
    }
  };

  const reservarMesa = new ReservarMesa(
    mesaRepository,
    reservaRepository
  );

  // Caso exitoso
  const resultado = await reservarMesa.ejecutar(reserva);

  assert.equal(resultado.mesaId, 1);
  assert.equal(resultado.cantidadPersonas, 4);
  assert.equal(resultado.estado, 'pendiente');
  assert.ok(reservaGuardada);

  // Caso inválido
  await assert.rejects(
    reservarMesa.ejecutar({
      ...reserva,
      cantidadPersonas: 5
    }),
    /supera la capacidad de la mesa/
  );
});
