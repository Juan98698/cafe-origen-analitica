const { ventas } = require("./datos.js");
const { catalogo } = require("./catalogo.js");

const valorVenta = (venta) => venta.cantidad * venta.precio;

// Funcion total vendido
function totalVendido(ventas) {
  let acumulador = 0;
  for (const v of ventas) {
    if (v.cantidad > 0) {
      acumulador += valorVenta(v);
    }
  }
  return acumulador;
}

function totalVendidoM(ventas) {
  return ventas.reduce((acumulador, v) => {
    return v.cantidad > 0 ?
      acumulador + valorVenta(v) : acumulador;  //<-- Operador ternario
  }, 0); // <-- 0 es el valor inicial del acumulador

}

// Funcion unidades vendidas
function unidadesVendidas(ventas) {
  let acumulador = 0;
  for (const v of ventas) {
    if (v.cantidad > 0) {
      acumulador += v.cantidad;
    }
  }
  return acumulador;
}

function unidadesVendidasM(ventas) {
  return ventas.reduce((acumulador, v) => {
    return v.cantidad > 0 ?
      acumulador + v.cantidad : acumulador;
  }, 0);
}

// Funcion venta mayor retornando el objeto completo
function ventaMayor(ventas) {
  if (ventas.length === 0) return null;
  let mayor = ventas[0];
  for (const v of ventas) {
    if (valorVenta(v) > valorVenta(mayor)) {
      mayor = v;
    }
  }
  return mayor;
}

// Funcion promedio ticket
function ticketPromedio(ventas) {
  let acumulador = 0;
  let contador = 0;
  for (const v of ventas) {
    if (v.cantidad > 0) {
      acumulador += valorVenta(v);
      contador++;
    }
  }
  if (contador === 0) return 0;
  return Math.round(acumulador / contador);
}

// Funcion ventas por ciudad
function ventasPorCiudad(ventas, ciudad) {
  let acumulador = 0;
  const ciudadBuscada = ciudad.trim().toLowerCase();
  for (const v of ventas) {
    if (v.cantidad > 0 && v.ciudad.trim().toLowerCase() === ciudadBuscada) {
      acumulador += valorVenta(v);
    }
  }
  return acumulador;
}

function ventasPorCiudadM(ventas, ciudad) {
  const ciudadBuscada = ciudad.trim().toLowerCase();
  return ventas.reduce((acumulador, v) => {
    return v.ciudad.trim().toLowerCase() === ciudadBuscada && v.cantidad > 0 ?
      acumulador + valorVenta(v) : acumulador
  }, 0);

}

function totalPorCiudad(ventas) {
  const porCiudad = {};
  const normalizar = texto => texto.trim().toLowerCase();
  for (const v of ventas) {
    const ciudad = normalizar(v.ciudad);
    if (porCiudad[ciudad] === undefined) {
      porCiudad[ciudad] = 0;
    }
    porCiudad[ciudad] += valorVenta(v);
  }
  return porCiudad;

}

function totalPorCiudadM(ventas) {
  const normalizar = texto => texto.trim().toLowerCase();
  return ventas.reduce((porCiudad, v) => {
    const ciudad = normalizar(v.ciudad);
    if (porCiudad[ciudad] === undefined) {
      porCiudad[ciudad] = 0;
    }
    porCiudad[ciudad] += valorVenta(v);
    return porCiudad;
  }, {});

}

function unidadesPorProducto(ventas) {
  return ventas.reduce((porProducto, v) => {
    if (porProducto[v.producto] === undefined) {
      porProducto[v.producto] = 0;
    }
    porProducto[v.producto] += v.cantidad;
    return porProducto;
  }, {});

}
function topProductosPorValor(ventas, k) {
  // Paso 1: Sumar el dinero generado por cada producto (ignorando ventas con cantidad <= 0)
  const dineroPorProducto = ventas.reduce((acumulador, v) => {
    if (v.cantidad > 0) {
      if (acumulador[v.producto] === undefined) {
        acumulador[v.producto] = 0;
      }
      acumulador[v.producto] += valorVenta(v);
    }
    return acumulador;
  }, {});

  const ranking = Object.entries(dineroPorProducto).sort((a, b) => b[1] - a[1]);
  const seleccionados = k !== undefined ? ranking.slice(0, k) : ranking;
  return seleccionados.map(item => item[0]);
}

function ventasDelDia(ventas, fecha) {
  const porFecha = ventas.filter(v => v.fecha === fecha);
  return porFecha;
}

function clientesRecurrentes(ventas) {
  const recurrentes = [];
  for (let i = 0; i < ventas.length; i++) {
    for (let j = i + 1; j < ventas.length; j++) {
      if (ventas[i].cliente === ventas[j].cliente &&
        !recurrentes.includes(ventas[i].cliente)) {
        recurrentes.push(ventas[i].cliente);
      }
    }
  }
  return recurrentes;
}

function totalCiudadCadena(ventas, ciudad) {
  const ciudadBuscada = ciudad.trim().toLowerCase();
  const cadena = ventas.map(v => ({ ...v, ciudad: v.ciudad.trim().toLowerCase() })).
    filter(c => c.ciudad === ciudadBuscada && c.cantidad > 0).map(p => valorVenta(p)).
    reduce((acumulador, monto) => acumulador + monto, 0);
  return cadena;
}

function totalCiudadUnaPasada(ventas, ciudad) {
  const ciudadBuscada = ciudad.trim().toLowerCase();
  let acumulador = 0;
  for (const v of ventas) {
    if (v.ciudad.trim().toLowerCase() === ciudadBuscada && v.cantidad > 0) {
      acumulador += valorVenta(v);
    }
  }
  return acumulador;
}

function clientesRecurrentesSet(ventas) {
  const vistos = new Set();
  const recurrentes = new Set();
  for (const v of ventas) {
    if (vistos.has(v.cliente)) {
      recurrentes.add(v.cliente);

    } else {
      vistos.add(v.cliente);
    }

  }
  return Array.from(recurrentes);
}

function comprasPorCliente(ventas) {
  const mapa = new Map();
  for (const v of ventas) {
    if (mapa.has(v.cliente)) {
      mapa.set(v.cliente, mapa.get(v.cliente) + 1);
    } else {
      mapa.set(v.cliente, 1);
    }
  }
  return mapa;
}

function clientesRecurrentesMap(ventas) {
  const conteos = comprasPorCliente(ventas);
  const recurrentes = [];
  for (const [cliente, compras] of conteos) {
    if (compras > 1) {
      recurrentes.push(cliente);
    }
  }
  return recurrentes;
}

function comboRegaloFuerzaBruta(catalogo, valor) {

  for (let i = 0; i < catalogo.length; i++) {
    for (let j = i + 1; j < catalogo.length; j++) {
      const sumaTotal = (catalogo[i].precio + catalogo[j].precio);
      if (sumaTotal === valor) return [catalogo[i], catalogo[j]];

    }

  }
  return null;
}

function comboRegaloOptimizado(catalogo, valor) {
  const vistos = new Map();
  for (const item of catalogo){
    const complemento = valor - item.precio;
    if (vistos.has(complemento)) {
      return [vistos.get(complemento), item];
    }
    else {
      vistos.set(item.precio, item);
    }
    

  }
  return null;
}

  function productoEstrellaPorCiudad(ventas) {
    const conteo = new Map();

    for (const v of ventas) {
      const ciudad = v.ciudad.trim().toLowerCase();
      if (v.cantidad <= 0) continue;

      if (!conteo.has(ciudad)) {
        conteo.set(ciudad, new Map());
      }

      const frecuencias = conteo.get(ciudad);
      frecuencias.set(v.producto, (frecuencias.get(v.producto) ?? 0) + 1);
    }

    const ganadores = new Map();
    for (const [ciudad, frecuencias] of conteo) {
      let productoGanador = null;
      let mayorFrecuencia = 0;

      for (const [producto, frecuencia] of frecuencias) {
        if (frecuencia > mayorFrecuencia) {
          productoGanador = producto;
          mayorFrecuencia = frecuencia;
        }
      }

      ganadores.set(ciudad, productoGanador);
    }

    return ganadores;
  }
function primerClienteUnico(ventas){
  const apariciones = new Map();
   for(const v of ventas){
    if(v.cantidad <= 0)continue;
    if (apariciones.has(v.cliente)) {
      apariciones.set(v.cliente, apariciones.get(v.cliente) + 1);
    }else{
      apariciones.set(v.cliente, 1);
    }
   }
   for(const v of ventas){
    if(v.cantidad <= 0)continue;
    if(apariciones.get(v.cliente) === 1)return v.cliente;
   }
   return null;
   }


function mejorSemanaBruta(dias, k = 7) {
  if (!Number.isInteger(k) || k < 1 || k > dias.length) {
    return { total: 0, inicio: -1 };
  }

  let mejorTotal = -Infinity;
  let mejorInicio = 0;

  for (let inicio = 0; inicio <= dias.length - k; inicio++) {
    let total = 0;
    for (let dia = inicio; dia < inicio + k; dia++) {
      total += dias[dia];
    }

    if (total > mejorTotal) {
      mejorTotal = total;
      mejorInicio = inicio;
    }
  }

  return { total: mejorTotal, inicio: mejorInicio };
}

function mejorSemana(dias, k = 7) {
  if (!Number.isInteger(k) || k < 1 || k > dias.length) {
    return { total: 0, inicio: -1 };
  }

  let total = 0;
  for (let dia = 0; dia < k; dia++) {
    total += dias[dia];
  }

  let mejorTotal = total;
  let mejorInicio = 0;

  for (let dia = k; dia < dias.length; dia++) {
    total += dias[dia] - dias[dia - k];
    if (total > mejorTotal) {
      mejorTotal = total;
      mejorInicio = dia - k + 1;
    }
  }

  return { total: mejorTotal, inicio: mejorInicio };
}

function parMasCercano(catalogo, presupuesto) {
  if (catalogo.length < 2 || !Number.isFinite(presupuesto)) return null;

  const ordenados = [...catalogo].sort((a, b) => a.precio - b.precio);
  let izquierda = 0;
  let derecha = ordenados.length - 1;
  let mejorPar = null;
  let mejorSuma = -Infinity;

  while (izquierda < derecha) {
    const primero = ordenados[izquierda];
    const segundo = ordenados[derecha];
    const suma = primero.precio + segundo.precio;

    if (suma > presupuesto) {
      derecha--;
      continue;
    }

    if (suma === presupuesto) return [primero, segundo];

    if (suma > mejorSuma) {
      mejorSuma = suma;
      mejorPar = [primero, segundo];
    }
    izquierda++;
  }

  return mejorPar;
}

// ==========================================
// CASOS DE PRUEBA (Completo, 1 elemento, Vacío)
// ==========================================

/*const unElemento = [
  { id: 1, fecha: "2026-09-01", cliente: "C01", producto: "Origen Huila 500 g", ciudad: "Medellín", cantidad: 2, precio: 42000 }
];
const arregloVacio = [];

console.log("=== PRUEBAS totalVendido ===");
console.log("Arreglo completo:", totalVendido(ventas));
console.log("Un solo elemento:", totalVendido(unElemento));
console.log("Arreglo vacio:", totalVendido(arregloVacio));

console.log("\n=== PRUEBAS unidadesVendidas ===");
console.log("Arreglo completo:", unidadesVendidas(ventas));
console.log("Un solo elemento:", unidadesVendidas(unElemento));
console.log("Arreglo vacio:", unidadesVendidas(arregloVacio));

console.log("\n=== PRUEBAS ventaMayor ===");
console.log("Arreglo completo:", ventaMayor(ventas));
console.log("Un solo elemento:", ventaMayor(unElemento));
console.log("Arreglo vacio:", ventaMayor(arregloVacio));

console.log("\n=== PRUEBAS ticketPromedio ===");
console.log("Arreglo completo:", ticketPromedio(ventas));
console.log("Un solo elemento:", ticketPromedio(unElemento));
console.log("Arreglo vacio:", ticketPromedio(arregloVacio));

console.log("\n=== PRUEBAS ventasPorCiudad ===");
console.log("Arreglo completo (Medellin):", ventasPorCiudad(ventas, "Medellín"));
console.log("Un solo elemento (Medellin):", ventasPorCiudad(unElemento, "Medellín"));
console.log("Arreglo vacio (Medellin):", ventasPorCiudad(arregloVacio, "Medellín"));
*/

module.exports = {
  totalVendido, totalVendidoM, unidadesVendidas, unidadesVendidasM,
  ventaMayor, ticketPromedio, ventasPorCiudad, ventasPorCiudadM, valorVenta,
  totalPorCiudad, totalPorCiudadM, unidadesPorProducto, topProductosPorValor, ventasDelDia,
  clientesRecurrentes, totalCiudadCadena, totalCiudadUnaPasada, clientesRecurrentesSet,
  comprasPorCliente, clientesRecurrentesMap, comboRegaloFuerzaBruta, comboRegaloOptimizado,
  productoEstrellaPorCiudad, primerClienteUnico, mejorSemanaBruta, mejorSemana, parMasCercano
};


//console.log("Calculando total vendido usando metodo Reduce: ", totalVendidoM(ventas));
//console.log("Calculando unidades vendidas usando metodo Reduce: ", unidadesVendidasM(ventas));
//console.log("Calculando ventas por ciudad usando metodo Reduce: ", ventasPorCiudadM(ventas,"medellín"));
