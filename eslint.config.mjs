import coreWebVitals from "eslint-config-next/core-web-vitals";
import typescript from "eslint-config-next/typescript";

const eslintConfig = [
  {
    ignores: [
      "node_modules/",
      "dist/",
      "build/",
      ".next/",
      "out/",
      "coverage/",
      "playwright-report/",
      "test-results/",
      "*.min.js",
    ],
  },
  ...coreWebVitals,
  ...typescript,
  {
    rules: {
      // Warnings documentados (constitution: se permiten warnings documentados):
      // - react-hooks/set-state-in-effect: el proyecto carga datos iniciales en
      //   useEffect (patrón previo a las reglas de React 19). La migración a los
      //   nuevos patrones (use()/React Query) es deuda técnica separada.
      // - @next/next/no-location-assign-relative-destination: AuthStatus usa
      //   recarga completa tras logout a propósito (limpia estado en memoria).
      "react-hooks/set-state-in-effect": "warn",
    },
  },
];

export default eslintConfig;
