const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('./calculo.js');

test('la compra del día de cierre entra; la del día siguiente pasa al próximo recibo', () => {
  assert.equal(C.reciboDe('2027-01-05', 5), '2027-01');
  assert.equal(C.reciboDe('2027-01-06', 5), '2027-02');
});
test('cruce de año', () => {
  assert.equal(C.reciboDe('2026-12-28', 5), '2027-01');
  assert.equal(C.sumarMeses('2027-01', -1), '2026-12');
  assert.equal(C.sumarMeses('2026-11', 14), '2028-01');
});
test('cierre 31 en meses cortos', () => {
  assert.equal(C.reciboDe('2027-02-28', 31), '2027-02');
  assert.equal(C.reciboDe('2027-03-01', 31), '2027-03');
  assert.deepEqual(C.rango('2027-02', 31), { desde: '2027-02-01', hasta: '2027-02-28' });
});
test('rango del recibo', () => {
  assert.deepEqual(C.rango('2027-01', 5), { desde: '2026-12-06', hasta: '2027-01-05' });
});
test('las cuotas suman exactamente el monto', () => {
  assert.deepEqual([1, 2, 3].map(i => C.montoCuota(10000, 3, i)), [3334, 3333, 3333]);
  for (const [m, n] of [[1, 48], [99999, 7], [12345, 12]]) {
    let s = 0;
    for (let i = 1; i <= n; i++) s += C.montoCuota(m, n, i);
    assert.equal(s, m);
  }
});
test('cargos y total por recibo', () => {
  const compras = [
    { id: 'a', monto: 8670, detalle: 'Super', fecha: '2026-12-27', cuotas: 1 },
    { id: 'b', monto: 30000, detalle: 'Zapatillas', fecha: '2026-12-20', cuotas: 3 },
  ];
  assert.equal(C.total(C.cargos(compras, '2027-01', 5)), 18670);
  assert.equal(C.total(C.cargos(compras, '2027-03', 5)), 10000);
  assert.equal(C.cargos(compras, '2027-03', 5)[0].cuota, 3);
  assert.deepEqual(C.cargos(compras, '2027-04', 5), []);
  assert.deepEqual(C.cargos(compras, '2026-12', 5), []);
});
test('lectura de montos', () => {
  for (const [t, v] of [['86.70', 8670], ['86,7', 8670], ['1,234.50', 123450], ['1.234,50', 123450],
    ['1,234', 123400], ['S/ 20', 2000], ['.5', 50], ['0', null], ['-5', null], ['abc', null], ['', null], ['1.2345', null], ['12,34,5', null]])
    assert.equal(C.leerMonto(t), v, t);
});
test('fecha de pago', () => {
  assert.equal(C.fechaPago('2027-01', 5, 25), '2027-01-25');
  assert.equal(C.fechaPago('2027-01', 25, 5), '2027-02-05');
  assert.equal(C.fechaPago('2027-02', 5, 31), '2027-02-28');
});
test('validación de respaldo', () => {
  const ok = { version: 1, cierre: 5, pago: null, compras: [{ id: 'a', monto: 1, detalle: 'x', fecha: '2027-01-01', cuotas: 1 }] };
  assert.equal(C.datosValidos(ok), true);
  assert.equal(C.datosValidos(null), false);
  assert.equal(C.datosValidos({ ...ok, cierre: 0 }), false);
  assert.equal(C.datosValidos({ ...ok, compras: [...ok.compras, ...ok.compras] }), false);
  for (const malo of [{ monto: 1.5 }, { monto: -1 }, { fecha: '2027-02-30' }, { cuotas: 49 }, { detalle: 3 }])
    assert.equal(C.datosValidos({ ...ok, compras: [{ ...ok.compras[0], ...malo }] }), false, JSON.stringify(malo));
});
