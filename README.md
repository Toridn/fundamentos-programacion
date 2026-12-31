# Fundamentos de Programación

Manual educativo digital para aprender programación desde cero, con una ruta que comienza en el pensamiento lógico y continúa con PSeInt y Python. Proyecto en desarrollo.

## Lectura

El manual se consulta en [Fundamentos de Programación](https://toridn.github.io/fundamentos-programacion/).

También se puede abrir el archivo `index.html` en un navegador directamente. No requiere cuenta, conexión a un servicio de IA, servidor ni dependencias de JavaScript externas.

## Estructura del proyecto

- `src/`: contenido de cada capítulo (HTML editable).
- `extras/`: apartados complementarios no numerados, independientes de los capítulos.
- `template.html`: estructura, portada y navegación del manual.
- `assets/styles.css`: presentación, adaptación móvil, tema oscuro y estilos de impresión.
- `assets/app.js`: navegación, buscador, copia de código y simuladores.
- `build.py`: genera el `index.html` publicado a partir de la plantilla, los capítulos y los apartados complementarios, y versiona los recursos CSS y JavaScript según su contenido para evitar cargar versiones desactualizadas.
- `index.html`: libro digital listo para publicar, generado a partir de los archivos anteriores.

## Modificar el manual

1. Editar el capítulo correspondiente en `src/` o agregar uno nuevo.
2. Actualizar el índice de navegación y la portada en `template.html` si es necesario.
3. Si se incorpora un simulador, implementar su comportamiento en `assets/app.js`.
4. Ejecutar `python3 build.py` desde la raíz del repositorio.
5. Abrir `index.html`, comprobar la visualización y confirmar los cambios en Git.

Publicación recomendada: GitHub Pages desde la rama `main` y la carpeta `/ (root)`. El sitio no requiere compilación remota.

## Capítulos publicados

- Capítulo 1: Introducción a la programación.
- Capítulo 2: Algoritmos (simulador de promedio).
- Capítulo 3: Pensamiento computacional (simulador de descuentos).
- Capítulo 4: Metodología para la resolución de problemas (simulador de casos de prueba).
- Capítulo 5: Introducción a PSeInt (simulador de ejecución paso a paso).
- Capítulo 6: Datos, variables, constantes y tipos de datos (explorador de tipos y representación de valores).
- Capítulo 7: Declaración y asignación de variables (visualizador de memoria paso a paso).
- Capítulo 8: Entrada y salida de información (simulador interactivo de consola y lectura).
- Capítulo 9: Operadores aritméticos y expresiones (visualizador del orden de operaciones).
- Capítulo 10: Operadores relacionales y expresiones booleanas (explorador interactivo de comparaciones).
- Capítulo 11: Estructuras condicionales simples y dobles (simulador de recorridos alternativos).
- Capítulo 12: Estructuras condicionales anidadas (seguimiento interactivo de las decisiones paso a paso).
- Capítulo 13: Operadores lógicos y condiciones compuestas (explorador de tablas de verdad y comparador de agrupación lógica).
- Capítulo 14: Estructura de selección múltiple Segun (explorador interactivo de un menú de conversiones).
- Capítulo 15: Introducción a las estructuras repetitivas (seguimiento interactivo de iteraciones y comparación del control previo y posterior).
- Capítulo 16: Estructura repetitiva Para (simulador del recorrido y comparación interactiva de lecturas antes y dentro del ciclo).
- Capítulo 17: Estructura repetitiva Mientras (seguimiento de la condición y cambios de estado, ciclos infinitos y simulador de validación de datos).
- Capítulo 18: Estructura repetitiva Repetir (seguimiento del control posterior y comparación interactiva de validaciones con Mientras y Repetir).
- Capítulo 19: Contadores y acumuladores (seguimiento paso a paso de ambas variables y comparación de la inicialización antes y dentro del ciclo).
- Capítulo 20: Estructuras repetitivas anidadas (visualización de combinaciones y seguimiento de subtotales por grupo y total general).
- Capítulo 21: Menús repetitivos e integración de estructuras de control (simulador de una sesión y comparación de inicializaciones).
- Capítulo 22: Validación de datos, depuración y pruebas de algoritmos (laboratorio de casos de prueba y depurador de un contador).
- Capítulo 23: Introducción a Python (comparación interactiva de una secuencia en PSeInt y Python).
- Capítulo 24: Instalación, entorno de desarrollo y ejecución de programas (explorador interactivo de terminal e intérprete).
- Capítulo 25: Sintaxis, indentación, comentarios y convenciones (explorador interactivo de bloques y errores de indentación).
- Capítulo 26: Variables, asignación y tipos de datos (explorador de tipos y seguimiento interactivo de asignaciones y cambios de estado).
- Capítulo 27: Entrada y salida de información y conversión de datos (simulador de consola y explorador interactivo de conversiones).
- Capítulo 28: Operadores aritméticos y expresiones (explorador de división y agrupación, y visualizador paso a paso de la precedencia).
- Capítulo 29: Operadores relacionales y expresiones booleanas (laboratorio de comparaciones y límites, y seguimiento de una expresión booleana almacenada).
- Capítulo 30: Estructuras condicionales simples y dobles (if, else) (seguimiento de caminos de ejecución y comparación interactiva de una decisión doble frente a dos if independientes).
- Capítulo 31: Condicionales encadenadas y orden lógico (elif) (explorador de seis órdenes de evaluación y laboratorio de pruebas de intervalos y límites).
- Capítulo 32: Condicionales anidadas (laboratorio de pertenencia del else y seguimiento de los recorridos y del estado de una reserva).
- Capítulo 33: Operadores lógicos y condiciones compuestas (and, or, not) (laboratorio booleano con cortocircuito y comparador de agrupación).
- Capítulo 34: Estructura repetitiva for y uso de range() (explorador de progresiones enteras y seguimiento de decisiones y numeración dentro de un ciclo).
- Capítulo 35: Estructura repetitiva while (explorador de condiciones y cambios de estado, con límite de seguridad, y simulador de validación de opciones).
- Capítulo 36: Contadores y acumuladores (comparador de inicializaciones y seguimiento de conteo, suma y promedio de registros válidos).
- Capítulo 37: Ciclos anidados (seguimiento de recorridos fijos y variables y laboratorio de subtotales por grupo).
- Capítulo 38: Control del flujo de los ciclos (break y continue) (explorador del alcance de ambas instrucciones y simulador de progreso del while).
- Capítulo 39: Manejo de errores y excepciones (try, except, else y finally) (seguimiento de excepciones específicas y simulador de cierre de intentos).
- Capítulo 40: Validación de datos (explorador de conversión, intervalo y disponibilidad, y simulador de validación de solicitudes antes de modificar el estado).
- Capítulo 41: Menús repetitivos e integración de estructuras de control (simulador de una sesión de préstamo y comparador de inicializaciones).
- Capítulo 42: Cadenas de texto: índices, recorridos, métodos y manipulación (explorador de índices y cortes, y laboratorio de validación de códigos).
- Capítulo 43: Listas: creación, acceso y modificación (laboratorio de operaciones y comparador de referencias y copias).
- Capítulo 44: Recorrido, búsqueda y procesamiento de listas (seguimiento de búsquedas y análisis de registros válidos).
- Capítulo 45: Tuplas y conjuntos (laboratorio de tuplas y visualizador de operaciones y relaciones de conjuntos).
- Capítulo 46: Diccionarios (laboratorio de asociaciones y seguimiento de frecuencias por clave).
- Capítulo 47: Estructuras de datos anidadas y combinadas (explorador de rutas y seguimiento de actualizaciones de registros).
- Capítulo 48: Introducción a las funciones (seguimiento de la pila de llamadas y de llamadas independientes dentro de un ciclo).
- Capítulo 49: Parámetros, argumentos y valores de retorno (seguimiento de asociaciones y caminos de retorno).
- Capítulo 50: Ámbito de las variables (seguimiento de nombres locales y globales y de referencias a listas).
- Capítulo 51: Descomposición de problemas y programación modular (seguimiento de funciones colaborativas y sesión de reservas).
- Capítulo 52: Módulos, importaciones y biblioteca estándar (seguimiento de importaciones y explorador de funciones estándar).
- Capítulo 53: Lectura y escritura de archivos (laboratorio de modos y recorrido de registros de texto).
- Capítulo 54: Almacenamiento y recuperación de información con JSON (seguimiento de conversiones y catálogo persistente).
- Capítulo 55: Depuración y pruebas de programas en Python (seguimiento de errores de reserva y laboratorio de casos de prueba).
- Capítulo 56: Buenas prácticas, legibilidad y mantenibilidad del código (comparador de refactorización y laboratorio de cambios de reglas).
- Capítulo 57: Diseño y desarrollo de una solución integradora (arranque y recuperación, y sesión completa de catálogo persistente).

La ruta de 57 capítulos queda completa. El apartado independiente [Bibliografía y recursos de interés](https://toridn.github.io/fundamentos-programacion/#recursos) reúne fuentes oficiales, libros, tutoriales, herramientas y plataformas de práctica. No altera la numeración de los capítulos. Quedan pendientes el cuaderno de ejercicios y el solucionario.

## Acerca del proyecto

Iniciativa educativa personal, gratuita e independiente, impulsada por **David Azúa Ulloa**, responsable de su dirección pedagógica y desarrollo. El manual se elaboró con apoyo significativo de IA generativa (ChatGPT), incluida la creación y revisión de contenidos, ejemplos, recursos interactivos, código y documentación. Los materiales pueden contener errores o imprecisiones; se recomienda contrastarlos con la documentación oficial y comprobar los ejemplos.

[Acerca del proyecto](https://toridn.github.io/fundamentos-programacion/#acerca) · [Informar un error o sugerencia](https://github.com/Toridn/fundamentos-programacion/issues/new)

## Licencia

Los contenidos educativos originales del manual se ofrecen bajo **Creative Commons Atribución-NoComercial-CompartirIgual 4.0 Internacional (CC BY-NC-SA 4.0)**, únicamente en la medida en que el proyecto disponga de derechos para licenciarlos. Se permite compartir y adaptar esos contenidos con fines no comerciales, con atribución, enlace a la licencia, indicación de cambios y, al redistribuir adaptaciones, la misma licencia o una compatible admitida por sus términos.

- [Resumen de la licencia en español](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.es)
- [Texto legal en español](https://creativecommons.org/licenses/by-nc-sa/4.0/legalcode.es)
- [LICENSE](LICENSE): texto legal íntegro de CC BY-NC-SA 4.0.

**Alcance:** explicaciones, ejemplos, ejercicios, materiales y presentación didáctica originales, tanto en las fuentes como en la versión publicada. No incluye recursos de terceros, marcas, materiales sujetos a otras condiciones, ni la implementación técnica del sitio como software (HTML estructural, CSS, JavaScript y herramientas de compilación). La publicación del repositorio no concede una licencia de software adicional. Los derechos no concedidos expresamente quedan reservados cuando corresponda. Esto no restringe las ideas, conocimientos, expresiones no protegidas ni los desarrollos independientes, ni impide estudiar o ejecutar los ejemplos didácticos.

**Atribución sugerida:** *Fundamentos de Programación* (dirección pedagógica: David Azúa Ulloa), [manual en línea](https://toridn.github.io/fundamentos-programacion/), CC BY-NC-SA 4.0. Indicar cualquier modificación realizada.
