# Añadir y reutilizar componentes de UI (shadcn/ui)

Guía del mecanismo **único** para incorporar componentes de interfaz. Cumple FR-006 y el contrato `specs/003-shadcn-ui-adoption/contracts/ui-components.md`.

## Regla general

Toda la UI se construye con primitivas de **shadcn/ui** en `components/ui/`. No crees botones, inputs o selects paralelos, y no añadas otra librería de UI sin justificación aprobada (ver `docs/ui-dependencies.md`).

## Añadir una primitiva nueva

1. Añádela con el CLI oficial (usa `components.json` del repo):
   ```bash
   npx shadcn@latest add <componente>
   ```
   Ejemplo: `npx shadcn@latest add dialog`.
2. El componente se genera y versiona en `components/ui/<componente>.tsx` (es tuyo: puedes ajustarlo).
3. Impórtalo con el alias `@/components/ui/<componente>`:
   ```tsx
   import { Button } from "@/components/ui/button";
   ```

## Reutilizar antes de duplicar

- ¿Ya existe la primitiva en `components/ui/`? Úsala. No crees una variante local.
- ¿Necesitas una variación visual? Usa `variant`/`size` o añade clases con `cn()` (`@/lib/utils`).
- ¿Necesitas un comportamiento nuevo? Extiende la primitiva existente en `components/ui/` en lugar de crear otra.

## Composición de clases

Usa `cn()` para combinar clases y permitir overrides:
```tsx
import { cn } from "@/lib/utils";

<Button className={cn("gap-1", className)}>…</Button>
```

## Accesibilidad (WCAG AA)

Todo componente debe: ser operables por teclado, mostrar foco visible, exponer nombre accesible y cumplir contraste AA. Ver `specs/003-shadcn-ui-adoption/contracts/ui-components.md` §3.

## Validación

Antes de dar por terminado un componente:
```bash
npm run lint
npm run typecheck
npm run test:a11y
```
