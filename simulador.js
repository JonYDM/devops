// Simulador del laboratorio Docker + ECR. NO ejecuta AWS ni Docker.
// Uso: node simulador.js          (avanza con Enter)
//      node simulador.js --auto   (sin pausas)
const fs = require('fs');
const path = require('path');
const readline = require('readline');

const AUTO = process.argv.includes('--auto');
const OUT = path.join(__dirname, 'lab-simulado');

// Datos FALSOS
const CUENTA = '123456789012';
const REGION = 'us-east-1';
const REPO = 'mi-app';
const ECR = `${CUENTA}.dkr.ecr.${REGION}.amazonaws.com`;
const CLAVES = {
  AWS_ACCESS_KEY_ID: 'AKIAIOSFODNN7EXAMPLE',
  AWS_SECRET_ACCESS_KEY: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY',
  AWS_DEFAULT_REGION: REGION,
};

const archivos = {
  'app.js': `const http = require('http');
http.createServer((req, res) => res.end('Hola desde el contenedor\\n')).listen(3000);
`,
  'package.json': JSON.stringify({ name: REPO, version: '1.0.0', main: 'app.js', scripts: { start: 'node app.js' } }, null, 2) + '\n',
  Dockerfile: `FROM node:20-alpine
WORKDIR /app
COPY package.json .
COPY app.js .
EXPOSE 3000
CMD ["npm", "start"]
`,
  '.env.simulado': Object.entries(CLAVES).map(([k, v]) => `${k}=${v}`).join('\n') + '\n',
};

const pasos = [
  {
    titulo: '1. Verificar identidad',
    cmd: 'aws sts get-caller-identity',
    nota: 'Confirma que CloudShell usa tu cuenta.',
    salida: JSON.stringify({ UserId: 'AIDAEXAMPLE', Account: CUENTA, Arn: `arn:aws:iam::${CUENTA}:user/estudiante` }, null, 2),
  },
  {
    titulo: '2. Crear archivos de la app',
    cmd: 'nano app.js package.json Dockerfile',
    nota: 'Se escriben en lab-simulado/.',
    accion: () => {
      fs.mkdirSync(OUT, { recursive: true });
      for (const [n, c] of Object.entries(archivos)) fs.writeFileSync(path.join(OUT, n), c);
      return 'Creados: ' + Object.keys(archivos).join(', ');
    },
  },
  {
    titulo: '3. Construir la imagen',
    cmd: `docker build -t ${REPO} .`,
    nota: 'Lee el Dockerfile y crea la imagen.',
    salida: `[+] Building 4.1s (8/8) FINISHED\n => naming to docker.io/library/${REPO}:latest`,
  },
  {
    titulo: '4. Probar en local',
    cmd: `docker run -d -p 8080:3000 ${REPO}  &&  curl localhost:8080`,
    nota: 'Puerto host 8080 -> contenedor 3000.',
    salida: 'a1b2c3d4e5f6\nHola desde el contenedor',
  },
  {
    titulo: '5. Crear repositorio en ECR',
    cmd: `aws ecr create-repository --repository-name ${REPO} --region ${REGION}`,
    nota: 'Es el almacén de tu imagen en AWS.',
    salida: JSON.stringify({ repository: { repositoryName: REPO, repositoryUri: `${ECR}/${REPO}` } }, null, 2),
  },
  {
    titulo: '6. Login de Docker a ECR',
    cmd: `aws ecr get-login-password --region ${REGION} | docker login --username AWS --password-stdin ${ECR}`,
    nota: 'El token dura 12 horas.',
    salida: 'Login Succeeded',
  },
  {
    titulo: '7. Etiquetar la imagen',
    cmd: `docker tag ${REPO}:latest ${ECR}/${REPO}:latest`,
    nota: 'El nombre debe coincidir con el repositorio.',
    salida: '(sin salida = correcto)',
  },
  {
    titulo: '8. Subir la imagen',
    cmd: `docker push ${ECR}/${REPO}:latest`,
    nota: 'Envía la imagen a ECR.',
    salida: `latest: digest: sha256:abc123... size: 1573`,
  },
  {
    titulo: '9. Verificar en ECR',
    cmd: `aws ecr list-images --repository-name ${REPO}`,
    nota: 'Debe aparecer el tag latest.',
    salida: JSON.stringify({ imageIds: [{ imageTag: 'latest' }] }, null, 2),
  },
  {
    titulo: '10. Limpiar recursos',
    cmd: `aws ecr delete-repository --repository-name ${REPO} --force\ndocker stop a1b2c3d4e5f6 && docker rm a1b2c3d4e5f6`,
    nota: 'Evita cobros y desorden.',
    salida: 'Repositorio y contenedor eliminados (simulado).',
  },
];

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const esperar = (m) => (AUTO ? Promise.resolve() : new Promise((r) => rl.question(m, r)));

(async () => {
  console.log('=== SIMULADOR: Docker + ECR desde CloudShell (todo falso) ===');
  console.log('\nClaves simuladas (no sirven):');
  for (const [k, v] of Object.entries(CLAVES)) console.log(`  export ${k}=${v}`);

  for (const p of pasos) {
    console.log(`\n--- ${p.titulo} ---`);
    console.log(`Nota: ${p.nota}`);
    await esperar('Enter para ver el comando... ');
    console.log(`$ ${p.cmd}`);
    await esperar('Enter para "ejecutar"... ');
    console.log(p.accion ? p.accion() : p.salida);
  }
  console.log('\nListo. Revisa los archivos en: ' + OUT);
  rl.close();
})();
