const { performance } = require("perf_hooks");
const { generarVentas } = require("./generador.js");
const {
  totalVendido, totalVendidoM,
  unidadesVendidas, unidadesVendidasM,
  ventaMayor, ticketPromedio,
  ventasPorCiudad, ventasPorCiudadM,
  totalPorCiudad, totalPorCiudadM,
  unidadesPorProducto, topProductosPorValor,
  ventasDelDia, clientesRecurrentes,
  totalCiudadCadena, totalCiudadUnaPasada
} = require("./analitica.js");

console.log("Generando 10.000 ventas sintéticas...");
const lote10k = generarVentas(10000);
console.log("Lote generado. Iniciando mediciones...\n");

function medir(nombre, fn) {
  const inicio = performance.now();
  fn();
  const fin = performance.now();
  const duracionMs = (fin - inicio).toFixed(3);
  return duracionMs;
}

const pruebas = [
  { nombre: "totalVendido (for...of)", fn: () => totalVendido(lote10k) },
  { nombre: "totalVendidoM (.reduce)", fn: () => totalVendidoM(lote10k) },
  { nombre: "unidadesVendidas (for...of)", fn: () => unidadesVendidas(lote10k) },
  { nombre: "unidadesVendidasM (.reduce)", fn: () => unidadesVendidasM(lote10k) },
  { nombre: "ventaMayor", fn: () => ventaMayor(lote10k) },
  { nombre: "ticketPromedio", fn: () => ticketPromedio(lote10k) },
  { nombre: "ventasPorCiudad (for...of)", fn: () => ventasPorCiudad(lote10k, "Medellín") },
  { nombre: "ventasPorCiudadM (.reduce)", fn: () => ventasPorCiudadM(lote10k, "Medellín") },
  { nombre: "totalPorCiudad (for...of)", fn: () => totalPorCiudad(lote10k) },
  { nombre: "totalPorCiudadM (.reduce)", fn: () => totalPorCiudadM(lote10k) },
  { nombre: "unidadesPorProducto", fn: () => unidadesPorProducto(lote10k) },
  { nombre: "topProductosPorValor (k=3)", fn: () => topProductosPorValor(lote10k, 3) },
  { nombre: "ventasDelDia", fn: () => ventasDelDia(lote10k, "2026-09-01") },
  { nombre: "totalCiudadCadena (map/filter/map/reduce)", fn: () => totalCiudadCadena(lote10k, "Medellín") },
  { nombre: "totalCiudadUnaPasada (for...of)", fn: () => totalCiudadUnaPasada(lote10k, "Medellín") },
  { nombre: "clientesRecurrentes (ciclos anidados)", fn: () => clientesRecurrentes(lote10k) },
];

console.log("| Función | Tiempo medido (ms) con 10.000 ventas |");
console.log("| :--- | :---: |");
for (const p of pruebas) {
  const ms = medir(p.nombre, p.fn);
  console.log(`| \`${p.nombre}\` | ${ms} ms |`);
}
