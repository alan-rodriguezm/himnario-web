# Himnario Digital

Sitio web que funciona como himnario digital: carga el archivo ChordPro `himnario.cho` (269 himnos) como **fuente única de verdad** y permite visualizar, buscar y navegar los himnos por número y por título, **sin backend**.

## Características

- Carga y parseo del archivo `himnario.cho` (formato ChordPro) en el cliente.
- Muestra número, título, tono, letra y acordes alineados de cada himno.
- Navegación por número (1–269) con selector y botones anterior/siguiente.
- Búsqueda por título o número (título insensible a mayúsculas y acentos).
- Transposición de tonalidad por semitonos con botones subir/bajar y "Restablecer", conservando la alineación de los acordes.
- Manejo de errores: archivo inválido y número de himno inválido (resaltado + "Reportar problema").
- Interfaz responsive (mobile-first) y accesible (WCAG AA: landmarks, `aria`, foco visible, contraste).
- Capa backend con Route Handlers (administración de usuarios y otorgamiento de privilegios), con secretos exclusivamente en el servidor.

## Stack

- **Next.js 14+ (App Router)** desplegado como servidor en Vercel (sin `output: "export"`; habilita Route Handlers).
- **TypeScript estricto** (`strict`, `noImplicitAny`, `strictNullChecks`, `exactOptionalPropertyTypes`).
- **React 18**.
- **Tailwind CSS 3.4+**.
- **shadcn/ui** (componentes Radix UI + Tailwind, `class-variance-authority`) como sistema de componentes, con iconos `lucide-react`.
- Parser ChordPro propio en TypeScript (sin dependencia externa).

## Requisitos

- Node.js 22+ (recomendado; el test usa la ejecución nativa de TypeScript de Node).
- npm.

## Instalación

```bash
npm install
```

## Scripts

| Comando             | Descripción                                                        |
|---------------------|--------------------------------------------------------------------|
| `npm run dev`       | Servidor de desarrollo en http://localhost:3000                    |
| `npm run build`     | Compila la aplicación (páginas estáticas + Route Handlers dinámicos) |
| `npm run start`     | Inicia Next.js en modo producción (tras `build`)                  |
| `npm run typecheck` | Verificación de tipos (`tsc --noEmit`)                             |
| `npm run lint`      | ESLint (`next lint`)                                               |
| `npm run test:a11y` | Pruebas de accesibilidad con Playwright + axe (WCAG AA)            |
| `npm test`          | Test de humo del parser + pruebas de transposición sobre el `.cho` real |

## Estructura del proyecto

```text
app/
├── layout.tsx        # Layout raíz (metadata, header/footer, lang="es")
├── page.tsx          # Página principal (renderiza HymnApp)
└── globals.css       # Directivas de Tailwind

components/
├── HymnApp.tsx           # Orquestador cliente: carga .cho y estado
├── HymnDisplay.tsx       # Render de himno (número, título, letras, acordes)
├── HymnNavigator.tsx     # Navegación por número
├── HymnSearch.tsx        # Búsqueda por título
├── TransposeControls.tsx # Botones de tonalidad (subir/bajar/restablecer)
└── ui/                   # Primitivas shadcn/ui (button, input, select, card, badge, alert)

lib/
├── parser.ts         # Parser ChordPro en TypeScript (acordes con columna)
├── transpose.ts      # Transposición de notas, acordes y claves
├── types.ts          # Tipos Hymn / Catalog / Segment / PositionedChord
└── utils.ts          # cn() (clsx + tailwind-merge)

tests/a11y/           # Pruebas de accesibilidad (Playwright + axe)

public/chodpro/
└── himnario.cho      # Fuente única de verdad (269 himnos)

scripts/
├── smoke-test.ts     # Test de humo del parser
└── transpose-test.ts # Pruebas unitarias de transposición

components.json       # Configuración del CLI de shadcn/ui
playwright.config.ts  # Configuración de pruebas de accesibilidad
```

## Fuente de datos

El catálogo se sirve desde `public/chodpro/himnario.cho` y se parsea en el navegador. Cada himno inicia con la directiva `{number: N}` e incluye `{title: ...}`, `{key: ...}` y bloques `{start_of_chorus}` / `{end_of_chorus}`. Los acordes se escriben en su propia línea, encima de la línea de letra.

No se usa JSON ni base de datos en tiempo de ejecución.

## Transposición de tonalidad

Cada himno muestra su tonalidad inicial (tomada de `{key: ...}`). Los controles permiten:

- **Subir / Bajar** la tonalidad un semitono por acción.
- **Restablecer** la tonalidad original en un solo paso (deshabilitado cuando ya estás en el original).
- Rango **sin límite**: el cifrado cicla por las 12 notas; tras 12 pasos el cifrado coincide con el original.
- La ortografía conserva la preferencia del acorde original (bemoles si los tenía; si no, sostenidos).
- Los acordes mantienen su calidad/sufijo (menor, séptima, sus4, bajo alterno, etc.) y su **alineación** sobre la letra.
- La transposición es por himno y se reinicia al navegar; si un himno no declara tonalidad, se muestra `Desconocida` con el desplazamiento aplicado.
- Controles accesibles: iconos de flecha decorativos con nombre accesible y foco visible.

## Variables de entorno

Crea `.env.local` (nunca se sube a git) con:

```bash
NEXT_PUBLIC_SUPABASE_URL=https/<ref>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<clave publicable>
SUPABASE_SERVICE_ROLE_KEY=<clave service_role>   # SOLO servidor
```

`SUPABASE_SERVICE_ROLE_KEY` se usa únicamente en Route Handlers del servidor (gestión de usuarios, `lib/supabase/admin.ts`) y **nunca** debe exponerse al navegador ni registrarse en logs. En Vercel se agrega con:

```bash
vercel env add SUPABASE_SERVICE_ROLE_KEY
```

Elige el entorno correspondiente (development/preview/production) y verifica que la clave no aparezca en código cliente.

## Despliegue

El proyecto ya no se exporta como estático (`output: "export"` retirado): los Route Handlers de `/api/admin/**` exigen un servidor de aplicación. El despliegue objetivo es **Vercel (serverless)**:

1. Configura las variables de entorno en Vercel (`vercel env add`, ver arriba).
2. Despliega con `vercel` (o conecta el repositorio); `npm run build` se ejecuta automáticamente.

`npm run preview` (servir `out/`) ya no aplica tras el cambio a serverless.

## Accesibilidad

- Estructura semántica con `header`, `main`, `footer` y jerarquía de encabezados.
- Enlace "Saltar al contenido" y etiquetas `aria` en controles de navegación y búsqueda.
- Regiones con `role="status"` / `role="alert"` para estados y errores.
- Foco visible y contraste de color orientado a WCAG AA.
- Verificación **automatizada** con Playwright + axe (`npm run test:a11y`) y revisión manual de teclado/lector documentada en `specs/003-shadcn-ui-adoption/checklists/a11y-manual-review.md`.

## Sistema de componentes (shadcn/ui)

La UI se construye con primitivas de **shadcn/ui** versionadas en `components/ui/`. Para añadir o reutilizar componentes sigue `docs/adding-ui-components.md`. El contrato de uso y accesibilidad está en `specs/003-shadcn-ui-adoption/contracts/ui-components.md`.

## Dependencias de UI

No se permiten librerías de UI alternativas sin justificación aprobada. El inventario aprobado y el proceso están en `docs/ui-dependencies.md`.

## Documentación

La especificación, plan, tareas y modelo de datos del proyecto están en:

- `specs/001-himnario-digital/spec.md`
- `specs/001-himnario-digital/plan.md`
- `specs/001-himnario-digital/tasks.md`
- `specs/001-himnario-digital/data-model.md`
- `specs/001-himnario-digital/quickstart.md`
- `specs/002-transpose-hymn-key/spec.md`
- `specs/002-transpose-hymn-key/plan.md`
- `specs/002-transpose-hymn-key/data-model.md`
- `specs/002-transpose-hymn-key/quickstart.md`
- `specs/003-shadcn-ui-adoption/spec.md`
- `specs/003-shadcn-ui-adoption/plan.md`
- `specs/003-shadcn-ui-adoption/contracts/ui-components.md`
- `docs/adding-ui-components.md`
- `docs/ui-dependencies.md`
