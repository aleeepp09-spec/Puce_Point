# PUCE-Point

Sistema web para la gestión de pedidos, almuerzos y reservas de mesas del bar de la PUCE.

## Tecnologías

- JavaScript
- Node.js
- Express
- PostgreSQL
- HTML, CSS y JavaScript
- JWT

## Instalación y ejecución

### Requisitos

- Node.js
- PostgreSQL 19
- pgAdmin 4
- Git

### 1. Clonar el repositorio

```bash
git clone https://github.com/aleeepp09-spec/PUCE_Point.git
cd PUCE-Point
```

### 2. Configurar la base de datos

El proyecto incluye un respaldo SQL ubicado en:

```text
database/puce_point.sql
```

Para instalar la base de datos en otra computadora:

1. Abrir pgAdmin 4.
2. Conectarse al servidor PostgreSQL.
3. Crear una base de datos llamada `puce_point`.
4. Abrir el Explorador de archivos y entrar en:

```text
C:\Program Files\PostgreSQL\19\bin
```

5. Escribir `cmd` en la barra de direcciones y presionar Enter.
6. Ejecutar el siguiente comando, reemplazando la ruta por la ubicación real del archivo SQL:

```cmd
psql.exe -h localhost -p 5432 -U postgres -d puce_point -f "RUTA_DEL_PROYECTO\database\puce_point.sql"
```

7. Ingresar la contraseña del usuario local de PostgreSQL.

Al finalizar, la base de datos tendrá las tablas, relaciones y ocho mesas iniciales del sistema.

### 3. Configurar las variables de entorno

Dentro de `starter-project`, crear un archivo `.env` tomando como referencia `.env.example`.

Configurar los datos de conexión:

```env
PORT=3000
DB_HOST=localhost
DB_PORT=5432
DB_NAME=puce_point
DB_USER=postgres
DB_PASSWORD=tu_contraseña
JWT_SECRET=tu_clave_secreta
```

Los valores deben ajustarse a la configuración local de PostgreSQL.

**Importante:** no subir el archivo `.env` a GitHub.

### 4. Instalar dependencias

Desde la carpeta `starter-project`, ejecutar:

```bash
npm ci
```

### 5. Crear el administrador

```bash
npm run admin:crear
```

### 6. Iniciar el proyecto

```bash
npm run dev
```

Abrir en el navegador:

```text
http://localhost:3000
```

## Arquitectura

El proyecto utiliza una arquitectura organizada por capas:

- **Presentation:** controladores y rutas de la API.
- **Application:** casos de uso y lógica de aplicación.
- **Domain:** entidades y reglas del negocio.
- **Persistence:** conexión y repositorios de PostgreSQL.

## Funcionalidades

- Registro e inicio de sesión de estudiantes.
- Autenticación mediante JWT.
- Consulta y gestión de almuerzos.
- Registro y consulta de pedidos.
- Actualización del estado de los pedidos.
- Consulta de mesas disponibles.
- Reserva de mesas.
- Administración de mesas y reservas.

## Endpoints principales

- **Autenticación (`/auth`):** registro de estudiantes e inicio de sesión.
- **Pedidos (`/pedidos`):** registro, consulta y actualización de pedidos.
- **Almuerzos (`/almuerzos`):** consulta, registro y actualización de almuerzos.
- **Mesas (`/mesas`):** consulta de mesas, disponibilidad y reservas.

Para consultar los métodos HTTP, parámetros y respuestas de cada endpoint, revisar la documentación OpenAPI en `starter-project/docs/openapi.yaml`.

## Base de datos

El sistema utiliza PostgreSQL y cuenta con las siguientes tablas:

- `usuarios`
- `mesas`
- `reservas_mesa`
- `almuerzos`
- `pedidos`
- `detalle_pedido`

La configuración inicial incluye ocho mesas:

- Mesas 1 a 4: capacidad para 4 personas.
- Mesas 5 a 8: capacidad para 6 personas.

Los usuarios, pedidos, reservas y almuerzos comienzan vacíos.

## Pruebas

Para ejecutar las pruebas automatizadas:

```bash
npm test
```

## Documentación

La documentación del proyecto se encuentra en:

```text
starter-project/docs/openapi.yaml
starter-project/docs/bitacora.md
```

## Interfaz web

El proyecto incluye una interfaz web desarrollada con HTML, CSS y JavaScript, conectada con la API.

---

