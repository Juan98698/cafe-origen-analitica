const { execFileSync } = require("node:child_process");
const { mkdtempSync, writeFileSync, rmSync, rmdirSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join, resolve } = require("node:path");
const { performance } = require("node:perf_hooks");
const { generarVentas } = require("./generador.js");

const raiz = resolve(__dirname, "..");
const versionInicial = "21434957942244e1faade8672d5257798be7e4b6";
const carpeta = mkdtempSync(join(tmpdir(), "cafe-origen-"));
const reporteInicial = join(carpeta, "reporte.js");
const analiticaInicial = join(carpeta, "analitica.js");
const datos = join(carpeta, "datos.js");
const reporteFinal = join(__dirname, "reporte.js");

function extraerVersionInicial(archivo, destino) {
  const codigo = execFileSync("git", ["show", versionInicial + ":src/" + archivo], { cwd: raiz });
  writeFileSync(destino, codigo);
}

function medirMediana(argumentos) {
  const tiempos = [];
  for (let repeticion = 0; repeticion < 5; repeticion++) {
    const inicio = performance.now();
    execFileSync(process.execPath, argumentos, { cwd: raiz });
    tiempos.push(performance.now() - inicio);
  }
  tiempos.sort((a, b) => a - b);
  return tiempos[2].toFixed(3);
}

try {
  extraerVersionInicial("reporte.js", reporteInicial);
  extraerVersionInicial("analitica.js", analiticaInicial);

  const ejecutarFinal = "require(process.argv[1]).mostrarReporte(require(process.argv[2]).ventas)";
  const resultados = [];
  for (const cantidad of [10000, 100000]) {
    const ventas = generarVentas(cantidad);
    writeFileSync(datos, "module.exports = { ventas: " + JSON.stringify(ventas) + " };\n");

    resultados.push({
      Ventas: cantidad,
      "v0.1 (ms)": medirMediana([reporteInicial]),
      "v1.0 (ms)": medirMediana(["-e", ejecutarFinal, reporteFinal, datos])
    });
  }

  console.log("Mediana de 5 ejecuciones por versión con el mismo lote de ventas.");
  console.log("Incluye inicio de Node, lectura de datos, cálculo, formato y salida capturada.");
  console.table(resultados);
} finally {
  for (const archivo of [reporteInicial, analiticaInicial, datos]) {
    rmSync(archivo, { force: true });
  }
  rmdirSync(carpeta);
}
