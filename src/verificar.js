const { catalogo } = require("./catalogo.js");
const { ventas } = require("./datos.js");
const {
  totalVendido, totalVendidoM,
  unidadesVendidas, unidadesVendidasM,
  ventasPorCiudad, ventasPorCiudadM, ventaMayor,
  ticketPromedio, valorVenta, totalPorCiudad,
  totalPorCiudadM, unidadesPorProducto, topProductosPorValor, clientesRecurrentes,
  totalCiudadCadena, totalCiudadUnaPasada, clientesRecurrentesMap, clientesRecurrentesSet,
   comprasPorCliente,comboRegaloFuerzaBruta, comboRegaloOptimizado, productoEstrellaPorCiudad, primerClienteUnico
} = require("./analitica.js");

const { generarVentas } = require("./generador.js");

const cicloTotalVendido = totalVendido(ventas);
const metodoTotalVendido = totalVendidoM(ventas);

console.log(cicloTotalVendido === metodoTotalVendido ? "OK" : "DIFERENTE");

const cicloUnidadesVendidas = unidadesVendidas(ventas);
const metodoUnidadesVendidas = unidadesVendidasM(ventas);

console.log(cicloUnidadesVendidas === metodoUnidadesVendidas ? "OK" : "DIFERENTE");

const cicloVentasPorCiudad = ventasPorCiudad(ventas, "Bogotá");
const metodoVentasPorCiudad = ventasPorCiudadM(ventas, "Bogotá");

console.log(cicloVentasPorCiudad === metodoVentasPorCiudad ? "OK" : "DIFERENTE");

const cicloTotalPorCiudad = JSON.stringify(totalPorCiudad(ventas));
const metodoTotalPorCiudad = JSON.stringify(totalPorCiudadM(ventas));

console.log(cicloTotalPorCiudad === metodoTotalPorCiudad ? "OK" : "DIFERENTE");

const unidadesProd = unidadesPorProducto(ventas);
console.log(unidadesProd && unidadesProd["Origen Huila 500 g"] === 7 ? "OK" : "DIFERENTE");

const top3 = topProductosPorValor(ventas, 3);
console.log(Array.isArray(top3) && top3.length === 3 && top3[0] === "Origen Huila 500 g" ? "OK" : "DIFERENTE");

const recurrentes = clientesRecurrentes(ventas);
console.log(recurrentes.length === 3 && recurrentes.includes("C01") && recurrentes.includes("C02") && recurrentes.includes("C03") ? "OK" : "DIFERENTE");

const lote10k = generarVentas(10000);
const resultadoCadena = totalCiudadCadena(lote10k, "Medellín");
const resultadoUnaPasada = totalCiudadUnaPasada(lote10k, "Medellín");
console.log(resultadoCadena === resultadoUnaPasada ? "OK" : "DIFERENTE");

const lote5k = generarVentas(5000);

function verificarRecurrentes(datos) {
  // Aquí dentro las const son LOCALES: nacen y mueren en cada llamada
  const orig = JSON.stringify(clientesRecurrentes(datos).sort());
  const set = JSON.stringify(clientesRecurrentesSet(datos).sort());
  const map = JSON.stringify(clientesRecurrentesMap(datos).sort());
  return orig === set && set === map ? "OK" : "DIFERENTE";
}

console.log("Recurrentes Día 1:", verificarRecurrentes(ventas));
console.log("Recurrentes 5k:", verificarRecurrentes(lote5k));

console.log("Combo 87k (Bruta):", comboRegaloFuerzaBruta(catalogo, 87000));
console.log("Combo 87k (Opt):", comboRegaloOptimizado(catalogo, 87000));
console.log("Combo 61k (Opt):", comboRegaloOptimizado(catalogo, 61000));
console.log("Combo 50k (Sin solución):", comboRegaloOptimizado(catalogo, 50000));

console.log("Producto estrella Día 1:", productoEstrellaPorCiudad(ventas));
console.log("Producto estrella vacío:", productoEstrellaPorCiudad([]));

const ventasTodosRepetidos = [
  { id: 1, cliente: "C01", cantidad: 1 },
  { id: 2, cliente: "C02", cantidad: 2 },
  { id: 3, cliente: "C01", cantidad: 1 },
  { id: 4, cliente: "C02", cantidad: 1 },
  { id: 5, cliente: "C03", cantidad: 0 } // Venta inválida: debe ignorarse
];

console.log("Primer único Día 1:", primerClienteUnico(ventas));
console.log("Primer único vacío:", primerClienteUnico([]));
console.log("Primer único todos repetidos:", primerClienteUnico(ventasTodosRepetidos));