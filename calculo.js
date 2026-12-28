// Montos en céntimos enteros. Fechas 'AAAA-MM-DD' y recibos 'AAAA-MM' (mes en que cierran), siempre como texto.
const Calculo = (() => {
  const dos = n => String(n).padStart(2, '0');
  const diasDelMes = mes => new Date(Date.UTC(+mes.slice(0, 4), +mes.slice(5), 0)).getUTCDate();
  const fechaEn = (mes, dia) => `${mes}-${dos(Math.min(dia, diasDelMes(mes)))}`;

  function sumarMeses(mes, n) {
    const t = +mes.slice(0, 4) * 12 + +mes.slice(5) - 1 + n;
    return `${Math.floor(t / 12)}-${dos(t % 12 + 1)}`;
  }
  const mesesEntre = (a, b) => (+b.slice(0, 4) - +a.slice(0, 4)) * 12 + +b.slice(5) - +a.slice(5);

  function sumarDias(fecha, n) {
    const d = new Date(fecha + 'T00:00:00Z');
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  }
  const diasEntre = (a, b) => (Date.parse(b) - Date.parse(a)) / 864e5;

  function reciboDe(fecha, cierre) {
    const mes = fecha.slice(0, 7);
    return fecha <= fechaEn(mes, cierre) ? mes : sumarMeses(mes, 1);
  }
  const rango = (recibo, cierre) => ({
    desde: sumarDias(fechaEn(sumarMeses(recibo, -1), cierre), 1),
    hasta: fechaEn(recibo, cierre),
  });
  // Si el día de pago no es posterior al de cierre, cae en el mes siguiente.
  const fechaPago = (recibo, cierre, pago) => fechaEn(pago > cierre ? recibo : sumarMeses(recibo, 1), pago);

  // Los céntimos que sobran van en las primeras cuotas.
  const montoCuota = (monto, cuotas, i) => Math.floor(monto / cuotas) + (i <= monto % cuotas ? 1 : 0);

  function cargos(compras, recibo, cierre) {
    return compras
      .map(compra => ({ compra, cuota: mesesEntre(reciboDe(compra.fecha, cierre), recibo) + 1 }))
      .filter(c => c.cuota >= 1 && c.cuota <= c.compra.cuotas)
      .map(c => ({ ...c, monto: montoCuota(c.compra.monto, c.compra.cuotas, c.cuota) }))
      .reverse()
      .sort((a, b) => b.compra.fecha.localeCompare(a.compra.fecha));
  }
  const total = lista => lista.reduce((s, c) => s + c.monto, 0);

  function leerMonto(texto) {
    let t = texto.replace(/^\s*S\/\.?/i, '').replace(/\s/g, '');
    if (/^[1-9]\d{0,2}(,\d{3})+(\.\d{1,2})?$/.test(t)) t = t.replace(/,/g, '');
    else if (/^[1-9]\d{0,2}(\.\d{3})+(,\d{1,2})?$/.test(t)) t = t.replace(/\./g, '').replace(',', '.');
    else if (/^(\d+([.,]\d{0,2})?|[.,]\d{1,2})$/.test(t)) t = t.replace(',', '.');
    else return null;
    const centimos = Math.round(Number(t) * 100);
    return montoValido(centimos) ? centimos : null;
  }

  const entero = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;
  const montoValido = n => entero(n, 1, 999999999);
  const fechaValida = f => typeof f === 'string' && /^20\d\d-(0[1-9]|1[0-2])-\d\d$/.test(f)
    && +f.slice(8) >= 1 && +f.slice(8) <= diasDelMes(f.slice(0, 7));

  const datosValidos = d => !!d && d.version === 1 && entero(d.cierre, 1, 31)
    && (d.pago === null || entero(d.pago, 1, 31)) && Array.isArray(d.compras)
    && d.compras.every(c => !!c && typeof c.id === 'string' && montoValido(c.monto)
      && typeof c.detalle === 'string' && fechaValida(c.fecha) && entero(c.cuotas, 1, 48))
    && new Set(d.compras.map(c => c.id)).size === d.compras.length;

  return { sumarMeses, diasEntre, reciboDe, rango, fechaPago, montoCuota, cargos, total, leerMonto, fechaValida, datosValidos };
})();
if (typeof module !== 'undefined') module.exports = Calculo;
