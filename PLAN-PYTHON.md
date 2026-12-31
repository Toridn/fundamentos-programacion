# Plan de continuidad · Parte III: Python

## Propósito del libro

Este manual educativo público en español es un material de estudio autónomo y progresivo, no un programa de una asignatura, institución, evaluación o nivel particular. La lógica de resolución de problemas es el objetivo de aprendizaje; PSeInt y Python son medios para desarrollarla. Python será el lenguaje de implementación central, preparando al estudiante para transferir sus aprendizajes a otros lenguajes.

La Parte I (capítulos 1–4), la Parte II (capítulos 5–22, PSeInt) y los capítulos 23–57 de la Parte III están incorporados a main. **La ruta conceptual acordada de 57 capítulos está completa.** El apartado independiente de bibliografía y recursos de interés está preparado e incorporado a esta entrega; quedan pendientes el cuaderno de ejercicios y el solucionario por separado, así como la revisión final y mejoras complementarias. Confirmar siempre el estado del repositorio antes de continuar.

## Ruta acordada para Python

### Bloque 1. Introducción y fundamentos
23. Introducción a Python.
24. Instalación, entorno de desarrollo y ejecución de programas.
25. Sintaxis, indentación, comentarios y convenciones.
26. Variables, asignación y tipos de datos.
27. Entrada y salida de información y conversión de datos.
28. Operadores aritméticos y expresiones.
29. Operadores relacionales y expresiones booleanas.

### Bloque 2. Estructuras de decisión
30. Estructuras condicionales simples y dobles (if, else).
31. Condicionales encadenadas y orden lógico (elif).
32. Condicionales anidadas.
33. Operadores lógicos y condiciones compuestas (and, or, not).

### Bloque 3. Estructuras repetitivas e integración lógica
34. Estructura repetitiva for y uso de range().
35. Estructura repetitiva while.
36. Contadores y acumuladores.
37. Ciclos anidados.
38. Control del flujo de los ciclos: break y continue.
39. Manejo de errores y excepciones: try, except, else y finally.
40. Validación de datos.
41. Menús repetitivos e integración de estructuras de control.

### Bloque 4. Cadenas de texto y estructuras de datos
42. Cadenas de texto: índices, recorridos, métodos y manipulación.
43. Listas: creación, acceso y modificación.
44. Recorrido, búsqueda y procesamiento de listas.
45. Tuplas y conjuntos.
46. Diccionarios.
47. Estructuras de datos anidadas y combinadas.

### Bloque 5. Funciones y programación modular
48. Introducción a las funciones.
49. Parámetros, argumentos y valores de retorno.
50. Ámbito de las variables.
51. Descomposición de problemas y programación modular.
52. Módulos, importaciones y biblioteca estándar.

### Bloque 6. Persistencia, calidad e integración
53. Lectura y escritura de archivos.
54. Almacenamiento y recuperación de información con JSON.
55. Depuración y pruebas de programas en Python.
56. Buenas prácticas, legibilidad y mantenibilidad del código.
57. Diseño y desarrollo de una solución integradora.

Los títulos y el orden se han acordado como ruta de aprendizaje. Si al desarrollar un tema surge una mejora sustancial en la secuencia, presentar la propuesta al propietario antes de modificarla. La guía llega a la programación estructurada y modular; POO, bases de datos, interfaces gráficas, desarrollo web, frameworks y programación avanzada quedan fuera de este manual.

## Criterios pedagógicos y editoriales

- Enseñar una lógica transferible: comprensión del enunciado, entradas/procesos/salidas, reglas y restricciones, descomposición, diseño, implementación, seguimiento y pruebas. Python es el medio, no el objetivo exclusivo.
- Aprovechar conocimientos de PSeInt sin reproducir mecánicamente esa parte. Explicar las diferencias semánticas de Python (por ejemplo, range, indentación, tipado, entrada de texto) cuando corresponda.
- Priorizar el orden de aprendizaje y no introducir contenidos avanzados como requisitos de ejemplos tempranos. Si se usa una función incorporada indispensable, explicar su efecto sin adelantar su implementación. Las funciones definidas por el usuario y las importaciones se desarrollan formalmente en los capítulos previstos; random o math son ejemplos de módulos, no temas aislados adelantados.
- Desarrollar teoría clara, explicaciones completas, ejemplos puntuales resueltos para comprender conceptos, tablas de seguimiento y síntesis. Comenzar con print sencillo y añadir recursos de formato cuando el aprendizaje lo justifique.
- Enfatizar lectura de código, razonamiento de condiciones, evolución de variables, casos límite y casos inválidos. Distinguir validación lógica, validación de tipo y excepciones.
- No añadir colecciones de ejercicios ni actividades de evaluación dentro del manual: se preparará un anexo de ejercicios y solucionario por separado.
- No segmentar por niveles del estudiante. Una única ruta progresiva permite avanzar al propio ritmo.
- Ejemplos independientes de un curso o evaluación concreta. Evitar introducir contenidos solo porque alguna vez fueron enseñados como extras de una clase.
- Mantener el formato y estilo de los capítulos existentes. Todo recurso interactivo debe estar identificado visiblemente con “Recurso interactivo” antes de la explicación, ofrecer instrucciones claras y ser funcional; explicar si simula la lógica o ejecuta realmente el lenguaje.
- Conservar la impresión por capítulo (incluido guardar como PDF), navegación, búsqueda, accesibilidad, versión móvil, tema claro/oscuro y copia de código.
- Se puede estudiar la ejecución real de Python en el navegador para esta parte, sin imponerla si compromete el acceso público, el rendimiento o la sencillez. Si se incorpora una dependencia externa o un entorno de ejecución, evaluar su alcance, rendimiento, seguridad, disponibilidad sin cuenta y compatibilidad antes de elegirlo. No confundir una simulación JavaScript con una ejecución de Python.

## Bibliografía y recursos al cierre del manual

Al finalizar la Parte III se ha incorporado una sección de bibliografía y enlaces de interés: documentación oficial, libros, páginas y recursos de aprendizaje de Python. Seleccionar materiales pertinentes a la ruta del manual, priorizar recursos accesibles y en español cuando sea posible, identificar el idioma y verificar la vigencia y disponibilidad de los enlaces. Incluir enlaces específicos dentro de los capítulos únicamente cuando sean pertinentes para comprender o aplicar el contenido; no añadir una sección de recursos de forma rutinaria. Los recursos oficiales ya incorporados pueden conservarse como referencia inmediata. La sección vive en `extras/recursos.html`, con identificador `recursos`, y se integra en la plantilla desde el marcador EXTRAS. Es una vista independiente con acceso desde la portada, índice lateral, búsqueda y cierre del capítulo 57, e impresión con las URL bibliográficas visibles. Los enlaces y metadatos se revisaron el 30 de diciembre de 2026. No es un nuevo capítulo que altere la numeración acordada.

## Licencia y revisión final

El propietario ha confirmado la licencia **CC BY-NC-SA 4.0** para las contribuciones educativas originales sobre las que el proyecto tenga derechos suficientes. Se reconoce a David Azúa Ulloa como impulsor y responsable de la dirección pedagógica y desarrollo, y se declara el uso significativo de IA generativa. No se concede una licencia de software separada para la implementación técnica; los recursos externos y derechos de terceros quedan excluidos. El manual es una iniciativa independiente y gratuita, sin referencias institucionales. El archivo `LICENSE` contiene el texto legal íntegro y el README delimita su alcance. La vista `extras/acerca.html` reúne propósito, transparencia, aviso sobre posibles errores, licencia y canal de correcciones por GitHub Issues; el pie del sitio contiene atribución y licencia, también al imprimir. Conservar estas condiciones al añadir contenidos y comprobar que las nuevas contribuciones puedan licenciarse. Revisar también el cuaderno de ejercicios, solucionario y presentación final.

## Flujo de trabajo técnico

Repositorio: https://github.com/Toridn/fundamentos-programacion
Sitio público: https://toridn.github.io/fundamentos-programacion/
Publicación: GitHub Pages desde main, raíz.

1. Revisar siempre la rama main y el estado actual del repositorio antes de editar; no confiar en una copia local antigua.
2. Leer README.md y los capítulos anteriores pertinentes para mantener continuidad. Los archivos fuente de los capítulos están en src/, la estructura e índice en template.html, los simuladores en assets/app.js y los estilos en assets/styles.css.
3. Crear dos capítulos consecutivos por entrega, salvo que el propietario indique otra cantidad o la complejidad aconseje una entrega individual. Mantener la profundidad, calidad y comprobaciones de cada capítulo. Conservar la numeración continua y enlaces anterior/siguiente, agregarlos al índice lateral, portada y README y actualizar el enlace siguiente del capítulo anterior.
4. Generar index.html con python3 build.py, no editarlo manualmente. La compilación versiona los recursos CSS y JS por contenido.
5. Comprobar la sintaxis de los scripts, identificadores únicos, enlaces internos y referencias de accesibilidad; validar los casos de los simuladores. Para los ejemplos Python, ejecutar pruebas con un intérprete Python cuando sea posible y declarar cualquier limitación.
6. El propietario autoriza expresamente publicar directamente en main cada capítulo que solicite desarrollar, tras completar las comprobaciones; no es necesario pedir una aprobación adicional ni abrir una solicitud de incorporación por cada capítulo si la integración directa está permitida. Publicar de forma coherente y sin sobrescribir cambios concurrentes. Comprobar la acción de Pages y, cuando sea posible, verificar los recursos del sitio publicado. No declarar una publicación o verificación sin confirmación. Si las herramientas bloquean una publicación, informar al propietario y respetar sus mecanismos de autorización.
7. Después de publicar, confirmar brevemente el estado y facilitar el enlace directo al capítulo. No elaborar resúmenes rutinarios: el propietario revisa el contenido directamente en la página. Informar solo las limitaciones, incidencias o decisiones sustanciales que deba conocer.

Este documento conserva las decisiones acordadas e indica cómo continuar desde cualquier conversación vinculada al proyecto.
