# DashBox - Sistema de Gestión de Envíos B2B2C

Sistema web de gestión de logística de paquetería y transporte a nivel nacional para la empresa ficticia DashBox. Proyecto de la asignatura Aplicación de Técnicas de Ingeniería de Software (UNIVO), desarrollado con metodología RUP.

**Versión final:** [v1.0.0]

## Descripción

DashBox permite a empresas clientes registrar y dar seguimiento a sus envíos, a los gerentes asignar envíos pendientes a transportistas, y a los transportistas actualizar el estado de sus entregas.

### Roles
- **Administrador:** gestiona empresas, contratos y usuarios internos.
- **Gerente:** consulta envíos pendientes, asigna transportistas y gestiona vehículos.
- **Empresa:** administra destinatarios y envíos propios.
- **Transportista:** consulta sus envíos asignados y los marca como "En camino".

### Funcionalidades implementadas
- Inicio de sesión con permisos por rol
- Registro de empresas clientes (HU-2)
- Visualización y creación de contratos
- Gestión de destinatarios: crear, editar, listar y eliminar (HU-7)
- Gestión de envíos de la empresa (HU-8)
- Consulta de envíos pendientes por el gerente (HU-13)
- Asignación de envío a transportista con validación de zona y disponibilidad (HU-15)
- Vista de envíos asignados al transportista y marcado "En camino" (HU-16) [confirmar]

### Fuera de alcance (v1)
Portal para destinatarios, GPS en tiempo real, app móvil, pasarelas de pago, integraciones externas y notificaciones por WhatsApp/SMS.

## Tecnologías

- **Backend:** Laravel [versión] (PHP [versión])
- **Frontend:** React con Inertia.js, Tailwind CSS y shadcn/ui
- **Base de datos:** PostgreSQL
- **Control de versiones:** Git y GitHub

## Arquitectura

Monolito Laravel + Inertia organizado en capas:
`Controller → Request (validación) → Service (lógica de negocio) → Model (Eloquent)`


### Usuarios de prueba
| Rol | Correo | Contraseña |
|-----|--------|------------|
| Administrador | [correo] | [contraseña] |
| Gerente | [correo] | [contraseña] |

## Pruebas

```bash
php artisan test
```

## Estructura del repositorio

```
app/            Controladores, Requests, Services y Models
database/       Migraciones
resources/js/   Páginas y componentes React (Inertia)

```

## Flujo de trabajo

- Ramas: `main` (estable), `dev` (integración) [y `feature/*`]
- Cada historia de usuario se registra como Issue y se integra mediante Pull Request.
- Detalle en la carpeta `docs/`.

## Equipo

- Jiménez Arias, Marilyn Michelle
- Miranda Mejía, Miguel de Jesús
- Rajo Reyes, Merlyn Nicole
- Rivas Avalos, Gustavo Emanuel

Docente: Ing. Karla Cecilia Cruz de González
