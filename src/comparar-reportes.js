const { performance } = require("node:perf_hooks");
const { generarVentas } = require("./generador.js");
const { mostrarResumenBase, mostrarReporte } = require("./reporte.js");

const salidaSilenciosa = { log() {}, table() {} };

function medirMediana(mostrar, ventas) {
  const tiempos = [];
  mostrar(ventas, salidaSilenciosa);

  for (let repeticion = 0; repeticion < 5; repeticion++) {
    const inicio = performance.now();
    mostrar(ventas, salidaSilenciosa);
    tiempos.push(performance.now() - inicio);
  }

  tiempos.sort((a, b) => a - b);
  return tiempos[2].toFixed(3);
}

const resultados = [];
for (const cantidad of [10000, 100000]) {
  const ventas = generarVentas(cantidad);
  resultados.push({
    Ventas: cantidad,
    "v0.1 (ms)": medirMediana(mostrarResumenBase, ventas),
    "v1.0 (ms)": medirMediana(mostrarReporte, ventas)
  });
}

console.log("Mediana de 5 pasadas sobre el mismo lote por tamaño. Incluye formato; excluye generación e impresión.");
console.table(resultados);
