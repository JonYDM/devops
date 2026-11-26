// Practica en terminal. Contenido compartido con la web (web/datos.js).
// Uso: node simulador.js            (lista modulos)
//      node simulador.js ec2        (practica un modulo)
// Escribe el comando. Enter vacio = pista (siguiente palabra). "auto" = autocompletar.
const readline = require('readline');
const { MODULOS } = require('./web/datos.js');

const norm = s => s.split('\n').filter(l => !l.trim().startsWith('#')).join(' ').replace(/\s+/g, ' ').trim();
const id = process.argv[2];
const mod = MODULOS.find(m => m.id === id);

if (!mod) {
  console.log('Modulos disponibles:\n');
  MODULOS.forEach(m => console.log(`  node simulador.js ${m.id.padEnd(7)} ${m.nombre}`));
  process.exit(0);
}

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const ask = q => new Promise(r => rl.question(q, r));
const tabla = rows => rows.forEach(([a, b]) => console.log(`   ${a}  ->  ${b}`));

async function explicar(p) {
  if (p.o) console.log('\n' + p.o);
  console.log('\nQue significa cada parte:'); tabla(p.partes);
  console.log('\nPor que: ' + p.por);
  console.log('Si falla: ' + p.err);
  console.log('Pregunta: ' + p.q);
  await ask('(Enter para ver la respuesta) ');
  console.log('Respuesta: ' + p.a);
}

(async () => {
  console.log(`\n=== ${mod.nombre} ===`);
  if (mod.quiz) {
    for (let i = 0; i < mod.quiz.length; i++) {
      const [nivel, q, a] = mod.quiz[i];
      console.log(`\n[${nivel}] ${i + 1}/${mod.quiz.length}  ${q}`);
      await ask('(Enter para ver la respuesta) ');
      console.log('R: ' + a);
    }
  } else {
    for (let i = 0; i < mod.pasos.length; i++) {
      const p = mod.pasos[i];
      console.log(`\n--- Paso ${i + 1}/${mod.pasos.length}: ${p.t} ---`);
      console.log(p.por);
      console.log('TIP: ' + p.tip);
      if (p.consola) {
        console.log('\n(Consola web, no se escribe)\n' + p.c);
        await ask('Enter cuando lo hayas hecho... ');
        await explicar(p);
        continue;
      }
      const esperado = norm(p.c), toks = esperado.split(' ');
      for (;;) {
        const r = (await ask('\n$ ')).trim();
        if (r === 'auto') { console.log(p.c); break; }
        if (r === '') {
          console.log('Pista: ' + toks.slice(0, 1).join(' ') + ' ...'); continue;
        }
        if (norm(r) === esperado) { console.log('Correcto.'); break; }
        const t = norm(r).split(' '); let k = 0;
        while (k < t.length && t[k] === toks[k]) k++;
        console.log(`No coincide. Las primeras ${k} palabras van bien. Siguiente palabra: "${toks[k] || ''}" (escribe auto para ver todo)`);
      }
      await explicar(p);
    }
  }
  console.log('\nListo.');
  rl.close();
})();
