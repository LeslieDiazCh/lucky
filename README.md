# La feria de Lucky

Juego web para practicar fracciones en 4.º y 5.º grado de primaria. Mientras el estudiante juega, el sistema identifica su nivel, le explica sus errores y le muestra al docente qué conviene reforzar.

Es la primera versión del segundo objetivo específico de la tesis «Sistema de gamificación para mejorar el bajo rendimiento en el aprendizaje de matemática en estudiantes de educación primaria» (FISI, UNMSM).

## Cómo funciona

1. El estudiante ingresa con el código de su aula y un apodo.
2. Resuelve 8 retos que evalúan 4 habilidades: representar, comparar, equivalencia y recta numérica, y calcular.
3. Si se equivoca, recibe una explicación y un segundo intento. Si falla los dos retos de una habilidad, recibe un apoyo visual.
4. El docente revisa en su panel los niveles del aula, las habilidades por reforzar y el detalle de cada estudiante.

El nivel se calcula solo con el primer intento de cada reto:

| Aciertos | Nivel |
|---|---|
| 0 a 3 | En inicio |
| 4 a 6 | En proceso |
| 7 a 8 | Esperado |

## Cómo ejecutarlo

Requiere [Node.js](https://nodejs.org) 22.18 o superior.

```
git clone https://github.com/LeslieDiazCh/lucky.git
cd lucky
npm ci
npm run build
npm start
```

Luego se abre http://localhost:4000. En Windows también se puede hacer doble clic en `iniciar.bat`.

Los accesos de demostración (usuario y clave del docente, y códigos de aula) están en la constante `DEMO` de `servidor/src/semilla.ts`. El estudiante y el docente deben abrirse en navegadores distintos, porque un ingreso reemplaza al otro.

No hace falta instalar una base de datos: se crea sola en la carpeta `datos/`. Para usar un servidor PostgreSQL propio, ver `.env.example`.

## Tecnologías

TypeScript, React, Node.js con Express y PostgreSQL (embebido con PGlite).

## Estructura

| Carpeta | Contenido |
|---|---|
| `nucleo/` | Retos, tipos de error y reglas del nivel |
| `servidor/` | API, sesiones y base de datos |
| `web/` | Pantallas del estudiante y del docente |
| `experimento/` | Simulación Monte Carlo del diagnóstico |
| `e2e/` | Recorridos completos en el navegador y prueba de carga |
| `docs/` | Resultados de las pruebas |

## Pruebas

| Comando | Qué comprueba |
|---|---|
| `npm test` | Reglas y API |
| `npm run e2e` | Partidas completas en Chrome |
| `npm run experimento` | Precisión del nivel asignado |

En la simulación, con 3000 estudiantes simulados y 500 repeticiones, el nivel asignado coincidió con el real en el 73 % de los casos (kappa de Cohen de 0,60).

## Estado

Los estudiantes que aparecen en el panel son simulados. Falta validar los retos con docentes de primaria y probar el sistema con estudiantes.

## Autora

Leslie Yadira Diaz Chambi
