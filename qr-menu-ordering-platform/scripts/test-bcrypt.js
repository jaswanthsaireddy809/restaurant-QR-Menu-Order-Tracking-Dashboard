const { hash, compare } = require('bcryptjs');
const pw = 'admin123';

async function main() {
  console.time('Hashing with cost 12...');
  const start = Date.now();
  const hash12 = await hash(pw, 12);
  console.log('Cost 12:', Date.now() - start, 'ms');
  console.timeEnd('Hashing cost 12');
  console.time('Hashing with cost 4...');
  const start2 = Date.now();
  const hash4 = await hash(pw, 4);
  console.log('Cost 4:', Date.now() - start2, 'ms');
  console.timeEnd('Hashing cost 4');
  console.time('Hashing with cost 3...');
  const start3 = Date.now();
  const hash3 = await hash(pw, 3);
  console.log('Cost 3:', Date.now() - start3, 'ms');
  console.timeEnd('Hashing cost 3');
  process.exit(0);
}

main();