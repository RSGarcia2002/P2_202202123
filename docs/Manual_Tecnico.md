# Manual Técnico (mínimo)
- Node + Express como API: `POST /interpretar` recibe `{ codigo }`.
- Parser generado con Jison desde `parser/simplicode.jison`.
- AST a DOT en `src/ast-to-dot.js` y ejecución en `src/runtime/interpreter.js`.
- Tabla de símbolos plana en `Environment.snapshot()`.
