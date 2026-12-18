const { ventas: ventasOriginales, ventasDiarias } = require("./datos.js");
const { catalogo } = require("./catalogo.js");
const { generarVentas } = require("./generador.js");
const {
  valorVenta, totalVendido, unidadesVendidasM, ticketPromedio, ventaMayor,
  totalPorCiudad, unidadesPorProducto, topProductosPorValor, ventasDelDia,
  clientesRecurrentesSet, productoEstrellaPorCiudad, comboRegaloOptimizado,
  primerClienteUnico, mejorSemana, parMasCercano
} = require("./analitica.js");

const formatoDinero = (monto) => "$ " + monto.toLocaleString("es-CO");

function mostrarResumenBase(ventas, salida = console) {
  const mayor = ventaMayor(ventas);

  salida.log("\nResumen general");
  salida.log("• Total vendido:", formatoDinero(totalVendido(ventas)));
  salida.log("• Unidades vendidas:", unidadesVendidasM(ventas));
  salida.log("• Ticket promedio:", formatoDinero(ticketPromedio(ventas)));
  salida.log("• Venta mayor:", mayor
    ? [formatoDinero(valorVenta(mayor)), mayor.producto, mayor.ciudad].join(" · ")
    : "Sin ventas");

  salida.log("\nVentas por ciudad");
  salida.table(Object.entries(totalPorCiudad(ventas)).map(([ciudad, total]) => ({
    Ciudad: ciudad, Total: formatoDinero(total)
  })));

  salida.log("\nUnidades vendidas por producto");
  salida.table(Object.entries(unidadesPorProducto(ventas)).map(([producto, unidades]) => ({
    Producto: producto, Unidades: unidades
  })));

  salida.log("\nTop 3 de productos por ingresos");
  salida.log(topProductosPorValor(ventas, 3).join(", ") || "Sin productos vendidos");

  salida.log("\nVentas por fecha");
  const primeraFecha = ventas[0]?.fecha ?? "2026-09-01";
  for (const fecha of new Set([primeraFecha, "2026-09-15"])) {
    const ventasFecha = ventasDelDia(ventas, fecha);
    salida.log(fecha, "· Total:", formatoDinero(totalVendido(ventasFecha)),
      "· Unidades:", unidadesVendidasM(ventasFecha),
      "· Ticket:", formatoDinero(ticketPromedio(ventasFecha)));
  }
}

function describirPar(par) {
  if (!par) return "Sin combinación";
  const [primero, segundo] = par;
  return primero.producto + " + " + segundo.producto +
    " = " + formatoDinero(primero.precio + segundo.precio);
}

function mostrarReporte(ventas, salida = console) {
  salida.log("Café Origen · Analítica v1.0");
  salida.log("Ventas analizadas:", ventas.length.toLocaleString("es-CO"));
  mostrarResumenBase(ventas, salida);

  const recurrentes = clientesRecurrentesSet(ventas);
  salida.log("\nClientes recurrentes:", recurrentes.length.toLocaleString("es-CO"));
  if (recurrentes.length > 0) {
    const ejemplos = recurrentes.slice(0, 10).join(", ");
    salida.log(recurrentes.length > 10 ? "Primeros 10: " + ejemplos : ejemplos);
  }

  salida.log("\nProducto estrella por ciudad");
  salida.table(Array.from(productoEstrellaPorCiudad(ventas), ([ciudad, producto]) => ({
    Ciudad: ciudad, Producto: producto
  })));

  const valorRegalo = 87000;
  salida.log("\nCombo exacto de " + formatoDinero(valorRegalo),
    describirPar(comboRegaloOptimizado(catalogo, valorRegalo)));

  const presupuesto = 100000;
  salida.log("Mejor combo hasta " + formatoDinero(presupuesto),
    describirPar(parMasCercano(catalogo, presupuesto)));

  salida.log("\nPrimer cliente de una sola compra:", primerClienteUnico(ventas) ?? "Sin candidato");

  const dias = 7;
  const mejor = mejorSemana(ventasDiarias, dias);
  salida.log("\nMejor semana (serie diaria de ejemplo)");
  salida.log("Días", mejor.inicio + 1, "a", mejor.inicio + dias,
    "· Total:", formatoDinero(mejor.total * 1000));
}

if (require.main === module) {
  const [argumento, ...resto] = process.argv.slice(2);
  const cantidad = Number(argumento);
  if (resto.length > 0 || (argumento !== undefined &&
      (!/^[1-9]\d*$/.test(argumento) || !Number.isSafeInteger(cantidad)))) {
    console.error("Uso: node src/reporte.js [cantidad de ventas, entero positivo]");
    process.exitCode = 1;
  } else {
    mostrarReporte(argumento === undefined ? ventasOriginales : generarVentas(cantidad));
  }
}

module.exports = { mostrarResumenBase, mostrarReporte };
