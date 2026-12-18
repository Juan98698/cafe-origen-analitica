# Bitácora del Proyecto: Café Origen Analítica

Registro de decisiones de arquitectura, diseño, calidad de datos y análisis del sistema de ventas.

---

## Diccionario de datos

A continuación se describe cada una de las propiedades presentes en el conjunto de datos de ventas (`src/datos.js`):

| Propiedad | Tipo de Dato | Significado / Descripción | Ejemplo |
| :--- | :--- | :--- | :--- |
| `id` | `number` (Entero positivo) | Identificador único numérico de la transacción o registro de venta. | `1` |
| `fecha` | `string` (Formato ISO `AAAA-MM-DD`) | Fecha en la cual se llevó a cabo la transacción comercial. | `"2026-09-01"` |
| `cliente` | `string` (Alfanumérico) | Código identificador único del cliente que realizó la compra. | `"C01"` |
| `producto` | `string` (Texto descriptivo) | Nombre y presentación del producto comercializado (café de especialidad con gramaje o accesorios de preparación). | `"Origen Huila 500 g"` |
| `ciudad` | `string` (Texto) | Ciudad de Colombia donde se registró o despachó la venta. | `"Medellín"` |
| `cantidad` | `number` (Entero) | Número de unidades adquiridas del producto en la transacción. | `2` |
| `precio` | `number` (Numérico) | Precio unitario de venta del producto expresado en pesos colombianos (COP). | `42000` |

---

## Casos borde detectados

Durante la inspección del conjunto de datos se identificaron los siguientes problemas de calidad de datos:

### 1. Inconsistencia de formato en Ciudades (Capitalización / Mayúsculas y Minúsculas)
* **Problema:** En el registro con `id: 5`, la ciudad está registrada en minúsculas (`"medellín"`), a diferencia de los registros `id: 1`, `id: 4` e `id: 11` donde aparece capitalizada (`"Medellín"`).
* **Impacto:** En JavaScript la comparación de strings distingue entre mayúsculas y minúsculas (`"Medellín" !== "medellín"`). Si se agrupan o totalizan las ventas por ciudad, Medellín se contabilizaría erróneamente como dos ciudades diferentes, sesgando los análisis regionales.
* **Decisión:** Implementar una normalización previa al procesamiento y agregación de datos, estandarizando el texto (por ejemplo, convirtiendo a formato capitalizado o aplicando `.trim().toLowerCase()` para comparaciones uniformes).

### 2. Cantidades no válidas (Transacciones con cantidad cero)
* **Problema:** En el registro con `id: 8`, la propiedad `cantidad` tiene un valor de `0` (`producto: "Origen Huila 500 g"`, `precio: 42000`).
* **Impacto:** Una venta con cantidad cero no representa un intercambio comercial efectivo ni genera ingresos reales ($0 \times 42000 = 0$). Además, distorsiona métricas operativas como el volumen de productos vendidos, el promedio de unidades por pedido y los promedios de ventas.
* **Decisión:** Excluir o filtrar los registros con `cantidad <= 0` al calcular métricas financieras y operativas (ingresos totales, unidades vendidas, ticket promedio). Estos registros se clasificarán como transacciones no concretadas, canceladas o errores de captura.

### 3. Calidad en Clientes (Clientes inactivos vs. recurrentes)
* **Problema:** El cliente `"C06"` figura únicamente en el registro `id: 8`, cuya cantidad vendida fue `0`. A su vez, existen clientes recurrentes (`"C01"`, `"C02"`, `"C03"`) y clientes de una sola compra.
* **Impacto:** Si se incluye a `"C06"` en el conteo de clientes compradores activos, se infla la base real de clientes efectivos del negocio. Además, si se analiza la frecuencia de compra sin validar transacciones efectivas, las métricas de retención y valor de vida del cliente (LTV) resultan inexactas.
* **Decisión:** Validar que solo se consideren como "clientes activos/compradores" aquellos que posean transacciones válidas (`cantidad > 0`). Para los análisis de recurrencia y clientes únicos, utilizar estructuras de datos únicas (`Set` o agregaciones agrupadas por cliente) que midan el comportamiento real de compra.

---

## Decisiones de diseño frente al arreglo vacío (`[]`)

Para asegurar que las funciones sean tolerantes a fallos (defensivas) cuando reciben un arreglo vacío (`[]`), decidí los siguientes retornos:

1. **`totalVendido([])` -> retorna `0`**:
   * Si no hay transacciones para sumar, el dinero total recaudado en ventas es $0. El acumulador inicia en 0 y el ciclo simplemente no se ejecuta.
2. **`unidadesVendidas([])` -> retorna `0`**:
   * Sin ventas en la lista, el total de unidades físicas despachadas es 0.
3. **`ventaMayor([])` -> retorna `null`**:
   * No se puede devolver un objeto de venta porque no existe ninguno en la lista. Si intentara acceder a `ventas[0]` daría un error (`undefined`). Por eso coloco una validación inicial: `if (ventas.length === 0) return null;`, lo que representa explícitamente la ausencia de una venta mayor.
4. **`ticketPromedio([])` -> retorna `0`**:
   * Si el arreglo está vacío, no hay ventas válidas (`contador = 0`). Para evitar una indeterminación matemática (división por cero `0 / 0 = NaN`), incluyo `if (contador === 0) return 0;`.
5. **`ventasPorCiudad([], ciudad)` -> retorna `0`**:
   * En una lista sin datos no se generó ninguna venta para la ciudad consultada, por lo que el monto acumulado debe ser 0.

---

## Tablas de traza manual de ejecución

Para comprobar que las funciones operan de forma correcta, realicé la verificación manual paso a paso de dos funciones y comparé los resultados con la ejecución en consola de Node.js.

### Traza 1: Función `unidadesVendidas(ventas)`

* **Entrada:** Arreglo completo `ventas` (12 registros).
* **Estado inicial:** `acumulador = 0`

| Paso (Iteración) | `id` | `producto` | `cantidad` | Condición (`cantidad > 0`) | Operación (`acumulador += cantidad`) | `acumulador` resultante |
| :---: | :---: | :--- | :---: | :---: | :--- | :---: |
| 1 | 1 | Origen Huila 500 g | 2 | Sí (2 > 0) | 0 + 2 | 2 |
| 2 | 2 | Origen Nariño 250 g | 1 | Sí (1 > 0) | 2 + 1 | 3 |
| 3 | 3 | Prensa francesa | 1 | Sí (1 > 0) | 3 + 1 | 4 |
| 4 | 4 | Origen Huila 500 g | 1 | Sí (1 > 0) | 4 + 1 | 5 |
| 5 | 5 | Origen Sierra 500 g | 3 | Sí (3 > 0) | 5 + 3 | 8 |
| 6 | 6 | Origen Nariño 250 g | 2 | Sí (2 > 0) | 8 + 2 | 10 |
| 7 | 7 | Molino manual | 1 | Sí (1 > 0) | 10 + 1 | 11 |
| 8 | 8 | Origen Huila 500 g | 0 | **No (0 > 0 es falso)** | Se ignora | 11 |
| 9 | 9 | Origen Sierra 500 g | 2 | Sí (2 > 0) | 11 + 2 | 13 |
| 10 | 10 | Origen Huila 500 g | 4 | Sí (4 > 0) | 13 + 4 | 17 |
| 11 | 11 | Prensa francesa | 1 | Sí (1 > 0) | 17 + 1 | 18 |
| 12 | 12 | Origen Nariño 250 g | 3 | Sí (3 > 0) | 18 + 3 | **21** |

* **Resultado manual:** `21` unidades.
* **Resultado del programa en Node.js:** `21`.
* **Conclusión:** Ambos resultados coinciden. Se verifica además que el caso borde con cantidad 0 (`id: 8`) fue ignorado correctamente sin alterar la cuenta.

---

### Traza 2: Función `ventasPorCiudad(ventas, "Medellín")`

* **Entrada:** Arreglo completo `ventas`, `ciudad = "Medellín"`.
* **Normalización previa:** `ciudadBuscada = "medellín"`.
* **Estado inicial:** `acumulador = 0`

| Paso | `id` | `ciudad` en datos | Normalizada (`.trim().toLowerCase()`) | ¿Coincide y `cant > 0`? | Subtotal venta (`cant * precio`) | `acumulador` resultante |
| :---: | :---: | :--- | :--- | :---: | :--- | :---: |
| 1 | 1 | `"Medellín"` | `"medellín"` | **Sí** | 2 * 42.000 = 84.000 | 84.000 |
| 2 | 2 | `"Bogotá"` | `"bogotá"` | No | - | 84.000 |
| 3 | 3 | `"Cali"` | `"cali"` | No | - | 84.000 |
| 4 | 4 | `"Medellín"` | `"medellín"` | **Sí** | 1 * 42.000 = 42.000 | 126.000 |
| 5 | 5 | `"medellín"` | `"medellín"` | **Sí** | 3 * 45.000 = 135.000 | 261.000 |
| 6 | 6 | `"Bogotá"` | `"bogotá"` | No | - | 261.000 |
| 7 | 7 | `"Bogotá"` | `"bogotá"` | No | - | 261.000 |
| 8 | 8 | `"Cali"` | `"cali"` | No | - | 261.000 |
| 9 | 9 | `"Cali"` | `"cali"` | No | - | 261.000 |
| 10 | 10 | `"Pereira"` | `"pereira"` | No | - | 261.000 |
| 11 | 11 | `"Medellín"` | `"medellín"` | **Sí** | 1 * 95.000 = 95.000 | **356.000** |
| 12 | 12 | `"Bogotá"` | `"bogotá"` | No | - | 356.000 |

* **Resultado manual:** `$356.000`.
* **Resultado del programa en Node.js:** `356000`.
* **Conclusión:** Ambos resultados coinciden. Queda comprobado que la normalización funcionó con éxito, ya que el registro `id: 5` (que venía en minúscula `"medellín"`) fue sumado junto a los registros capitalizados (`id: 1`, `4` y `11`).

---

## Análisis funcional: Preguntas clave de la sesión

A continuación se detalla cómo cada función aborda el procesamiento de datos respondiendo a las cinco preguntas esenciales del flujo analítico:

### 1. `totalVendido` / `totalVendidoM`
* **¿Qué recorro?** La lista completa de transacciones (`ventas`).
* **¿Qué filtro?** Únicamente las ventas efectivas con `cantidad > 0` (excluyo ventas en cero o canceladas).
* **¿Qué transformo?** Cada objeto de venta lo convierto a su valor monetario en pesos (`cantidad * precio`).
* **¿Qué acumulo?** La suma acumulada de dinero en una variable numérica que inicia en `0`.
* **¿Cómo agrupo?** No se agrupa; se consolida todo el arreglo en una sola cifra global de ingresos.

### 2. `unidadesVendidas` / `unidadesVendidasM`
* **¿Qué recorro?** El arreglo de `ventas`.
* **¿Qué filtro?** Las ventas con `cantidad > 0`.
* **¿Qué transformo?** Del registro de venta tomo solamente el número de unidades (`cantidad`).
* **¿Qué acumulo?** La suma del número de unidades físicas entregadas (arrancando en `0`).
* **¿Cómo agrupo?** No se agrupa; se reduce todo a un único número total de productos despachados.

### 3. `ventaMayor`
* **¿Qué recorro?** El arreglo de `ventas` (si está vacío, salgo inmediatamente con `null`).
* **¿Qué filtro?** No hay filtro previo; voy comparando para descartar ventas que no superen el récord actual.
* **¿Qué transformo?** Calculo el valor de la venta en curso (`cantidad * precio`) para contrastarlo contra el valor de la mayor encontrada hasta el momento.
* **¿Qué acumulo?** No acumulo números; voy conservando y actualizando la referencia al *objeto completo de la venta más grande*.
* **¿Cómo agrupo?** No se agrupa; localiza y retorna un único registro destacado.

### 4. `ticketPromedio`
* **¿Qué recorro?** La lista de `ventas`.
* **¿Qué filtro?** Transacciones reales con `cantidad > 0` (así no divido entre transacciones vacías que alteren el promedio).
* **¿Qué transformo?** Cada transacción válida a su total en dinero (`cantidad * precio`).
* **¿Qué acumulo?** Dos valores simultáneos: el total acumulado de dinero y un contador de ventas válidas.
* **¿Cómo agrupo?** No se agrupa; al final se calcula el promedio global dividiendo el dinero acumulado entre el total de transacciones válidas (`Math.round(acumulado / contador)`).

### 5. `ventasPorCiudad` / `ventasPorCiudadM`
* **¿Qué recorro?** La lista de `ventas`.
* **¿Qué filtro?** Ventas con `cantidad > 0` cuya ciudad coincida exactamente con la buscada (aplicando `.trim().toLowerCase()` para evitar fallos por mayúsculas o espacios).
* **¿Qué transformo?** Las ventas que pasaron el filtro a su valor monetario (`cantidad * precio`).
* **¿Qué acumulo?** El dinero generado únicamente en esa ciudad elegida.
* **¿Cómo agrupo?** No se agrupa en varias categorías; focaliza el cálculo en un único grupo (la ciudad consultada).

### 6. `totalPorCiudad` / `totalPorCiudadM`
* **¿Qué recorro?** Todo el arreglo de `ventas`.
* **¿Qué filtro?** Transacciones válidas con `cantidad > 0`.
* **¿Qué transformo?** El nombre de la ciudad a un formato estándar normalizado (`.trim().toLowerCase()`) y cada venta a su monto total en pesos.
* **¿Qué acumulo?** El dinero vendido dentro de cada ciudad.
* **¿Cómo agrupo?** En un **objeto acumulador** (`{}`). Cada clave es el nombre normalizado de una ciudad (ej. `'medellín'`, `'bogotá'`) y su valor es la suma acumulada de dinero en esa plaza.

### 7. `unidadesPorProducto`
* **¿Qué recorro?** El arreglo de `ventas`.
* **¿Qué filtro?** Ventas válidas (`cantidad > 0`).
* **¿Qué transformo?** De cada registro tomo el nombre exacto del producto y su cantidad vendida.
* **¿Qué acumulo?** La cantidad física de unidades vendidas por cada producto.
* **¿Cómo agrupo?** En un **objeto** (`{}`). Las claves son los nombres de los productos (ej. `'Origen Huila 500 g'`) y sus valores son las unidades totales sumadas.

### 8. `topProductosPorValor`
* **¿Qué recorro?** Primero el arreglo `ventas` para totalizar ingresos por producto, y luego el arreglo de parejas ordenadas para quedarme con los primeros `k`.
* **¿Qué filtro?** Ignoro ventas no válidas (`cantidad <= 0`) y al final recorto con `.slice(0, k)` solo los `k` productos solicitados.
* **¿Qué transformo?** Primero transformo ventas a ingresos por producto; luego el objeto a un arreglo con `Object.entries()`, y finalmente las parejas al solo nombre del producto con `.map()`.
* **¿Qué acumulo?** En la primera fase con `.reduce()`, acumulo el dinero total generado por cada producto en un objeto.
* **¿Cómo agrupo?** Agrupo por producto en un objeto, creo una copia independiente de la lista ordenada de mayor a menor ingreso (sin alterar el arreglo `ventas` original) y extraigo el podio solicitado.

---

## Registro de Depuración Sistemática (MiniReto v0.1)

Documentación de los dos problemas reportados por la gerencia en la versión preliminar, analizados bajo el formato de diagnóstico y solución:

### 1. Duplicidad de ciudades en el consolidado ("Bogotá aparecía dos veces")
* **Síntoma:** Al revisar el reporte de ventas por ciudad, la gerente notó que Bogotá aparecía listada en dos filas separadas.
* **Entrada que lo produce:** Registros de venta donde la ciudad viene con diferencias de mayúsculas, minúsculas o espacios accidentales (ejemplo: `"Bogotá"` y `"bogotá"` o `"Bogotá "`).
* **Hipótesis:** Como JavaScript distingue mayúsculas de minúsculas, el objeto acumulador no reconoció que era la misma ciudad y creó dos propiedades independientes.
* **Prueba realizada:** Se procesó un arreglo de prueba con `"Bogotá"` y `"bogotá"` en la versión sin normalizar, confirmando que generaba `{ 'Bogotá': ..., 'bogotá': ... }`.
* **Causa:** Las claves de un objeto en JavaScript son estrictas con el texto (`"Bogotá" !== "bogotá"`). Sin una limpieza previa, cada variación tipográfica genera una categoría distinta.
* **Corrección:** En la función `totalPorCiudad` se aplicó una normalización obligatoria con `.trim().toLowerCase()`. Con esto, cualquier variación se transforma a minúsculas y sin espacios antes de acumular, agrupando todo bajo una única clave estándar.

### 2. Indeterminación (`NaN`) en el Ticket Promedio para días sin ventas
* **Síntoma:** Al filtrar el reporte por una fecha sin transacciones, el ticket promedio mostraba `NaN` en vez de un valor en dinero.
* **Entrada que lo produce:** Ejecutar `ticketPromedio(ventasDelDia(ventas, "2026-09-15"))` con una fecha sin registros (un arreglo vacío `[]`).
* **Hipótesis:** En un día sin ventas el dinero acumulado es 0 y el contador de ventas también es 0, lo que provoca una división de cero entre cero ($0 / 0$).
* **Prueba realizada:** Se ejecutó `ticketPromedio([])` en la versión sin validación, comprobando que JavaScript evaluaba `0 / 0` y arrojaba `NaN`.
* **Causa:** Matemáticamente la división $0 / 0$ es una indeterminación. En JavaScript, operar una división indeterminada produce el valor numérico especial `NaN` (*Not a Number*).
* **Corrección:** Se implementó una cláusula de guarda al inicio del cálculo: `if (contador === 0) return 0;`. Si no hubo ventas, la función retorna inmediatamente `0`, permitiendo que el reporte muestre `$ 0` de manera limpia y sin errores.

---

## Experimento de Escalabilidad y Complejidad Algorítmica (Big O)

Para responder al líder técnico (*"¿cuánto crece el trabajo cuando crecen los datos?"*), construimos un generador de ventas sintéticas (`src/generador.js`) y un medidor de operaciones con un objeto contador por referencia en `src/medir.js`.

### 1. Predicción previa (antes de medir)
* **Funciones con ciclo (`totalVendido`, `ventaMayor`, `totalPorCiudad`):** Al recorrer la lista elemento por elemento, predijimos que **si los datos ($n$) se multiplican por 10, el trabajo se multiplicará exactamente por 10** (crecimiento lineal).
* **Función de acceso directo (`primeraVenta`):** Como solo toma la primera posición (`ventas[0]`), predijimos que **las operaciones se mantendrían fijas en 1**, sin importar el tamaño del arreglo (crecimiento constante).

---

### 2. Tabla de mediciones reales (`src/medir.js`)

Ejecutamos el banco de pruebas con 100, 1.000, 10.000 y 100.000 registros:

| Tamaño ($n$) | `primeraVenta` | `totalVendido` | `ventaMayor` | `totalPorCiudad` |
| :---: | :---: | :---: | :---: | :---: |
| **100** | 1 | 100 | 100 | 100 |
| **1.000** | 1 | 1.000 | 1.000 | 1.000 |
| **10.000** | 1 | 10.000 | 10.000 | 10.000 |
| **100.000** | 1 | 100.000 | 100.000 | 100.000 |

---

### 3. Comparación y Clasificación Big O

* **`primeraVenta` $\rightarrow O(1)$ (Complejidad Constante):**
  * *En los números:* Aunque los datos crecieron 1.000 veces (de 100 a 100.000), el contador jamás se movió de 1.
  * *En el código:* No tiene ciclos; lee directamente la dirección de memoria `ventas[0]` en un solo paso instantáneo.

* **`totalVendido`, `ventaMayor` y `totalPorCiudad` $\rightarrow O(n)$ (Complejidad Lineal):**
  * *En los números:* Las operaciones crecieron en relación 1 a 1 respecto al tamaño de los datos. Si multiplicamos los datos por 10, el esfuerzo fue exactamente 10 veces mayor.
  * *En el código:* Cada una tiene un solo ciclo (`for...of` o `.reduce`) que visita cada venta una única vez. Al no tener ciclos anidados (un ciclo dentro de otro), el trabajo jamás se dispara a $O(n^2)$.

---

## Diagnóstico de Rendimiento: Clientes Recurrentes (Ciclos Anidados)

Investigamos el reporte de la gerencia, quien observó que la función `clientesRecurrentes` "se quedaba pensando varios minutos" al procesar el historial anual, a pesar de que funcionaba bien con los datos de prueba.

### 1. Comprobación funcional
Se probó la función con los 12 registros iniciales de `datos.js`. El resultado fue exitoso:
* **Salida obtenida:** `['C01', 'C02', 'C03']`.
* **Conclusión inicial:** La lógica es funcionalmente correcta con volúmenes pequeños, pero esconde un grave problema de escalabilidad.

---

### 2. Traza manual de comparaciones ($n = 5$ ventas)
Analizamos cuántas veces se ejecuta la comparación interna `ventas[i].cliente === ventas[j].cliente`:

* Con $i = 0$: $j$ compara con índices 1, 2, 3 y 4 $\rightarrow$ **4 comparaciones**
* Con $i = 1$: $j$ compara con índices 2, 3 y 4 $\rightarrow$ **3 comparaciones**
* Con $i = 2$: $j$ compara con índices 3 y 4 $\rightarrow$ **2 comparaciones**
* Con $i = 3$: $j$ compara con índice 4 $\rightarrow$ **1 comparación**
* Con $i = 4$: no hay elementos adelante $\rightarrow$ **0 comparaciones**

**Total para 5 ventas:** $4 + 3 + 2 + 1 = \mathbf{10 \text{ comparaciones}}$.

#### Generalización para $n$ ventas (Suma de Gauss):
$$\text{Comparaciones} = \frac{n \times (n - 1)}{2} \approx \frac{n^2}{2}$$
* Para **12 ventas:** $\frac{12 \times 11}{2} = \mathbf{66 \text{ comparaciones}}$ (instantáneo).
* Para **100.000 ventas:** $\frac{100.000 \times 99.999}{2} \approx \mathbf{5.000.000.000 \text{ (cinco mil millones de comparaciones)}}$.

---

### 3. Mediciones de tiempo real (`src/diagnostico.js`)

Utilizando `console.time` y `console.timeEnd`, medimos el tiempo de ejecución al duplicar el tamaño de entrada:

| Ventas ($n$) | Tiempo medido | Comportamiento al duplicar $n$ |
| :---: | :---: | :---: |
| **1.000** | ~18 ms | Base de comparación |
| **2.000** | ~40 ms | Aumenta $\approx 2.3 \times$ |
| **4.000** | ~105 ms | Aumenta $\approx 2.6 \times$ |
| **8.000** | ~481 ms | Aumenta $\approx 4.6 \times$ |
| **16.000** | ~2.931 ms (~2.9 s) | Aumenta $\approx 6.1 \times$ |

#### Análisis del crecimiento:
En un algoritmo cuadrático puro $O(n^2)$, al duplicar el tamaño ($2n$), el esfuerzo se cuadruplica ($(2n)^2 = 4n^2$). En nuestras pruebas prácticas vemos que el tiempo no solo se multiplica por 4, sino que para 16.000 datos escala a más de 6 veces.

---

### 4. El Costo Oculto: `recurrentes.includes()`
La razón por la cual el tiempo crece aún más rápido que $O(n^2)$ es la condición:
`!recurrentes.includes(ventas[i].cliente)`

* El método `.includes()` **no es instantáneo**: recorre linealmente el arreglo `recurrentes` de principio a fin ($O(k)$).
* Al estar anidado dentro de dos ciclos `for`, en el peor caso la complejidad total degenera hacia **$O(n^3)$ (cúbica)** a medida que la lista de clientes recurrentes crece.

---

### 5. Estimaciones a gran escala

* **Para 100.000 ventas:**  
  Al crecer los datos 100 veces respecto a 1.000 ventas, el tiempo cuadrático escala $100^2 = 10.000$ veces:
  $$0.018\text{ s} \times 10.000 \approx \mathbf{180 \text{ segundos (3 minutos)}}$$
  *(No se ejecutó la prueba práctica de 100.000 ventas debido a que la estimación superaba el límite prudente de dos minutos para evitar congelar el entorno).*

* **Para 1.000.000 de ventas (1 millón):**  
  Al crecer 1.000 veces respecto a 1.000 ventas, el factor es $1.000^2 = 1.000.000$ de veces más tiempo:
  $$0.018\text{ s} \times 1.000.000 \approx 18.000\text{ segundos} \approx \mathbf{5 \text{ horas}}$$

---

### 6. Conclusión para la Gerente (en lenguaje de negocio)

> *"Imagine que para saber qué clientes compraron más de una vez en el año, un empleado toma la primera factura y la compara a mano contra todas las demás facturas del archivador. Luego toma la segunda factura y vuelve a recorrer todo el archivador hacia adelante. Con 12 facturas esto toma un segundo, pero con 100.000 facturas el sistema se ve obligado a realizar más de 5.000 millones de comparaciones manuales, sumado a revisar cada vez la lista de clientes ya anotados.  
> El computador no está roto ni congelado: simplemente está atrapado haciendo una cantidad colosal de comparaciones repetitivas e innecesarias. Para solucionarlo, en la siguiente versión reemplazaremos esta búsqueda manual por un índice directo en memoria (como un cuaderno con pestañas alfabéticas), permitiendo que el reporte salga en menos de un segundo sin importar el tamaño del historial."*

---

## Análisis de Complejidad Espacial y Métodos Encadenados (MiniReto 7)

Ante la inquietud del líder técnico sobre el consumo de memoria en un servidor de recursos limitados (*"¿Cuántas veces recorremos el arreglo? ¿Cuántos arreglos nuevos creamos en el camino?"*), comparamos el encadenamiento de métodos funcionales (`.map().filter().map().reduce()`) contra un recorrido tradicional de una sola pasada con acumulador (`for...of`).

---

### 1. Comparativa de Recursos: Cadena de Métodos vs. Una Pasada

Evaluamos ambas implementaciones con un lote de **10.000 ventas sintéticas** (`src/verificar.js`), confirmando que ambas entregan exactamente el mismo resultado financiero (`$490.394.000`):

| Métrica de Recursos | `totalCiudadCadena` (Funcional Encadenado) | `totalCiudadUnaPasada` (Recorrido Único) |
| :--- | :---: | :---: |
| **Recorridos completos del arreglo** | **4 pasadas** (`map` $\to$ `filter` $\to$ `map` $\to$ `reduce`) | **1 sola pasada** (`for...of`) |
| **Arreglos intermedios creados** | **3 arreglos nuevos** en memoria Heap | **0 arreglos** (solo 1 variable primitiva acumuladora) |
| **Complejidad Temporal (Tiempo)** | $O(4n) \to \mathbf{O(n)}$ | $\mathbf{O(n)}$ |
| **Complejidad Espacial (Memoria)** | $\mathbf{O(n)}$ (Memoria auxiliar proporcional a $n$) | $\mathbf{O(1)}$ (Memoria adicional constante) |

---

### 2. Justificación Teórica: ¿Por qué ambas son $O(n)$ en tiempo si una recorre cuatro veces?

En el análisis algorítmico formal mediante notación **Big O**, evaluamos cómo escala el tiempo de ejecución a medida que el tamaño de entrada tiende al infinito ($n \to \infty$):

1. **Regla de eliminación de constantes multiplicativas:**  
   La notación asintótica describe la *tasa de crecimiento* o la forma de la curva, no el conteo exacto de ciclos de CPU. Por convención matemática, las constantes se desestiman:
   $$O(4n) = 4 \times O(n) \to O(n)$$
2. **Comportamiento lineal:**  
   Tanto si multiplicamos los datos por 10 con una pasada como con cuatro, en ambos casos el tiempo total se multiplicará proporcionalmente por 10. Ambas funciones describen una línea recta (crecimiento lineal).
3. **Diferencia en el mundo real (Hardware):**  
   Aunque asintóticamente pertenezcan a la misma familia $O(n)$, en la máquina real `totalCiudadUnaPasada` ejecuta aproximadamente $1/4$ de las operaciones de CPU y ahorra el costo de asignación e iteración sobre múltiples estructuras.

---

### 3. Clasificación de Complejidad Espacial del Motor Analítico

Analizamos la memoria adicional (auxiliar) que requiere cada función del sistema sin contar los datos de entrada:

#### A. Memoria Adicional Constante: $O(1)$
Funciones que operan únicamente con variables primitivas (acumuladores, contadores o referencias) cuyo espacio no depende del volumen de ventas:

* **`totalVendido` / `totalVendidoM`:** Solo mantiene una variable numérica para el total de ingresos.
* **`unidadesVendidas` / `unidadesVendidasM`:** Acumula en un único número de unidades.
* **`ventaMayor`:** Conserva una referencia a un objeto existente y una variable con el monto mayor.
* **`ticketPromedio`:** Utiliza dos variables primitivas (`acumulado` y `contador`).
* **`ventasPorCiudad` / `ventasPorCiudadM`:** Almacena solo la suma acumulada para la ciudad solicitada.
* **`totalCiudadUnaPasada`:** Procesa en sitio sumando en un acumulador primitivo (`let acumulador = 0`).
* **`totalPorCiudad` / `totalPorCiudadM`:** Agrupa en un objeto cuyas claves son las ciudades de la operación. Dado que el catálogo comercial de ciudades es pequeño y fijo ($c = 4$), el objeto ocupa un espacio delimitado que no crece con $n$.
* **`topProductosPorValor`:** Agrupa los ingresos en un objeto acotado por el catálogo de productos ($p = 5$) y ordena una lista de longitud fija $p$. La memoria no depende de las miles de ventas, por lo que es $O(p) \approx O(1)$ relativo a $n$.

#### B. Memoria Adicional Proporcional a los Datos: $O(n)$
Funciones que construyen y almacenan nuevas estructuras en memoria proporcionales al volumen transaccional:

* **`totalCiudadCadena`:** Crea 3 arreglos intermedios en la memoria RAM (el de normalización, el filtrado y el de valores monetarios).
* **`ventasDelDia`:** Construye y retorna un nuevo arreglo con todas las transacciones que coinciden con la fecha solicitada ($O(k)$ donde en el peor caso $k \leq n$).
* **`clientesRecurrentes`:** Mantiene un arreglo `recurrentes` en memoria que crece conforme se descubren más clientes repetidos en el historial.

---

### 4. Decisión de Arquitectura para Producción

**Decisión adoptada:** Mantener **`totalCiudadUnaPasada`** como la implementación definitiva del motor para el cálculo por ciudad.

**Justificación técnica y operativa:**
* **Gestión de Recursos y Garbage Collector:** En un servidor de marketplace con memoria RAM reducida o en entornos *serverless*, crear tres arreglos intermedios para millones de transacciones fragmenta el heap y fuerza pausas frecuentes del recolector de basura (*Garbage Collector*), degradando la latencia de respuesta.
* **Balance con Legibilidad:** Si bien la versión encadenada (`map().filter().reduce()`) es elegante y declarativa, un ciclo `for...of` con una condición clara y un acumulador sigue siendo código idiomático, limpio y autoexplicativo en JavaScript, ofreciendo la máxima eficiencia de memoria ($O(1)$) y un solo recorrido sin sacrificar la mantenibilidad del equipo.

---

## Revisión por Pares del Informe de Rendimiento (MiniReto 8 - v0.2)

Como parte del control de calidad previo a la entrega al marketplace, realizamos una revisión técnica cruzada del informe `RENDIMIENTO.md`.

### Observación del revisor (Compañero de equipo):
> *"Revisé la tabla y noté que clasificas `totalPorCiudad` y `topProductosPorValor` como memoria constante $O(1)$. Sin embargo, en el código veo que ambas crean objetos `{}` y listas auxiliares con `Object.entries()`. ¿Por qué no las consideras $O(n)$ si están creando estructuras nuevas en memoria?"*

### Respuesta y justificación técnica registrada:
> *"Es una excelente observación, ya que a primera vista cualquier estructura nueva parece memoria variable.  
> La clave en Big O espacial es evaluar **contra qué variable crecen los datos**. La variable de entrada $n$ es el número de facturas o transacciones de venta.  
> En `totalPorCiudad`, el objeto acumulador solo crea claves para las ciudades del negocio. Aunque procesemos 10.000 o 1.000.000 de ventas, el objeto nunca tendrá más de 4 propiedades fijas (Medellín, Bogotá, Cali, Pereira).  
> De igual modo, en `topProductosPorValor`, la agregación y el arreglo para ordenar están acotados a los 5 productos del catálogo.  
> Como el tamaño en memoria depende de un catálogo comercial fijo ($c = 4, p = 5$) y no de las transacciones ($n$), el consumo no escala con las ventas. Por tanto, respecto al volumen de ventas $n$, la memoria auxiliar es constante: $O(1)$."*


---

## Optimización de Clientes Recurrentes con `Set` y `Map` (MiniReto 9)

Para cumplir con la exigencia del marketplace (responder en menos de 1 segundo con 100.000 ventas), aplicamos el método de resolución de retos en seis fases y reemplazamos la búsqueda cuadrática por estructuras de acceso constante.

### 1. Método de resolución aplicado

1. **Entender el problema:**
   * **Entrada:** Arreglo `ventas` con objetos de transacción (cada uno con su `cliente`).
   * **Salida:** Arreglo de códigos de cliente (`string[]`) que tengan más de una compra registrada, sin duplicados.
   * **Restricción:** Procesar `100.000` ventas en menos de `1 segundo`.

2. **Ejemplos y casos borde:**
   * Arreglo vacío (`[]`) o con 1 sola venta $\rightarrow$ `[]`.
   * Todos los clientes distintos $\rightarrow$ `[]`.
   * Un mismo cliente con 3 o más compras $\rightarrow$ debe aparecer una sola vez en el resultado.
   * Datos del Día 1 (`12` ventas) $\rightarrow$ `['C01', 'C02', 'C03']`.
   * *Nota de orden:* Según la estructura usada, los clientes pueden salir en orden diferente; por eso las pruebas comparan los arreglos ordenados con `.sort()`.

3. **Solución de fuerza bruta y su complejidad:**
   * La función original `clientesRecurrentes` usa dos ciclos `for` anidados para comparar cada venta contra las siguientes, sumado a `!recurrentes.includes(...)` en cada coincidencia.
   * Esto produce una complejidad temporal cuadrática **$O(n^2)$** (y hasta **$O(n^3)$** en el peor caso por el `.includes()`), lo que dispara el tiempo a varios minutos con `100.000` registros.

4. **Idea de optimización:**
   * En vez de volver a recorrer todo el arreglo para preguntar *"¿ya vi a este cliente?"*, guardamos los clientes vistos en una estructura hash (`Set` o `Map`) que permite consultar e insertar en tiempo constante **$O(1)$** en promedio. Así recorremos las ventas una sola vez: **$O(n)$**.

5. **Implementación (`src/analitica.js`):**
   * **`clientesRecurrentesSet(ventas)`:** Usa un `Set` (`vistos`) para recordar quién ya compró y otro `Set` (`recurrentes`) para guardar sin duplicados a quienes repiten compra.
   * **`comprasPorCliente(ventas)` y `clientesRecurrentesMap(ventas)`:** Construye un `Map` contando cuántas veces compró cada cliente (`set`, `get`, `has`) y luego filtra quienes superan `1` compra.

6. **Pruebas y mediciones (`src/verificar.js` y `src/diagnostico.js`):**
   * **Equivalencia funcional:** Con `verificarRecurrentes` comprobamos que las tres versiones (`Original`, `Set` y `Map`) devuelven exactamente los mismos clientes ordenados tanto en los 12 datos del Día 1 como en `5.000` ventas generadas (`OK`).
   * **Medición de tiempos con `console.time`:**

| Ventas ($n$) | `Original` ($O(n^2)$) | `clientesRecurrentesSet` ($O(n)$) | `clientesRecurrentesMap` ($O(n)$) |
| :---: | :---: | :---: | :---: |
| **1.000** | 25.367 ms | 1.050 ms | 1.285 ms |
| **10.000** | 517.919 ms | 5.297 ms | 1.992 ms |
| **100.000** | *Omitida (tarda minutos)* | **13.738 ms** | **16.226 ms** |

---

### 2. Análisis del intercambio Tiempo vs. Memoria (*Time-Space Tradeoff*)

* **¿Qué ganamos en tiempo?** Pasamos de una curva cuadrática (que en `10.000` datos ya tardaba medio segundo y en `100.000` tardaría minutos) a una solución lineal que resuelve `100.000` ventas en **~14–16 ms**, más de 60 veces por debajo del límite de 1 segundo.
* **¿Qué pagamos en memoria?** Para lograr búsquedas $O(1)$ tuvimos que pasar de memoria casi constante a una **complejidad espacial $O(n)$**. A diferencia de `totalPorCiudad` (donde solo hay 4 ciudades fijas), tanto `vistos` en el `Set` como el `Map` almacenan en RAM todos los clientes distintos encontrados (en nuestro generador, hasta $n/3$ clientes únicos).
* **Conclusión:** En producción este intercambio vale totalmente la pena: sacrificar unos pocos megabytes de RAM para bajar la respuesta de minutos a milisegundos hace viable el reporte en tiempo real para el marketplace.

---

## Patrones de Complementos y Frecuencias con `Map` (MiniReto 10)

Para la campaña de fin de año comercial construimos el catálogo oficial en [src/catalogo.js](src/catalogo.js) (`8` productos) e implementamos tres nuevos análisis usando diccionarios clave-valor (`Map`) en tiempo lineal.

### 1. Combos de Tarjeta Regalo (`comboRegaloFuerzaBruta` vs. `comboRegaloOptimizado`)

* **Fuerza bruta (`comboRegaloFuerzaBruta`):** Compara todos los pares posibles con dos ciclos `for` anidados ($j = i + 1$). Su complejidad es **$O(n^2)$ en tiempo** ($\frac{n(n-1)}{2}$ comparaciones) y **$O(1)$ en espacio**.
* **Optimización con `Map` (`comboRegaloOptimizado`):** Recorre el catálogo una sola vez calculando en cada producto el monto faltante (`complemento = valor - item.precio`) y consultando si ese complemento ya fue visto en tiempo promedio $O(1)$.
* **Resultados verificados:**
  * `$87.000` $\rightarrow$ `Origen Huila 500 g` ($42.000) + `Origen Sierra 500 g` ($45.000).
  * `$61.000` $\rightarrow$ `Origen Nariño 250 g` ($26.000) + `Taza de cerámica` ($35.000).
  * `$50.000` (sin combinación posible) $\rightarrow$ `null`.

#### Traza paso a paso de `comboRegaloOptimizado(catalogo, 87000)`

| Paso | Producto actual | Precio | Complemento buscado (`87000 - precio`) | ¿Está en `vistos`? | Acción en `vistos` / Retorno |
| :---: | :--- | :---: | :---: | :---: | :--- |
| 1 | `Origen Nariño 250 g` | 26.000 | 61.000 | No | Guarda `26000 => Origen Nariño 250 g` |
| 2 | `Origen Huila 500 g` | 42.000 | 45.000 | No | Guarda `42000 => Origen Huila 500 g` |
| 3 | `Origen Sierra 500 g` | 45.000 | **42.000** | **Sí** | **Retorna `[Origen Huila 500 g, Origen Sierra 500 g]`** |

*(Al encontrar la pareja en el paso 3, finaliza de inmediato sin recorrer los 5 productos restantes).*

---

### 2. Producto Estrella por Ciudad (`productoEstrellaPorCiudad`)

Agrupa las ventas válidas (`cantidad > 0`) normalizando el nombre de cada ciudad dentro de un `Map` anidado (`ciudad => Map(producto => apariciones)`), y luego selecciona el producto más frecuente de cada plaza:

* **Resultado con datos del Día 1:**
  * `medellín` $\rightarrow$ `Origen Huila 500 g`
  * `bogotá` $\rightarrow$ `Origen Nariño 250 g`
  * `cali` $\rightarrow$ `Prensa francesa`
  * `pereira` $\rightarrow$ `Origen Huila 500 g`
* **Regla de desempate documentada:** Al comparar con `frecuencia > mayorFrecuencia` (mayor estricto), en caso de empate gana **el primer producto que alcanza la frecuencia máxima según el orden cronológico de las ventas**. Por ejemplo, en Cali tanto `Prensa francesa` (`id: 3`) como `Origen Sierra 500 g` (`id: 9`) tuvieron 1 venta válida (el registro `id: 8` de `Origen Huila 500 g` tenía `cantidad: 0` y fue ignorado), por lo que ganó `Prensa francesa`.
* **Caso borde (`[]`):** Retorna un `Map` vacío (`Map(0) {}`).

---

### 3. Primer Cliente Único (`primerClienteUnico`)

Identifica al primer cliente en orden de aparición que realizó una sola compra válida (`cantidad > 0`) en todo el historial mediante **dos recorridos consecutivos**:

1. **Primer recorrido:** Llena un `Map` (`apariciones`) contando cuántas ventas válidas tiene cada cliente.
2. **Segundo recorrido:** Recorre nuevamente `ventas` en orden cronológico y retorna inmediatamente (`return v.cliente`) al primero cuyo conteo en el `Map` sea exactamente `1`.
* **Casos probados:**
  * Datos del Día 1 $\rightarrow$ `"C04"`.
  * Arreglo vacío (`[]`) $\rightarrow$ `null`.
  * Todos los clientes repetidos (incluyendo una venta inválida con `cantidad: 0`) $\rightarrow$ `null`.

---

### 4. Resumen de Complejidad del MiniReto 10

| Función | Tiempo | Espacio | Justificación |
| :--- | :---: | :---: | :--- |
| `comboRegaloFuerzaBruta` | $O(n^2)$ | $O(1)$ | Dos ciclos anidados probando todos los pares sin memoria auxiliar. |
| `comboRegaloOptimizado` | **$O(n)$** | $O(n)$ | Un solo recorrido por el catálogo con búsqueda del complemento en `Map` ($O(1)$). |
| `productoEstrellaPorCiudad` | **$O(n)$** | $O(n)$ | Primer recorrido $O(n)$ y segundo bloque sobre un total de entradas $\le n$ ($O(2n) \to O(n)$). En memoria almacena hasta $O(C + \sum P_i) \le O(n)$. |
| `primerClienteUnico` | **$O(n)$** | $O(n)$ | Dos recorridos consecutivos no anidados ($O(n) + O(n) = O(2n) \to O(n)$) y un `Map` de hasta $k \le n$ clientes únicos. |

## MiniReto 11 · Ventana deslizante y dos punteros

Primero sumé cada grupo de siete días desde cero. Después aproveché que dos ventanas seguidas comparten seis días. A la suma anterior le resto el valor que sale y le agrego el que entra. Si dos ventanas dan el mismo total, guardo la primera.

| Ventana | Sale | Entra | Total en miles de COP |
| --- | ---: | ---: | ---: |
| Días 1 a 7 | | | 3.230 |
| Días 2 a 8 | 320 | 300 | 3.210 |
| Días 3 a 9 | 410 | 290 | 3.090 |

Las dos versiones coincidieron. La mejor semana de septiembre arrancó el 24 (índice 23) y terminó el 30, con $3.670.000 en ventas. También dieron el mismo total e índice con 100.000 días generados. En una corrida con Node.js, la fuerza bruta tardó 1,716 ms y la ventana, 0,629 ms. Los tiempos varían según la corrida. Con `k = 7`, ambas crecen de forma lineal en número de días, aunque la segunda hace menos sumas.

Para buscar un combo ordené una copia del catálogo. Si el par se pasa del presupuesto, bajo el precio del lado derecho. Si cabe, guardo el mejor y subo el del lado izquierdo para intentar acercarme más.

| Presupuesto | Resultado |
| ---: | --- |
| $100.000 | Filtros de papel x100 y Origen Huila 1 kg por $97.000 |
| $140.000 | Origen Sierra 500 g y Prensa francesa por $140.000 |
| $40.000 | `null`. El par más barato cuesta $44.000. |

Con $100.000 de presupuesto, seguí los precios de ambos extremos. Si la suma se pasa, incluso con el precio más bajo disponible, puedo descartar el extremo derecho. Si cabe, los demás precios a su izquierda solo bajarían la suma, así que avanzo el puntero izquierdo.

| Paso | Izquierdo | Derecho | Suma | Qué hice |
| ---: | ---: | ---: | ---: | --- |
| 1 | $18.000 | $120.000 | $138.000 | Bajé el derecho porque se pasaba. |
| 2 | $18.000 | $95.000 | $113.000 | Volví a bajar el derecho porque se pasaba. |
| 3 | $18.000 | $79.000 | $97.000 | Guardé el par y avancé el izquierdo para probar uno más cercano. |
| 4 | $26.000 | $79.000 | $105.000 | Bajé el derecho porque se pasaba. |
| 5 | $26.000 | $45.000 | $71.000 | Conservé el mejor y avancé el izquierdo. |
| 6 | $35.000 | $45.000 | $80.000 | Conservé el mejor y avancé el izquierdo. |
| 7 | $42.000 | $45.000 | $87.000 | Conservé el mejor y avancé el izquierdo. Los punteros se juntaron. |

Me quedé con $97.000, el mayor total que encontré dentro del presupuesto.

| Función | Tiempo | Espacio adicional |
| --- | --- | --- |
| `mejorSemanaBruta` | O(n × k) | O(1) |
| `mejorSemana` | O(n) | O(1) |
| `parMasCercano` | O(m log m) por el ordenamiento. Los punteros recorren O(m). | O(m) por la copia del catálogo. |

En la tabla, `n` es el número de días, `k` el tamaño de la ventana y `m` el número de productos. También probé una ventana vacía, un empate y un catálogo con un solo producto.

## MiniReto 12 · Cierre de Café Origen v1.0

Dejé el reporte en un solo comando. Sin argumentos usa las 12 ventas de ejemplo. Si le paso un número entero positivo, genera esa cantidad de ventas. Usé `Set` para los clientes recurrentes porque así el reporte evita comparar cada compra con todas las demás.

Con los datos de ejemplo comprobé $985.000 en ventas, 21 unidades, tres clientes recurrentes y a C04 como candidato al cupón. El combo exacto de $87.000 salió con Huila 500 g y Sierra 500 g. El mejor combo hasta $100.000 quedó en $97.000. La mejor semana sale de los totales diarios de septiembre.

Probé el reporte con 10.000 y 100.000 ventas generadas, además de revisar el mensaje para argumentos inválidos. Guardé los tiempos y cómo reproducirlos en [RENDIMIENTO.md](RENDIMIENTO.md).

| MiniReto | Qué quedó en el proyecto | Commit de referencia |
| --- | --- | --- |
| 1 | Cargué y exploré las 12 ventas. Anoté cómo tratar los datos raros. | [75fef3f](https://github.com/Juan98698/cafe-origen-analitica/commit/75fef3fe7736c14ff0ff5affb2f06ee59b380d16) |
| 2 | Calculé ingresos, unidades, venta mayor, ticket y total por ciudad con ciclos. | [e713725](https://github.com/Juan98698/cafe-origen-analitica/commit/e7137259e7f7a341f499213c2abc29ea8d276aee) |
| 3 | Comparé ciclos y métodos de arreglos. Agrupé ciudades y productos y armé el top 3. | [37cfaeb](https://github.com/Juan98698/cafe-origen-analitica/commit/37cfaeb631eb6f31ae435f0918edcdaec15da9e5) |
| 4 | Armé el primer reporte y revisé ciudades duplicadas y fechas sin ventas. | [2143495](https://github.com/Juan98698/cafe-origen-analitica/commit/21434957942244e1faade8672d5257798be7e4b6) |
| 5 | Generé más ventas y conté operaciones para ver cómo crecen los recorridos. | [2c04eaf](https://github.com/Juan98698/cafe-origen-analitica/commit/2c04eaf90888c86beea30262c18672a3a5432c39) |
| 6 | Medí dónde se frenaba la búsqueda de clientes recurrentes. | [40861d2](https://github.com/Juan98698/cafe-origen-analitica/commit/40861d2b372098f62a49c6e8425233cc61f64e48) |
| 7 | Comparé el uso de memoria de la cadena de métodos y la versión de una pasada. | [25f1f75](https://github.com/Juan98698/cafe-origen-analitica/commit/25f1f7568602af4910bb50246855b8cfdd3a1f44) |
| 8 | Consolidé los tiempos y las decisiones en el informe técnico. | [7c95fb9](https://github.com/Juan98698/cafe-origen-analitica/commit/7c95fb9c7eba5a8d6493ab88135bb2eca28e444d) |
| 9 | Guardé clientes en `Set` y `Map` para evitar recorridos repetidos. | [6a7173c](https://github.com/Juan98698/cafe-origen-analitica/commit/6a7173cf734334603b6c5ab91978b36c574626f3) |
| 10 | Usé mapas para buscar combos exactos, contar el producto estrella y elegir un cliente para el cupón. | [10a1fc6](https://github.com/Juan98698/cafe-origen-analitica/commit/10a1fc6f7282bfc98c929c0845efbde5ca23561c) |
| 11 | Reutilicé las sumas de la mejor semana y probé dos punteros para acercarme al presupuesto. | [c970aba](https://github.com/Juan98698/cafe-origen-analitica/commit/c970abac891d885180b0cd541f4863ff2cbc9d49) |
| 12 | Integré los análisis, probé el reporte con más datos y cerré la documentación. | `feat(release): lanzar Café Origen v1.0 (MiniReto 12)` |

### Cómo escogí cada optimización

| Problema | Qué cambié |
| --- | --- |
| Total de una ciudad | Comparé la cadena de métodos con una sola pasada. Elegí acumular mientras recorro para evitar los arreglos intermedios. |
| Clientes recurrentes | Cambié las búsquedas repetidas por un `Set`. Probé también `Map` para saber cuántas veces compró cada cliente. |
| Combo exacto | Guardé precios en un `Map` y busqué cuánto faltaba para completar el valor de la tarjeta. |
| Producto estrella y cupón | Conté primero en mapas. Después pude buscar el producto más frecuente y el primer cliente con un solo registro válido. |
| Mejor semana | Reutilicé la suma de la ventana anterior porque seis de los siete días se repiten. |
| Par dentro del presupuesto | Ordené los precios y moví un puntero según la suma. Así descarté varios pares con cada movimiento. |
