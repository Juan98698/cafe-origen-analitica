# Café Origen · Analítica de Ventas v1.0

Motor de analítica de ventas en JavaScript para una tostadora de café de Medellín. Genera un reporte por consola con ingresos, unidades, ticket promedio, venta mayor, totales por ciudad y por producto, los tres productos que más ingresan y un resumen por fecha.

## Qué preguntas responde

- ¿Cuánto vendimos, cuántas unidades salieron y cuál fue la venta más alta?
- ¿Qué ciudades y productos aportaron más ingresos? ¿Qué producto se compró más veces en cada ciudad?
- ¿Quiénes volvieron a comprar y quién fue el primer cliente elegible para el cupón?
- ¿Qué combo se ajusta a una tarjeta de regalo y qué par aprovecha mejor un presupuesto?
- ¿Cuánto se vendió en una fecha concreta y cuál fue la mejor semana de septiembre?

## Cómo ejecutar el proyecto

Usa Git y Node.js 18 o posterior. El proyecto funciona sin instalar dependencias.

```sh
git clone --branch entrega/v1.0 https://github.com/Juan98698/cafe-origen-analitica.git
cd cafe-origen-analitica
node src/reporte.js            # usa las 12 ventas de ejemplo
node src/reporte.js 10000      # genera 10.000 ventas
node src/reporte.js 100000     # genera 100.000 ventas
node src/verificar.js          # verifica los cálculos y casos borde
node src/medir.js              # mide operaciones y compara las dos ventanas
node src/comparar-reportes.js  # compara el tiempo de v0.1 y v1.0
node src/explorar.js           # muestra los datos de ejemplo
```

Si pasas un argumento al reporte, debe ser un entero positivo. Los datos generados cambian en cada corrida. El cálculo de la mejor semana usa la serie de septiembre que entregó Café Origen. Los montos se muestran en pesos colombianos.

## Archivos del proyecto

- [`src/datos.js`](src/datos.js), [`src/catalogo.js`](src/catalogo.js) y [`src/generador.js`](src/generador.js) contienen las muestras de ventas, el catálogo y el generador.
- [`src/analitica.js`](src/analitica.js) contiene los cálculos. [`src/reporte.js`](src/reporte.js) los integra en el reporte que ve la gerente.
- [`bitacora.md`](bitacora.md) guarda las pruebas, trazas y decisiones de los mini retos.
- [`RENDIMIENTO.md`](RENDIMIENTO.md) reúne las complejidades, mediciones y la comparación de versiones.
