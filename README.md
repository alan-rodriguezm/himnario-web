# Himnario Digital

Sitio web que funciona como himnario digital: carga el archivo ChordPro `himnario.cho` (269 himnos) como **fuente única de verdad** y permite visualizar, buscar y navegar los himnos por número y por título, **sin backend**.

## Características

- Carga y parseo del archivo `himnario.cho` (formato ChordPro) en el cliente.
- Muestra número, título, tono, letra y acordes alineados de cada himno.
- Navegación por número (1–269) con selector y botones anterior/siguiente.
- Búsqueda por título (insensible a mayúsculas y acentos).
- Manejo de errores: archivo inválido y número de himno inválido (resaltado + "Reportar problema").
- Interfaz responsive (mobile-first) y accesible (WCAG AA: landmarks, `aria`, foco visible, contraste).
- Exportación estática: se ejecuta sin servidor de aplicación.

## Stack

- **Next.js 14+ (App Router)** con export estático (`output: "export"`).
- **TypeScript estricto** (`strict`, `noImplicitAny`, `strictNullChecks`, `exactOptionalPropertyTypes`).
- **React 18**.
- **Tailwind CSS 3.4+**.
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
| `npm run build`     | Compila y genera el sitio estático en `out/`                       |
| `npm run preview`   | Sirve el resultado estático de `out/`                              |
| `npm run start`     | Inicia Next.js en modo producción (tras `build`)                  |
| `npm run typecheck` | Verificación de tipos (`tsc --noEmit`)                             |
| `npm run lint`      | ESLint (`next lint`)                                               |
| `npm test`          | Test de humo del parser sobre el `.cho` real (269 himnos)          |

## Estructura del proyecto

```text
app/
├── layout.tsx        # Layout raíz (metadata, header/footer, lang="es")
├── page.tsx          # Página principal (renderiza HymnApp)
└── globals.css       # Directivas de Tailwind

components/
├── HymnApp.tsx       # Orquestador cliente: carga .cho y estado
├── HymnDisplay.tsx   # Render de himno (número, título, letras, acordes)
├── HymnNavigator.tsx # Navegación por número
└── HymnSearch.tsx    # Búsqueda por título

lib/
├── parser.ts         # Parser ChordPro en TypeScript
└── types.ts          # Tipos Hymn / Catalog / Segment

public/chodpro/
└── himnario.cho      # Fuente única de verdad (269 himnos)

scripts/
└── smoke-test.ts     # Test de humo del parser
```

## Fuente de datos

El catálogo se sirve desde `public/chodpro/himnario.cho` y se parsea en el navegador. Cada himno inicia con la directiva `{number: N}` e incluye `{title: ...}`, `{key: ...}` y bloques `{start_of_chorus}` / `{end_of_chorus}`. Los acordes se escriben en su propia línea, encima de la línea de letra.

No se usa JSON ni base de datos en tiempo de ejecución.

## Despliegue

El sitio se exporta como estático en `out/`:

```bash
npm run build
```

Puede desplegarse en **Vercel** o en cualquier hosting estático (el directorio de salida es `out/`). No requiere backend ni variables de entorno.

## Accesibilidad

- Estructura semántica con `header`, `main`, `footer` y jerarquía de encabezados.
- Enlace "Saltar al contenido" y etiquetas `aria` en controles de navegación y búsqueda.
- Regiones con `role="status"` / `role="alert"` para estados y errores.
- Foco visible y contraste de color orientado a WCAG AA.

## Documentación

La especificación, plan, tareas y modelo de datos del proyecto están en:

- `specs/001-himnario-digital/spec.md`
- `specs/001-himnario-digital/plan.md`
- `specs/001-himnario-digital/tasks.md`
- `specs/001-himnario-digital/data-model.md`
- `specs/001-himnario-digital/quickstart.md`
