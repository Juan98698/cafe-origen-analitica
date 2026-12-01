const { generarVentas } = require("./generador.js");
const {
  clientesRecurrentes, clientesRecurrentesSet, clientesRecurrentesMap
} = require("./analitica.js");

const tamanos = [1000, 10000, 100000];

for (const n of tamanos) {

  const datos = generarVentas(n);
  console.log("\n=== n =", n, "===");
  if (n <= 10000) {
    console.time("Tiempo para Original n=" + n);
    clientesRecurrentes(datos);
    console.timeEnd("Tiempo para Original n=" + n);
  } else {
    console.log("para 100.000 ventas o mas omitimos la funcion original por su complejidad");
  }

  console.time("Tiempo para Set n=" + n);
  clientesRecurrentesSet(datos);
  console.timeEnd("Tiempo para Set n=" + n);
  console.time("Tiempo para Map n=" + n);
  clientesRecurrentesMap(datos);
  console.timeEnd("Tiempo para Map n=" + n);

}