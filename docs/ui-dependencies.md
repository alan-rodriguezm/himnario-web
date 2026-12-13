# Dependencias de UI — política de justificación

Documento de control para FR-007 / US3: evitar librerías de UI alternativas que dupliquen el sistema aprobado.

## Inventario aprobado (stack shadcn/ui)

| Dependencia | Rol | Origen |
|-------------|-----|--------|
| `@radix-ui/react-*` (slot, select, …) | Primitivas accesibles del sistema | shadcn/ui |
| `class-variance-authority` | Variantes de componentes | shadcn/ui |
| `clsx`, `tailwind-merge` | Composición de clases (`cn`) | shadcn/ui |
| `tailwindcss-animate` | Animaciones del sistema | shadcn/ui |
| `lucide-react` | Iconos del sistema | shadcn/ui |
| `tailwindcss` | Estilos utilitarios | base del proyecto |

Herramientas de prueba (no son librerías de UI): `@playwright/test`, `@axe-core/playwright`.

## Regla

- **No** se pueden introducir librerías de UI adicionales (MUI, Chakra, Ant, Bootstrap, etc.) que dupliquen funcionalidad del sistema shadcn.
- Si se necesita una librería externa de UI, debe registrarse aquí con: nombre, motivo, alternativas evaluadas y aprobación de al menos un mantenedor, **antes** de su adopción.
- Configuración/tokens: un solo punto de verdad en `tailwind.config.ts` + `app/globals.css`.

## Registro de excepciones

| Dependencia | Motivo | Alternativas evaluadas | Aprobado por | Fecha |
|-------------|--------|------------------------|--------------|-------|
| _(ninguna)_ | — | — | — | — |

## Auditoría

En cada PR que toque `package.json`:
```bash
npm audit
git diff package.json
```
Confirmar que toda dependencia de UI está en el inventario o justificada arriba.
