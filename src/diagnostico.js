const { generarVentas } = require("./generador.js");
const { ventas } = require("./datos.js");
const valorVenta = (venta) => venta.cantidad * venta.precio;
const { 
  clientesRecurrentes
} = require("./analitica.js");

const tamanos = [1000, 2000, 4000, 8000, 16000];

for(const n of tamanos){

const datos = generarVentas(n);
console.time("Tiempo para n = " + n);
clientesRecurrentes(datos);
console.timeEnd("Tiempo para n = " + n);

}