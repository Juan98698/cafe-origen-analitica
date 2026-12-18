# Informe de Rendimiento · Café Origen v1.0

Documento técnico elaborado para la integración de Café Origen con la plataforma del marketplace. Resume el comportamiento real del sistema en tiempo y memoria a partir de mediciones empíricas, proyecta su escalabilidad y define el plan de optimización.

---

> Las secciones 1 a 4 conservan el diagnóstico de la v0.2. La sección 5 reúne los resultados de la v1.0.

## 1. Tabla de Rendimiento del Motor

Mediciones empíricas obtenidas con un lote de prueba de **10.000 ventas** sintéticas generadas en el entorno local:

| Función | ¿Qué hace? | Complejidad de Tiempo | Complejidad de Memoria | Justificación (basada en el código) | Medición (10.000 ventas) |
| :--- | :--- | :---: | :---: | :--- | :---: |
| `totalVendido` / `totalVendidoM` | Suma los ingresos de ventas válidas. | $O(n)$ | $O(1)$ | Un solo ciclo que acumula en una variable numérica. | ~1.76 ms (~0.92 ms con `.reduce`) |
| `unidadesVendidas` / `unidadesVendidasM` | Suma las unidades de café despachadas. | $O(n)$ | $O(1)$ | Un solo ciclo que suma un valor numérico simple. | ~4.52 ms (~0.68 ms con `.reduce`) |
| `ventaMayor` | Encuentra el registro de venta récord. | $O(n)$ | $O(1)$ | Recorre la lista una vez comparando contra el mayor actual. | ~1.84 ms |
| `ticketPromedio` | Promedio de dinero por compra válida. | $O(n)$ | $O(1)$ | Un ciclo con dos variables primitivas (suma y conteo). | ~2.34 ms |
| `ventasPorCiudad` / `ventasPorCiudadM` | Totaliza ingresos de una sola ciudad. | $O(n)$ | $O(1)$ | Una pasada filtrando por texto y sumando el monto. | ~4.26 ms (~1.70 ms con `.reduce`) |
| `totalPorCiudad` / `totalPorCiudadM` | Agrupa ventas de todas las ciudades. | $O(n)$ | $O(1)$ | Una pasada guardando en un objeto fijo de 4 ciudades. | ~3.73 ms (~3.06 ms con `.reduce`) |
| `unidadesPorProducto` | Totaliza unidades por cada producto. | $O(n)$ | $O(1)$ | Una pasada acumulando en un objeto de 5 productos. | ~1.65 ms |
| `topProductosPorValor` | Ranking de productos con más ingresos. | $O(n)$ | $O(1)$ | Recorre ventas y ordena una lista diminuta de 5 ítems. | ~2.00 ms |
| `ventasDelDia` | Filtra facturas de una fecha dada. | $O(n)$ | $O(n)$ | Recorre la lista y genera un nuevo arreglo con los resultados. | ~0.61 ms |
| `totalCiudadCadena` | Totaliza una ciudad con 4 métodos encadenados. | $O(n)$ | $O(n)$ | Hace 4 pasadas y crea 3 arreglos intermedios en RAM. | ~4.04 ms |
| `totalCiudadUnaPasada` | Totaliza una ciudad con un solo ciclo `for...of`. | $O(n)$ | $O(1)$ | 1 sola pasada y suma directo sin crear arreglos en memoria. | ~1.90 ms |
| **`clientesRecurrentes`** | Identifica clientes que compraron más de una vez. | **$O(n^2)$** | **$O(n)$** | Ciclos anidados que comparan cada venta contra las demás y usa `.includes()`. | **~926.84 ms (~ casi 1 s)** |

---

## 2. Proyección a Gran Escala (1.000.000 de ventas)

¿Qué ocurrirá cuando el negocio escale y procese 1 millón de transacciones ($100\times$ el volumen de nuestra prueba)?

* **Funciones Lineales ($O(n)$):**
  * Al crecer los datos 100 veces, el tiempo crece en esa misma proporción.
  * Si hoy tardan entre 1 y 4 milisegundos, con 1.000.000 de ventas tardarán entre **100 y 400 milisegundos** (menos de medio segundo). Son seguras y responderán casi de inmediato.
* **Función de Clientes Recurrentes ($O(n^2)$):**
  * Al ser cuadrática, si los datos crecen 100 veces, el tiempo se dispara $100^2 = \mathbf{10.000 \text{ veces}}$.
  * Con 10.000 ventas tarda ~0.93 segundos:
    $$0.926 \text{ s} \times 10.000 \approx \mathbf{9.260 \text{ segundos (más de 2.5 horas)}}$$
  * Esta función colapsará el servidor si se ejecuta con el histórico real sin optimizarse.

---

## 3. Matriz de Riesgos

Ordenamos las funciones de mayor a menor riesgo considerando dos criterios: **tiempo de procesamiento (bloqueo de CPU)** y **consumo de memoria RAM (riesgo de saturación)**:

1. **Riesgo Crítico (Inviable a gran escala):**
   * **`clientesRecurrentes`**: Su crecimiento cuadrático bloquea el procesador. Con volúmenes medianos o grandes, deja la aplicación sin respuesta.
2. **Riesgo Moderado (Consumo de memoria en heap):**
   * **`totalCiudadCadena`** y **`ventasDelDia`**: Aunque procesan rápido en tiempo, generan arreglos intermedios proporcionales a los datos. En un servidor con poca RAM, crear listas de un millón de objetos puede agotar la memoria y forzar pausas del recolector de basura (*Garbage Collector*).
3. **Riesgo Bajo (Optimizadas y listas para producción):**
   * **`totalCiudadUnaPasada`**, **`totalVendido`**, **`unidadesVendidas`**, **`ventaMayor`**, **`ticketPromedio`**, **`totalPorCiudad`**, **`topProductosPorValor`**: Resuelven en una sola pasada ($O(n)$) y mantienen el uso de memoria constante ($O(1)$).

---

## 4. Plan de Optimización (Cuello de Botella)

Para resolver el problema crítico de **`clientesRecurrentes`** sin complejidades técnicas innecesarias:

* **¿Qué trabajo se repite actualmente?**  
  Por cada factura, el algoritmo vuelve a recorrer todas las facturas posteriores una y otra vez para comparar el cliente. Adicionalmente, cada vez que halla una coincidencia, vuelve a recorrer la lista de clientes ya guardados con `.includes()` para evitar duplicados. Son millones de comparaciones redundantes.
* **¿Qué información se puede guardar para no buscar de nuevo?**  
  Podemos hacer una única pasada por las ventas y registrar las compras en un "directorio" o mapa de conteo en memoria (utilizando una estructura hash como un objeto, `Map` o `Set`).
  * En una sola lectura guardamos: `cliente -> cantidad de compras`.
  * Luego, solo extraemos los clientes cuyo contador sea mayor a 1.
* **Beneficio esperado:**  
  La función pasará de tardar más de 2 horas a resolverse en **menos de 1 segundo** para el millón de ventas (transformándose de $O(n^2)$ a $O(n)$ en tiempo).

## 5. Reporte v1.0

| Función | Tiempo | Espacio adicional | Qué hace |
| --- | --- | --- | --- |
| `comprasPorCliente` y `clientesRecurrentesMap` | O(n) promedio | O(c) | Cuenta compras por cliente y devuelve quienes repiten. |
| `clientesRecurrentesSet` | O(n) promedio | O(c) | Una pasada con dos conjuntos. Es la versión del reporte. |
| `comboRegaloFuerzaBruta` | O(m²) | O(1) | Prueba pares hasta encontrar un precio exacto. |
| `comboRegaloOptimizado` | O(m) promedio | O(m) | Guarda precios y busca el complemento con un mapa. |
| `productoEstrellaPorCiudad` | O(n) promedio | O(g) | Cuenta por ciudad y producto y luego elige el más frecuente de cada ciudad. |
| `primerClienteUnico` | O(n) promedio | O(c) | Cuenta las compras válidas y recorre las ventas para elegir al primero. |
| `mejorSemanaBruta` | O(d × k) | O(1) | Vuelve a sumar los k días de cada ventana. |
| `mejorSemana` | O(d) | O(1) | Reutiliza la suma de la ventana anterior. |
| `parMasCercano` | O(m log m) | O(m) | Ordena una copia del catálogo y avanza los punteros en O(m). |

`n` es la cantidad de ventas, `c` el número de clientes, `g` los pares distintos de ciudad y producto, `m` el tamaño del catálogo, `d` el número de días y `k` el tamaño de la ventana. El ranking por ingresos de la tabla histórica ordena los productos agrupados. Si crece esa cantidad, para `p` productos su tiempo es O(n + p log p) y su espacio adicional O(p).

### Comparación con 10.000 y 100.000 ventas

`node src/comparar-reportes.js` genera un lote por tamaño y ejecuta las dos versiones sobre las mismas ventas. Usa una pasada de calentamiento y reporta la mediana de cinco pasadas. Incluye cálculos y formato. Excluye generación de los datos y escritura en la terminal.

| Ventas | Resumen v0.1 | Reporte v1.0 |
| ---: | ---: | ---: |
| 10.000 | 6 ms | 9 ms |
| 100.000 | 57 ms | 99 ms |

Esta corrida se hizo en un entorno JavaScript con reloj de milisegundos. El resumen histórico del MiniReto 4 ya era lineal para el catálogo y las ciudades de la muestra. Cubría totales, agrupaciones, ranking y ventas por fecha. La v1.0 tarda más porque agrega varias consultas. Para recurrentes, el cambio medido en el MiniReto 9 fue de 517,919 ms con ciclos anidados a 5,297 ms con `Set` en 10.000 ventas. Con 100.000 ventas, la versión de `Set` registró 13,738 ms en aquella prueba.

En la prueba del flujo de 100.000 ventas, la generación y los cálculos con salida capturada tomaron 143 ms en conjunto. El objetivo del marketplace es responder en menos de un segundo. Para verificar el tiempo con la consola real, ejecuta `node src/reporte.js 100000` y mide en el equipo de entrega.

### Proyección y memoria

Si se mantiene la proporción de ciudades, productos y clientes, extrapolar desde 99 ms da cerca de 990 ms para un millón de ventas en el cálculo y formato del reporte. Es una estimación. El tiempo puede variar por la memoria disponible y el recolector de basura.

Los mayores consumos de memoria vienen del arreglo de ventas generado, del filtro por fecha y de guardar clientes distintos para los conteos. El catálogo y la serie diaria fija ocupan poco. El reporte limita la muestra de clientes recurrentes a diez nombres y siempre muestra el conteo completo.
