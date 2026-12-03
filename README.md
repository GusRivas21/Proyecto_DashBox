# DashBox

DashBox es un sistema web para administrar operaciones de transporte y entrega. Permite gestionar envíos y su asignación, consultar el trabajo de los transportistas, registrar entregas y devoluciones, y administrar la información relacionada con empresas, contratos, destinatarios y vehículos. También incluye funciones de reportes, auditoría, autenticación y permisos.

La aplicación está desarrollada con Laravel y React, conectados mediante Inertia. El despliegue del sistema se realiza en Render y utiliza PostgreSQL como base de datos.

## Funcionalidades principales

- Administración de empresas, contratos, destinatarios, vehículos y transportistas.
- Registro, asignación y seguimiento de envíos.
- Gestión de envíos de emergencia y devoluciones.
- Registro de entregas y consulta del historial del transportista.
- Reportes y exportación de información.
- Autenticación, permisos por rol y registro de auditoría.

## Tecnologías

| Área | Tecnología |
| --- | --- |
| Backend | PHP 8.2 o superior y Laravel 12 |
| Interfaz | React 19, Inertia.js 2 y TypeScript |
| Estilos | Tailwind CSS 4 |
| Compilación de recursos | Vite 6 |
| Base de datos del despliegue | PostgreSQL |
| Plataforma de despliegue | Render |

## Requisitos

- PHP 8.2 o superior, con las extensiones requeridas por Laravel y el controlador `pdo_pgsql` habilitado.
- Composer.
- Node.js y pnpm.
- PostgreSQL accesible desde el equipo donde se ejecuta la aplicación.

## Ejecución local

1. Clona el repositorio y entra en la carpeta del proyecto.

   ```bash
   git clone <URL_DEL_REPOSITORIO>
   cd Proyecto_DashBox
   ```

2. Instala las dependencias de PHP y JavaScript.

   ```bash
   composer install
   pnpm install
   ```

3. Copia `.env.example` a `.env` y configura la conexión a PostgreSQL. En PowerShell puedes usar `Copy-Item .env.example .env`; en macOS o Linux, `cp .env.example .env`.

   ```dotenv
   APP_NAME=DashBox
   APP_ENV=local
   APP_DEBUG=true
   APP_URL=http://localhost:8000

   DB_CONNECTION=pgsql
   DB_HOST=127.0.0.1
   DB_PORT=5432
   DB_DATABASE=dashbox
   DB_USERNAME=postgres
   DB_PASSWORD=tu_clave_local
   ```

   Antes de continuar, crea la base de datos `dashbox` en tu servidor PostgreSQL. Ajusta el host, usuario, contraseña y nombre de base de datos según tu instalación.

4. Genera la clave de la aplicación y ejecuta las migraciones.

   ```bash
   php artisan key:generate
   php artisan migrate
   ```

5. Inicia el servidor de desarrollo, el proceso de cola y Vite con el comando configurado en Composer o el de su preferencia.

   ```bash
   "composer run dev" "pnpm run dev"
   ```

   Abre [http://127.0.0.1:8000] en el navegador. Para detener los procesos, presiona `Ctrl+C` en la terminal.

### Ejecución por procesos separados

Si prefieres iniciar cada proceso en una terminal distinta:

```bash
php artisan serve
php artisan queue:listen --tries=1
pnpm dev
```

## Compilar para despliegue

Vite genera los recursos de producción con:

```bash
pnpm build
```

En Render, configura las variables de entorno de Laravel y PostgreSQL con los valores proporcionados por el servicio. No publiques credenciales ni claves en el repositorio. Después de instalar las dependencias, compila los recursos y ejecuta las migraciones como parte del proceso de despliegue.

## Base de datos y archivos

La configuración de conexión de Laravel admite PostgreSQL mediante `DB_CONNECTION=pgsql`. El archivo `.env.example` del repositorio usa SQLite como valor inicial local; para ejecutar este proyecto con PostgreSQL, cambia la conexión y define las variables `DB_*` indicadas arriba. En Render, usa las credenciales de PostgreSQL del entorno desplegado.

El proyecto incluye manejo de archivos asociados con entregas. El medio de almacenamiento local o persistente debe configurarse de acuerdo con el entorno donde se ejecute la aplicación.
