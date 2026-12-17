# Especificación: Mejora de vistas y navegación

## Objetivo

Simplificar la navegación y separar claramente las vistas públicas de las de administración, con una UI minimalista e intuitiva para gestionar himnos y repertorios.

## Contexto actual

- Menú superior: `Himnos` (`/`) y `Repertorios` (`/repertorios`) + estado de sesión.
- El catálogo se muestra en `/` y el panel de administración de himnos (`HymnAdminPanel`) se renderiza en la misma vista.
- Repertorios: listado público en `/repertorios`; crear/editar/eliminar disponibles para admin dentro del flujo actual.

Problema: mezcla de vista pública y administración; acciones de admin poco separadas; navegación no expresa la tarea (“ver” vs “administrar”).

## Hallazgos de investigación (buenas prácticas)

Resumen de patrones recomendados para admin UI minimalista/intuitiva:

- **Pocos ítems de nivel superior (3–4)**: para pocas funciones, un menú horizontal superior deja más espacio al contenido; side nav conviene cuando hay muchas secciones. (Envy Design, Admin side navigation)
- **Agrupar por tarea/flujo, no por esquema de BD**: etiquetas claras, 1–2 palabras cuando sea posible, consistentes con el título de página. Profundidad máxima 2–3 niveles. (Backpack for Laravel; JVDS Navigation IA)
- **Mostrar solo lo que el rol puede usar**: ocultar acciones no permitidas (o deshabilitar con razón) para reducir errores/carga cognitiva. (Designify Admin Panel Design)
- **Estado actual visible**: marcar ubicación activa con más de un indicador (no solo color), texto + `aria-current`. (Envy Design)
- **Listas + acciones por fila**: acciones comunes visibles; acciones raras/destructivas en menú separado; eliminar siempre con confirmación y nombre del elemento. (Envy Design Admin lists; Agriculture DS CRUD table)
- **Edición sin perder contexto**: para editar registros, usar página/drawer/form dedicado; evitar edición inline compleja en tablas. Drawer conserva contexto de lista; página completa solo para tareas largas/multi-paso. (Agriculture DS; Marigold Table Records; UX StackExchange)
- **Tabs solo para pocas agrupaciones claras**: útiles para alternar modos/vistas relacionadas (p. ej. Crear/Editar) cuando no se necesita comparar contenido entre tabs. Etiquetas cortas y predecibles. (NN/g Tabs)
- **Estados claros**: loading, vacío, error y éxito con mensaje específico; acciones destructivas con confirmación.

## Propuesta de navegación (menú)

Menú principal (3 opciones), minimalista y basado en tarea:

| Opción | Ruta | Visibilidad | Propósito |
|---|---|---|---|
| Himnario | `/` | Público (incluye no logueados) | Ver/buscar todos los himnos. |
| Repertorios | `/repertorios` | Público (incluye no logueados) | Ver repertorios (lista y detalle). Los admins además pueden crear/editar/eliminar desde esta sección. |
| Administrar himnos | `/admin/himnos` | Solo admin | CRUD de himnos (crear, editar, eliminar). |

Notas:
- Usuarios no logueados/no admin **siempre** pueden ver `Himnario` y `Repertorios` (solo lectura).
- `Administrar himnos` solo aparece cuando la sesión es admin; para no-admin no se muestra.
- Las acciones de administración de repertorios (nuevo/editar/eliminar) se muestran solo a admin dentro de `/repertorios` (misma entrada pública, controles por rol). Esto evita duplicar menú y mantiene 3 ítems.
- En móvil, el mismo menú se colapsa en botón de menú (hamburguesa) o se mantiene como fila simple si cabe; botones con área táctil >= 44px.
- Ítem activo con estilo visible + `aria-current="page"`.

## Propuesta de vistas

### 1) Himnario (`/`) — pública
- Lista/búsqueda de los 269 himnos (por número/título).
- Selección y visualización de himno (letra/acordes, transposición existente).
- Sin controles de administración.
- Accesible sin iniciar sesión.
- Estados: cargando, error, sin resultados.

### 2) Repertorios (`/repertorios`) — pública (lectura) + admin (gestión)
- Accesible sin iniciar sesión para ver lista y detalle de repertorios.
- Vista de lista: nombre evento, fecha; filtros/búsqueda simple.
- Detalle: himnos en orden; referencia rota muestra “Himno faltante”.
- Controles admin (solo sesión admin):
  - `Nuevo repertorio`.
  - `Editar` en detalle/lista.
  - `Eliminar` con confirmación explícita.
- Formulario de repertorio (admin): nombre evento, fecha, selector de himnos con orden (subir/bajar/quitar), mínimo 1 himno.
- Estados: cargando, vacío, error, éxito.

### 3) Administrar himnos (`/admin/himnos`) — admin
- Acceso protegido por sesión + rol admin; no-admin/no logueado ve mensaje de acceso restringido (sin filtrar acciones).
- Estructura recomendada (minimalista):
  - **Tabs**: `Crear` | `Editar` | `Eliminar`.
  - `Crear`: formulario (número, título, tonalidad, letra/acordes).
  - `Editar`: seleccionar himno desde lista/buscador + formulario precargado + Guardar/Cancelar.
  - `Eliminar`: lista/buscador + botón Eliminar por fila + confirmación explícita.
- Feedback: mensaje de éxito/error; refrescar lista tras mutación.
- Validaciones: número único, título requerido.

## Reglas UX/UI

- Mobile-first, responsive, WCAG AA.
- Acceso público de lectura: Himnario y Repertorios visibles sin login.
- Etiquetas en español, lenguaje de usuario (“Guardar”, “Eliminar”, “Cancelar”).
- Un solo CTA primario por vista/formulario.
- Confirmación antes de eliminar (himno/repertorio).
- No exponer acciones admin a usuarios no autenticados/no admin.
- Mantener consistencia visual con Tailwind + shadcn/ui existentes.
- Sin navegación profunda: máximo 2 niveles (lista -> editar/detalle).

## Criterios de aceptación

- [ ] Usuario no logueado puede ver Himnario (`/`) y Repertorios (`/repertorios`) en solo lectura.
- [ ] El menú muestra Himnario y Repertorios para todos; Administrar himnos solo para admin.
- [ ] Himnario permite ver/buscar todos los himnos sin controles admin.
- [ ] Repertorios permite ver lista/detalle a todos; crear/editar/eliminar solo a admin.
- [ ] Administrar himnos permite CRUD completo solo a admin.
- [ ] Eliminar himno/repertorio pide confirmación.
- [ ] Estados vacío/cargando/error visibles en cada vista.
- [ ] Navegación usable en móvil y teclado; ítem activo accesible.

## Fuera de alcance

- Gestión de roles/permisos desde UI (provisión admin sigue manual en Supabase).
- Cambios de modelo de datos.
- Búsqueda avanzada/full-text server-side.

## Referencias (investigación web)

- Envy Design — Admin side navigation (estructura, 3-4 items vs sidebar, estado activo, 2 niveles): https://envydesign.jp/patterns/en/admin-sidenav/
- Envy Design — Admin lists / row actions / bulk actions: https://envydesign.jp/patterns/en/parts/admin-list/
- Envy Design — Saved views (tabs/filtros guardados): https://envydesign.jp/patterns/en/admin-saved-views/
- Backpack for Laravel — Admin panel best practices (IA por flujo, naming, max 2-3 niveles): https://backpackforlaravel.com/articles/basics/admin-panel-best-practices
- Designify — Admin panel design (sidebar por tarea, role-aware actions, list/edit): https://designify.design/blog/admin-panel-design
- JVDS — Navigation design for complex admin systems (tarea/objeto, jerarquía): https://jiedastudio.com/en/share/ui-design/admin-navigation-information-architecture
- NN/g — Tabs, Used Right (pocas agrupaciones, etiquetas claras): https://www.nngroup.com/articles/tabs-used-right/
- Agriculture Design System — CRUD data tables (edit/delete con confirmación, no inline complejo): https://design-system.agriculture.gov.au/patterns/crud-data-tables
- Marigold UI — Table record management (inline para 1 campo, drawer default, full page casos complejos): https://www.marigold-ui.io/patterns/user-input/table-record-management
- UX StackExchange — Edit controls list same page or new page (criterios master-detail): https://ux.stackexchange.com/questions/75680/edit-controls-for-list-same-page-or-new-page
