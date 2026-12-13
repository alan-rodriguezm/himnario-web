# Requerimiento: Sitio web Himnario Digital

## Objetivo

Crear un sitio web que funcione como himnario digital, permitiendo visualizar, buscar y navegar los himnos del catálogo.

## Requisito principal

Cargar el sitio con el recurso de himnario unificado `himnario.cho` (formato ChordPro) ruta chodpro/himnario.cho, que contiene los 269 himnos del catálogo (fuente única de verdad).

## Alcance

- El sitio debe cargar el contenido de `himnario.cho` al iniciar.
- Cada himno inicia con la directiva `{number: N}`.
- Debe ser posible navegar por número de himno, título y letras con acordes.
- No se permite lectura de JSON en runtime; el `.cho` es la fuente de verdad.

## Criterios de aceptación

- El sitio carga correctamente `himnario.cho`.
- Los 269 himnos están disponibles y ordenados por número.
- Cada himno muestra su número, título, letra y acordes.
- El sitio es funcional sin depender de un servidor de backend para el catálogo.
