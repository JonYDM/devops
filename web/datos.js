// Contenido del simulador, basado en Apuntes_DevOps.md (Notion de la clase).
// Todos los datos (IP, llaves, contrasenas) son FALSOS.
// Campo consola:true = accion en la consola web de AWS (no es un comando).
const IP = '54.210.33.17';
const DNS = 'ec2-54-210-33-17.compute-1.amazonaws.com';

const DOCKERFILE_BACK = `# Etapa 1: Build
FROM maven:3.9-eclipse-temurin-26 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn dependency:go-offline -B
COPY src ./src
RUN mvn clean package -DskipTests

# Etapa 2: Runtime
FROM eclipse-temurin:25-jre-jammy
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]`;

const DOCKERFILE_FRONT = `# Etapa 1: Build
FROM node:24.22.1-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Etapa 2: Runtime
FROM nginx:alpine AS runtime
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]`;

const LINEAS_BACK = [
  ['AS build', 'Nombra la etapa 1 para poder copiar cosas de ella despues.'],
  ['FROM maven...', 'Imagen con Maven y JDK para COMPILAR.'],
  ['COPY pom.xml . + mvn dependency:go-offline', 'Descarga dependencias primero. Si solo cambias codigo, Docker reutiliza esta capa (cache).'],
  ['mvn clean package -DskipTests', 'Genera el .jar sin correr pruebas.'],
  ['FROM eclipse-temurin:25-jre-jammy', 'Etapa 2: imagen liviana con solo el JRE para EJECUTAR.'],
  ['COPY --from=build ...', 'Toma solo el .jar de la etapa 1. El resto se descarta y la imagen final queda pequena.'],
  ['ENTRYPOINT [...]', 'Comando que arranca la app.']
];
const LINEAS_FRONT = [
  ['npm ci', 'Instala dependencias exactas del package-lock.json.'],
  ['npm run build', 'Genera los archivos estaticos en /app/dist.'],
  ['FROM nginx:alpine', 'Etapa 2: servidor web liviano.'],
  ['COPY --from=build /app/dist ...', 'Pone los archivos compilados donde Nginx los sirve.'],
  ['CMD nginx -g "daemon off;"', 'Nginx en primer plano: si se va a segundo plano, el contenedor se cierra.']
];

const MODULOS = [
{
  id: 'ec2', nombre: '1. EC2 y conexion SSH', desc: 'Crear la instancia y conectarte.',
  pasos: [
  { t: 'Crear la instancia EC2', consola: true,
    c: 'Laboratorio AWS > buscar "EC2" > Lanzar instancia',
    partes: [['Nombre', 'Uno que identifique tu instancia.'], ['AMI', 'Ubuntu Server 24.04 LTS (con etiqueta "Apto para la capa gratuita").'], ['Tipo de instancia', 't3.micro (el predeterminado).'], ['Par de claves', 'Crear uno nuevo, tipo RSA. .pem en Mac/Linux, .ppk en Windows con PuTTY.'], ['Red', 'Permitir SSH desde 0.0.0.0/0 y "Crear grupo de seguridad".'], ['Almacenamiento', '64 GiB, un solo volumen.']],
    por: 'EC2 es un servidor virtual en la nube. La AMI define el sistema base y el tipo de instancia define CPU y memoria.',
    tip: 'Guarda bien el archivo de la llave: solo existe una. Si se pierde, pierdes el acceso a la instancia.',
    err: 'Si cobra creditos de mas, probablemente elegiste algo sin la etiqueta de capa gratuita.',
    q: 'Cual es la diferencia entre AMI y tipo de instancia?', a: 'La AMI es la base de software (sistema operativo y configuracion). El tipo de instancia define los recursos de computo: CPU y memoria.',
    o: 'Instancia lanzada. Estado: En ejecucion.' },
  { t: 'Permisos de la llave (Mac/Linux)', c: 'chmod 400 mi-llave.pem',
    partes: [['chmod', 'Cambia permisos de un archivo.'], ['400', 'Solo tu usuario puede leerlo; nadie escribe ni ejecuta.'], ['mi-llave.pem', 'Tu archivo de llave. Ejecutalo en la carpeta donde esta.']],
    por: 'SSH rechaza llaves privadas que otros usuarios del equipo puedan leer.',
    tip: 'Hazlo una sola vez por llave.',
    err: '"UNPROTECTED PRIVATE KEY FILE": no hiciste el chmod 400.',
    q: 'Por que se usa chmod 400 en la llave?', a: 'Para que solo tu usuario pueda leerla. SSH rechaza llaves con permisos abiertos.',
    o: '(sin salida = correcto)' },
  { t: 'Conectar por SSH', c: 'ssh -i mi-llave.pem ubuntu@' + DNS,
    partes: [['ssh', 'Cliente de conexion remota segura.'], ['-i mi-llave.pem', 'Identity file: la llave privada para autenticarte.'], ['ubuntu', 'Usuario por defecto en Ubuntu (ec2-user en Amazon Linux).'], [DNS, 'DNS publico: lo ves en EC2 > Instancia > Conectar > Cliente SSH.']],
    por: 'Te da una terminal dentro de tu servidor para instalar y ejecutar cosas.',
    tip: 'La primera vez pregunta por la huella del servidor: escribe yes. Para salir, escribe exit.',
    err: '"Connection timed out": la instancia esta detenida, o el grupo de seguridad no permite el puerto 22.',
    q: 'Que comando cierra la conexion SSH?', a: 'exit',
    o: 'The authenticity of host can not be established.\nAre you sure you want to continue connecting (yes/no)? yes\nubuntu@ip-172-31-5-20:~$' },
  { t: 'Conectar con PuTTY (Windows)', consola: true,
    c: 'PuTTYgen > Load (All Files) > .pem > Save private key (.ppk)\nPuTTY > Host Name > Connection > SSH > Auth > Credentials > Browse .ppk > Open',
    partes: [['PuTTYgen', 'Convierte tu .pem a .ppk (el formato de PuTTY).'], ['Host Name', 'IP publica o DNS de tu instancia.'], ['Port 22 / SSH', 'Puerto y tipo de conexion.'], ['Credentials', 'Aqui eliges el archivo .ppk (solo en el primer campo).'], ['Saved Sessions', 'Guarda la configuracion para no repetirla.'], ['Usuario', 'ubuntu en Ubuntu Server.']],
    por: 'Windows no trae el flujo .pem + chmod. PuTTY hace de cliente SSH y necesita .ppk.',
    tip: 'Si creaste el par de llaves como .ppk desde el inicio, te saltas PuTTYgen.',
    err: 'Si no te deja elegir el .pem en PuTTYgen, cambia el filtro de archivos a All Files (*.*).',
    q: 'Para que sirve PuTTYgen?', a: 'Importa una llave .pem y la guarda como .ppk para usarla con PuTTY.',
    o: 'login as: ubuntu\nubuntu@ip-172-31-5-20:~$' },
  { t: 'Abrir el puerto 8080 (grupo de seguridad)', consola: true,
    c: 'EC2 > Instancia > Seguridad > Grupo de seguridad > Editar reglas de entrada > Agregar regla',
    partes: [['Tipo', 'TCP personalizado.'], ['Intervalo de puertos', '8080.'], ['Origen', 'Anywhere-IPv4 (0.0.0.0/0).'], ['Descripcion', 'Jenkins (o el nombre del servicio).'], ['Guardar reglas', 'Aplica el cambio.']],
    por: 'El grupo de seguridad es el firewall de la instancia. Sin una regla de entrada para el puerto, nada de afuera llega al servicio.',
    tip: 'Aqui abres puertos para Jenkins, el front o el back.',
    err: 'Servicio corriendo pero no abre en el navegador: casi siempre falta la regla del puerto.',
    q: 'Que define una regla de entrada?', a: 'Protocolo, puerto y origen del trafico permitido hacia la instancia.',
    o: 'Regla agregada: TCP 8080 desde 0.0.0.0/0 (Jenkins).' },
  { t: 'Al terminar: detener todo', consola: true,
    c: 'EC2 > Instancias > Estado de la instancia > Detener\nLaboratorio > End Lab / detener',
    partes: [['Detener instancia', 'Estado debe decir "Detenida".'], ['Detener laboratorio', 'Si queda encendido gasta creditos.']],
    por: 'Los creditos de AWS Academy son limitados.',
    tip: 'Al volver a iniciar, la IP publica puede cambiar. Revisala antes de conectarte.',
    err: 'Si no conecta al dia siguiente, revisa que la instancia este en ejecucion y la IP actual.',
    q: 'Por que hay que detener instancia y laboratorio?', a: 'Porque mientras esten encendidos consumen los creditos.',
    o: 'Estado: Detenida.' }
  ]
},
{
  id: 'inst', nombre: '2. Instalar Git, Docker y Jenkins', desc: 'Configurar la instancia por SSH.',
  pasos: [
  { t: 'Instalar Git', c: 'sudo apt update\nsudo apt install -y git\ngit --version',
    partes: [['sudo', 'Ejecuta como administrador.'], ['apt update', 'Actualiza la lista de paquetes disponibles.'], ['apt install -y git', 'Instala Git; -y responde "si" automaticamente.'], ['git --version', 'Verifica la instalacion.']],
    por: 'Git baja el codigo de tus repositorios a la instancia.',
    tip: 'Siempre haz apt update antes de instalar.',
    err: '"Unable to locate package": falto apt update.',
    q: 'Para que sirve git --version?', a: 'Para comprobar que Git quedo instalado.',
    o: 'git version 2.43.0' },
  { t: 'Docker: dependencias y clave oficial',
    c: 'sudo apt install -y ca-certificates curl gnupg lsb-release\nsudo install -m 0755 -d /etc/apt/keyrings\nsudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc\nsudo chmod a+r /etc/apt/keyrings/docker.asc',
    partes: [['ca-certificates curl gnupg', 'Herramientas para descargar y verificar firmas.'], ['install -m 0755 -d', 'Crea la carpeta de llaves con permisos.'], ['curl -fsSL ... -o', 'Descarga la clave GPG de Docker.'], ['chmod a+r', 'Todos pueden leer la clave.']],
    por: 'Agregas el repositorio oficial de Docker y la clave con la que verificas que los paquetes son autenticos.',
    tip: 'Copia los comandos tal cual de tu nota; una letra mal rompe la instalacion.',
    err: 'Error de firma (GPG): la clave no se descargo bien. Repite el curl.',
    q: 'Para que se registra la clave GPG de Docker?', a: 'Para verificar que los paquetes del repositorio son autenticos.',
    o: '(sin salida = correcto)' },
  { t: 'Docker: agregar repositorio e instalar',
    c: 'echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo $VERSION_CODENAME) stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null\nsudo apt update\nsudo apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin',
    partes: [['echo "deb ..."', 'Escribe la linea del repositorio de Docker.'], ['| sudo tee ...docker.list', 'Guarda esa linea en el archivo de repositorios.'], ['apt update', 'Ahora si ve los paquetes de Docker.'], ['docker-ce', 'Docker Engine.'], ['docker-ce-cli', 'Docker CLI.'], ['containerd.io', 'Runtime de contenedores.'], ['docker-compose-plugin', 'Docker Compose.']],
    por: 'Instala el Engine, el CLI y Compose desde la fuente oficial.',
    tip: 'Los apuntes escriben el comando con una variable en varias lineas; copialo desde la nota.',
    err: '"Unable to locate package docker-ce": el repositorio no se agrego. Repite el paso y el apt update.',
    q: 'Cual es la diferencia entre Docker CLI y Docker Engine?', a: 'El CLI recibe tus comandos y se los envia al Engine. El Engine (daemon dockerd) hace el trabajo.',
    o: 'Setting up docker-ce ...\nSetting up docker-compose-plugin ...' },
  { t: 'Docker sin sudo', c: 'sudo usermod -aG docker $USER\nexit\n# vuelve a conectarte por SSH\ndocker run hello-world',
    partes: [['usermod -aG docker', 'Agrega un usuario al grupo docker.'], ['$USER', 'Tu usuario actual.'], ['exit + reconectar', 'Necesario para que el grupo se aplique.'], ['docker run hello-world', 'Prueba que Docker funciona.']],
    por: 'Evita escribir sudo en cada comando de Docker.',
    tip: 'Sin cerrar y volver a abrir la sesion, el cambio no se aplica.',
    err: '"permission denied ... docker.sock": no reconectaste la sesion.',
    q: 'Por que hay que reconectarse tras usermod?', a: 'Porque el cambio de grupo se aplica al iniciar una sesion nueva.',
    o: 'Hello from Docker!\nThis message shows that your installation appears to be working correctly.' },
  { t: 'Jenkins: instalar Java', c: 'sudo apt update\nsudo apt install fontconfig openjdk-21-jre\njava -version',
    partes: [['openjdk-21-jre', 'Java 21, que Jenkins necesita.'], ['fontconfig', 'Dependencia de fuentes.'], ['java -version', 'Debe mostrar la version 21.']],
    por: 'Jenkins esta hecho en Java y no arranca sin el.',
    tip: 'Si java -version no muestra 21, no sigas.',
    err: '"java: command not found": no se instalo el JRE.',
    q: 'Que version de Java ocupa Jenkins en tus apuntes?', a: 'Java 21 (openjdk-21-jre).',
    o: 'openjdk version "21.0.4"' },
  { t: 'Jenkins: repositorio e instalacion',
    c: 'sudo wget -O /etc/apt/keyrings/jenkins-keyring.asc https://pkg.jenkins.io/debian-stable/jenkins.io-2026.key\necho "deb [signed-by=/etc/apt/keyrings/jenkins-keyring.asc] https://pkg.jenkins.io/debian-stable binary/" | sudo tee /etc/apt/sources.list.d/jenkins.list > /dev/null\nsudo apt update\nsudo apt install jenkins',
    partes: [['wget -O ... .asc', 'Descarga la clave de Jenkins.'], ['echo "deb ..." | sudo tee', 'Agrega el repositorio estable (LTS).'], ['apt update', 'Refresca paquetes.'], ['apt install jenkins', 'Instala Jenkins.']],
    por: 'Misma idea que con Docker: clave, repositorio, update, instalar.',
    tip: 'En tu nota, la comilla de cierre del echo esta antes de la URL. La forma correcta lleva la URL dentro de las comillas, como aqui. Compara antes de copiar.',
    err: 'Si apt update da error de repositorio, revisa que la linea de jenkins.list tenga bien las comillas.',
    q: 'Que version de Jenkins se instala?', a: 'La LTS (repositorio debian-stable).',
    o: 'Setting up jenkins ...' },
  { t: 'Jenkins: iniciar y verificar', c: 'sudo systemctl start jenkins\nsudo systemctl status jenkins\nsudo lsof -i -P -n | grep java',
    partes: [['systemctl start jenkins', 'Inicia el servicio.'], ['systemctl status jenkins', 'Muestra si esta activo (running).'], ['lsof -i -P -n', 'Lista conexiones y puertos abiertos.'], ['| grep java', 'Filtra solo las de Java (Jenkins).']],
    por: 'Confirma que Jenkins corre y en que puerto escucha.',
    tip: 'Debes ver TCP *:8080 (LISTEN). Luego abre http://' + IP + ':8080 desde tu navegador.',
    err: 'Corre pero no abre desde fuera: falta la regla del puerto 8080 en el grupo de seguridad.',
    q: 'Jenkins esta escuchando en 8080 pero no abre desde el navegador. Que revisas?', a: 'La IP publica de EC2 y la regla de entrada del puerto 8080 en el grupo de seguridad.',
    o: 'Active: active (running)\njava  1234 jenkins  TCP *:8080 (LISTEN)' },
  { t: 'Jenkins: configuracion inicial', consola: true,
    c: 'sudo cat /var/lib/jenkins/secrets/initialAdminPassword\nNavegador > http://' + IP + ':8080',
    partes: [['sudo cat <ruta>', 'Lee la contrasena inicial. Usa la ruta que muestra la pantalla en rojo.'], ['Install suggested plugins', 'Instala los plugins recomendados.'], ['Crear usuario admin', 'Usa un correo real.'], ['Instance Configuration', 'Deja la URL por defecto y Save and finish.'], ['Plugins > Available plugins', 'Instala el plugin de GitHub para webhooks.']],
    por: 'Deja Jenkins listo. El webhook de GitHub avisa a Jenkins cuando hay cambios para iniciar un pipeline.',
    tip: 'La ruta anterior es la habitual en Linux; la pantalla de Jenkins muestra la tuya.',
    err: 'No te acuerdas de la contrasena inicial: vuelve a ejecutar el cat con sudo.',
    q: 'Que relacion hay entre GitHub, webhook y Jenkins?', a: 'GitHub avisa por webhook cuando ocurre un evento (por ejemplo, un push) y Jenkins lo usa para iniciar un proceso automatizado, como un pipeline.',
    o: 'Jenkins desbloqueado.' }
  ]
},
{
  id: 'docker', nombre: '3. Comandos Docker', desc: 'Imagenes, contenedores, redes y volumenes.',
  pasos: [
  { t: 'Construir una imagen', c: 'docker build -t mi-app:latest .',
    partes: [['docker build', 'Construye una imagen desde un Dockerfile.'], ['-t mi-app:latest', 'Tag: nombre y version. Ej: backend:v1.0, mysql:8.0.'], ['.', 'Ruta donde esta el Dockerfile (la carpeta actual).']],
    por: 'La imagen es la plantilla de solo lectura de la que salen los contenedores.',
    tip: 'Si no pones version, Docker usa latest.',
    err: '"Dockerfile not found": estas en otra carpeta.',
    q: 'Que significa -t en docker build?', a: 'Asigna el tag (nombre:version) a la imagen.',
    o: '[+] Building 4.1s\n => naming to docker.io/library/mi-app:latest' },
  { t: 'Ver y borrar imagenes', c: 'docker images\ndocker rmi mi-app:latest',
    partes: [['docker images', 'Lista imagenes locales.'], ['docker rmi', 'Elimina una imagen (id o tag).']],
    por: 'Mantiene el disco ordenado.',
    tip: 'Puedes borrar varias en un comando: docker rmi id1 id2.',
    err: '"image is being used": hay un contenedor que la usa. Borra antes el contenedor.',
    q: 'Cual es la diferencia entre imagen y contenedor?', a: 'La imagen es una plantilla de solo lectura. El contenedor es una instancia ejecutable de esa imagen, con una capa escribible.',
    o: 'REPOSITORY  TAG     IMAGE ID\nmi-app      latest  a1b2c3d4e5f6\nUntagged: mi-app:latest' },
  { t: 'Crear un contenedor', c: 'docker run -d -p 80:80 --name web mi-app:latest',
    partes: [['docker run', 'Crea y arranca un contenedor.'], ['-d', 'Detached: corre en segundo plano.'], ['-p 80:80', 'Puerto del host : puerto del contenedor.'], ['--name web', 'Nombre unico del contenedor.'], ['mi-app:latest', 'Imagen a usar.']],
    por: 'Mapear el puerto conecta el trafico del host con el servicio de adentro.',
    tip: 'Izquierda: host. Derecha: contenedor. Las banderas se pueden combinar.',
    err: '"port is already allocated": el puerto del host esta ocupado.',
    q: 'Que hace el modo detached (-d)?', a: 'Ejecuta el contenedor en segundo plano y no deja la terminal pegada a su salida.',
    o: '9f8e7d6c5b4a' },
  { t: 'Ver, detener, iniciar y borrar', c: 'docker ps\ndocker ps -a\ndocker stop web\ndocker start web\ndocker stop web\ndocker rm web',
    partes: [['docker ps', 'Solo contenedores encendidos.'], ['docker ps -a', 'Todos, incluso detenidos.'], ['stop / start', 'Detiene / inicia un contenedor existente.'], ['rm', 'Elimina un contenedor detenido.'], ['docker inspect <id>', 'Muestra su configuracion completa.']],
    por: 'Es el ciclo de vida basico de un contenedor.',
    tip: 'Puedes usar id o nombre, y varios a la vez.',
    err: '"container is running": detenlo antes de borrar.',
    q: 'Que diferencia hay entre docker ps y docker ps -a?', a: 'ps muestra solo los encendidos; ps -a muestra todos, tambien los detenidos.',
    o: 'CONTAINER ID  IMAGE         STATUS         NAMES\n9f8e7d6c5b4a  mi-app:latest Up 5 seconds   web' },
  { t: 'Crear una red', c: 'docker network create mi-red\ndocker network ls',
    partes: [['network create', 'Crea una red de Docker.'], ['network ls', 'Lista redes.'], ['--driver <tipo>', 'Opcional: elige el driver.']],
    por: 'En una red personalizada, los contenedores se encuentran por nombre gracias al DNS de Docker.',
    tip: 'Crea la red antes que los contenedores.',
    err: 'Si dos contenedores no se ven, probablemente no estan en la misma red.',
    q: 'Que es una red de Docker?', a: 'Un canal que permite que los contenedores conectados se comuniquen entre si y, segun su configuracion, con otros equipos o Internet.',
    o: 'NETWORK ID    NAME     DRIVER\nc3d4e5f6a7b8  mi-red   bridge' },
  { t: 'Contenedor en una red con alias', c: 'docker run -d --name api --network mi-red --network-alias backend mi-app:latest',
    partes: [['--network mi-red', 'Red a la que se conecta.'], ['--network-alias backend', 'Nombre de servicio dentro de la red.']],
    por: 'Otro contenedor llama a http://backend:8080 sin depender de una IP, que puede cambiar.',
    tip: 'Si ya existe el contenedor: docker network connect --alias backend mi-red api.',
    err: '"Name already in use": el nombre del contenedor debe ser unico.',
    q: 'Que ventaja tiene un alias frente a una IP?', a: 'Es mas estable y legible. La IP puede cambiar y el DNS interno resuelve el nombre.',
    o: '1a2b3c4d5e6f' },
  { t: 'Inspeccionar y limpiar redes', c: 'docker network inspect mi-red\ndocker network rm mi-red\ndocker network prune -f',
    partes: [['inspect', 'Detalles y contenedores conectados.'], ['rm', 'Borra una red.'], ['prune', 'Borra redes sin usar (pide confirmacion).'], ['-f', 'Fuerza, sin preguntar.']],
    por: 'Revisar quien esta conectado y limpiar lo que no se usa.',
    tip: 'No puedes borrar una red con contenedores conectados.',
    err: '"network has active endpoints": detén o desconecta los contenedores.',
    q: 'Que hace docker network prune?', a: 'Elimina las redes que no se usan; pide confirmacion salvo con -f.',
    o: '[ { "Name": "mi-red", "Containers": { ... } } ]' },
  { t: 'Volumen para una base de datos', c: 'docker volume create datos-db\ndocker run -d --name db --network mi-red -e MYSQL_ROOT_PASSWORD=secreto -v datos-db:/var/lib/mysql mysql:8.0',
    partes: [['volume create', 'Crea almacenamiento persistente.'], ['-e VAR=valor', 'Variable de entorno del contenedor.'], ['-v datos-db:/var/lib/mysql', 'Monta el volumen en la carpeta donde MySQL guarda datos.'], ['mysql:8.0', 'Imagen oficial de Docker Hub, version 8.0.']],
    por: 'Si borras el contenedor, el volumen sigue con los datos. Puedes recrear el contenedor y no pierdes nada.',
    tip: 'Docker busca la imagen en Docker Hub si no esta local.',
    err: 'Sin volumen, los datos viven en la capa escribible del contenedor y se pierden al borrarlo.',
    q: 'Por que separar los datos del contenedor?', a: 'Porque los contenedores se pueden borrar y recrear. Un volumen guarda los datos fuera de su ciclo de vida.',
    o: 'datos-db\nUnable to find image locally... Pulling from library/mysql\nd4e5f6a7b8c9' },
  { t: 'Docker Compose', c: 'docker compose up -d',
    partes: [['compose.yaml', 'Archivo YAML que define servicios (backend, frontend, db).'], ['up', 'Crea y arranca todos los servicios.'], ['-d', 'En segundo plano.']],
    por: 'Con varios servicios, Compose organiza todo en un archivo. El Engine es quien ejecuta los contenedores.',
    tip: 'Compose es la herramienta que organiza; Engine es el que ejecuta.',
    err: 'Si el archivo YAML tiene mala indentacion, no arranca.',
    q: 'En que se diferencia Compose del Engine?', a: 'Compose define y coordina servicios con un YAML. El Engine ejecuta y administra los contenedores y recursos.',
    o: '[+] Running 3/3\n Container backend  Started\n Container frontend Started\n Container db       Started' }
  ]
},
{
  id: 'conce', nombre: '4. Concesionaria (practica)', desc: 'Levantar DB, backend y frontend en EC2.',
  pasos: [
  { t: 'Estructura del proyecto', c: 'git clone https://github.com/USUARIO/concesionaria.git\ncd concesionaria\nls',
    partes: [['git clone', 'Baja tu repositorio a la instancia (usa tu URL real).'], ['ls', 'Debes ver backend y frontend, cada uno con su Dockerfile.']],
    por: 'Cada servicio tiene su Dockerfile en su carpeta.',
    tip: 'Estructura esperada: concesionaria/backend/Dockerfile y concesionaria/frontend/Dockerfile.',
    err: 'Si falta el Dockerfile, docker build no tiene receta.',
    q: 'Donde va el Dockerfile de cada proyecto?', a: 'Dentro de su carpeta: backend/Dockerfile y frontend/Dockerfile.',
    o: 'backend  frontend' },
  { t: 'Abrir puertos del front y el back', consola: true,
    c: 'Grupo de seguridad > Editar reglas de entrada\n+ TCP 80 (frontend)\n+ TCP 8081 (backend)',
    partes: [['80', 'Donde Nginx sirve el front.'], ['8081', 'Puerto del host para el back (ver tip).']],
    por: 'Sin reglas de entrada, el navegador no llega a los contenedores.',
    tip: 'Mi sugerencia (no esta en tus apuntes): si Jenkins sigue en el 8080, mapea el back como 8081:8080 para no chocar.',
    err: 'Puerto ocupado: dos servicios no pueden usar el mismo puerto del host.',
    q: 'Por que el back no puede usar el 8080 junto con Jenkins?', a: 'Porque dos procesos no pueden escuchar el mismo puerto del host a la vez. Se mapea otro puerto del host.',
    o: 'Reglas guardadas.' },
  { t: 'Crear la red', c: 'docker network create concesionaria-net',
    partes: [['concesionaria-net', 'Nombre de la red compartida por db, back y front.']],
    por: 'Lo pide la actividad: la red va antes que los contenedores.',
    tip: 'Todos los contenedores usan --network concesionaria-net.',
    err: 'Si falta la red, docker run con --network falla.',
    q: 'Que se crea primero: red o contenedores?', a: 'La red.',
    o: 'b7c8d9e0f1a2' },
  { t: 'Contenedor de base de datos', c: 'docker volume create datos-db\ndocker run -d --name db --network concesionaria-net --network-alias db -e MYSQL_ROOT_PASSWORD=secreto -e MYSQL_DATABASE=concesionaria -v datos-db:/var/lib/mysql mysql:8.0',
    partes: [['--network-alias db', 'El back la encontrara como "db".'], ['-e MYSQL_ROOT_PASSWORD', 'Contrasena de root de MySQL.'], ['-e MYSQL_DATABASE', 'Base de datos que se crea al iniciar.'], ['-v datos-db:...', 'Los datos persisten.']],
    por: 'El back necesita la base de datos corriendo antes de arrancar.',
    tip: 'Esta contrasena es de ejemplo. Usa la tuya.',
    err: 'MySQL tarda unos segundos en estar lista. Si el back falla al inicio, revisa docker logs db.',
    q: 'Por que la DB lleva volumen?', a: 'Para que los datos sobrevivan si el contenedor se borra o se recrea.',
    o: 'datos-db\nc1d2e3f4a5b6' },
  { t: 'Construir y ejecutar el backend', c: 'cd backend\ndocker build -t backend:v1.0 .\ndocker run -d --name backend --network concesionaria-net -p 8081:8080 -e DB_HOST=db -e DB_USER=root -e DB_PASSWORD=secreto -e DB_NAME=concesionaria backend:v1.0',
    archivos: { 'backend/Dockerfile': DOCKERFILE_BACK }, lineas: LINEAS_BACK,
    partes: [['-p 8081:8080', 'Host 8081 -> contenedor 8080 (puerto de server.port).'], ['-e DB_HOST=db', 'Usa el alias de la red. Los nombres de variables dependen de tu application.properties.'], ['backend:v1.0', 'Nombre:version de tu imagen.']],
    por: 'Usa un build en dos etapas: compila con Maven y ejecuta con un JRE ligero.',
    tip: 'Las variables de entorno sustituyen los valores del application.properties.',
    err: 'El back se cierra al inicio: casi siempre no conecta a la DB. Revisa docker logs backend y los datos de conexion.',
    q: 'Para que sirve el build en dos etapas?', a: 'Compila en una imagen con herramientas y copia solo el .jar a una imagen liviana, para que la imagen final quede pequena.',
    o: '[+] Building 62.3s\n => naming to docker.io/library/backend:v1.0\n7a8b9c0d1e2f' },
  { t: 'Construir y ejecutar el frontend', c: 'cd ../frontend\n# .env -> VITE_API_URL=http://' + IP + ':8081/car\ndocker build -t frontend:v1.0 .\ndocker run -d --name frontend --network concesionaria-net -p 80:80 frontend:v1.0',
    archivos: { 'frontend/Dockerfile': DOCKERFILE_FRONT }, lineas: LINEAS_FRONT,
    partes: [['VITE_API_URL', 'Variable de Vite (prefijo VITE_ obligatorio) con la URL del back.'], ['-p 80:80', 'Nginx sirve el front en el puerto 80.']],
    por: 'Vite incrusta las variables al compilar, asi que edita el .env ANTES de docker build.',
    tip: 'El codigo del front corre en el navegador, no en el servidor. Por eso localhost no sirve: usa la IP publica de EC2.',
    err: 'El front carga pero no muestra datos: revisa VITE_API_URL, el puerto y la regla del grupo de seguridad.',
    q: 'Por que no sirve localhost en VITE_API_URL en EC2?', a: 'Porque el JavaScript se ejecuta en el navegador del usuario; localhost apuntaria a su propia maquina, no al servidor.',
    o: '[+] Building 28.7s\n => naming to docker.io/library/frontend:v1.0\n3c4d5e6f7a8b' },
  { t: 'Probar todo', c: 'docker ps\ncurl http://localhost:8081/car\n# navegador: http://' + IP,
    partes: [['docker ps', 'Deben aparecer db, backend y frontend.'], ['curl .../car', 'Prueba el GET /car del API.'], ['navegador', 'Abre el front por la IP publica.']],
    por: 'Verifica el flujo completo: navegador, front, back y DB.',
    tip: 'Endpoints: GET /car, GET /car/{id}, POST /car, PUT /car, DELETE /car/{id}.',
    err: 'Si algo no responde: docker logs <nombre>.',
    q: 'Que endpoints debe tener el API?', a: 'GET /car, GET /car/{id}, POST /car, PUT /car y DELETE /car/{id}.',
    o: 'NAMES     STATUS\nfrontend  Up 1 minute\nbackend   Up 2 minutes\ndb        Up 4 minutes\n[]' },
  { t: 'Limpiar', c: 'docker stop frontend backend db\ndocker rm frontend backend db\ndocker network rm concesionaria-net',
    partes: [['stop / rm', 'Aceptan varios nombres a la vez.'], ['network rm', 'Borra la red cuando ya no hay contenedores.'], ['volumen', 'datos-db sigue existiendo. Para borrarlo: docker volume rm datos-db.']],
    por: 'Deja el entorno limpio. Despues detén instancia y laboratorio.',
    tip: 'Borrar contenedores no borra el volumen.',
    err: 'No puedes borrar la red mientras haya contenedores conectados.',
    q: 'Al borrar el contenedor db, se pierden los datos?', a: 'No, si usaste un volumen. El volumen se conserva.',
    o: 'frontend\nbackend\ndb\nconcesionaria-net' }
  ]
},
{
  id: 'quiz', nombre: '5. Cuestionario (25 preguntas)', desc: 'Pregunta, piensa y revisa la respuesta.',
  quiz: [
    ['Sencillo', 'Que es una instancia de Amazon EC2 y para que se utiliza?', 'Un servidor virtual en la nube para ejecutar sistemas operativos y aplicaciones.'],
    ['Sencillo', 'Que representa una AMI y como se relaciona con crear una instancia?', 'Es una plantilla (sistema operativo y configuracion) a partir de la cual se lanza la instancia.'],
    ['Sencillo', 'Diferencia entre imagen de Docker y contenedor?', 'La imagen es una plantilla de solo lectura; el contenedor es una instancia ejecutable de ella, con capa escribible.'],
    ['Sencillo', 'Que funcion cumple Docker Hub?', 'Es un registro donde descargas imagenes y publicas las tuyas.'],
    ['Intermedio', 'En que se diferencian AMI y tipo de instancia?', 'La AMI define la base de software; el tipo define CPU y memoria.'],
    ['Intermedio', 'Que relacion hay entre par de claves y acceso, y por que proteger la clave privada?', 'La clave publica queda en la instancia y la privada la usas desde el cliente. Quien tenga la privada podria acceder al servidor.'],
    ['Intermedio', 'Diferencia entre .pem y .ppk, y para que sirve PuTTYgen?', '.pem se usa con SSH; .ppk es el formato de PuTTY. PuTTYgen importa un .pem y lo guarda como .ppk.'],
    ['Intermedio', 'Que es SSH y que papel cumple PuTTY?', 'SSH es el protocolo seguro de administracion remota. PuTTY es un cliente para conectarse por SSH, sobre todo en Windows.'],
    ['Intermedio', 'Que determina una regla de entrada de un grupo de seguridad?', 'Protocolo, puerto y origen del trafico permitido. Lo que no coincide se bloquea.'],
    ['Intermedio', 'Que implica permitir SSH desde 0.0.0.0/0?', 'Cualquier IPv4 publica puede intentar conectarse. Es mas seguro limitar el origen a IPs de confianza.'],
    ['Intermedio', 'Diferencia entre el puerto 22 y el 8080?', '22 es SSH (administracion remota). 8080 es donde Jenkins ofrece su interfaz web en tus apuntes.'],
    ['Intermedio', 'Como se complementan Docker CLI y Docker Engine? Que hace dockerd?', 'El CLI recibe comandos y los envia al Engine. dockerd es el daemon que administra imagenes, contenedores, redes y volumenes.'],
    ['Intermedio', 'Para que sirve un Dockerfile y como se relaciona con la imagen?', 'Contiene las instrucciones para construir la imagen. La imagen resultante es la plantilla para los contenedores.'],
    ['Intermedio', 'Que comunica un tag, por ejemplo backend:v1.0?', 'El nombre (backend) y la version o variante (v1.0).'],
    ['Intermedio', 'En que se diferencia Compose del Engine con varios servicios?', 'Compose define y organiza servicios con un YAML; el Engine ejecuta y administra los contenedores y recursos.'],
    ['Intermedio', 'Que problema resuelve un volumen y por que importa en una base de datos?', 'Guarda datos fuera del ciclo de vida del contenedor, asi sobreviven si se borra o recrea.'],
    ['Intermedio', 'Que es una red de Docker y como ayuda?', 'Permite que los contenedores conectados se comuniquen entre si y, segun la configuracion, con otros equipos o Internet.'],
    ['Intermedio', 'Ventaja de un nombre o alias frente a una IP?', 'Es mas estable y legible; la IP puede cambiar. El DNS interno de Docker resuelve el nombre.'],
    ['Intermedio', 'Que significa publicar o mapear un puerto?', 'Conectar un puerto del host con el puerto donde escucha la app dentro del contenedor, para que el trafico llegue al servicio.'],
    ['Intermedio', 'Que cambia al iniciar un contenedor en modo detached?', 'Corre en segundo plano y la terminal no queda conectada a su salida.'],
    ['Intermedio', 'Que funcion cumple Git en el entorno de EC2?', 'Gestiona versiones del codigo y permite traer proyectos a la instancia.'],
    ['Intermedio', 'Relacion entre GitHub, webhook y Jenkins?', 'El webhook avisa a Jenkins de un evento en GitHub (como un push) para iniciar o continuar un proceso automatizado, como un pipeline.'],
    ['Dificil', 'Jenkins escucha en 8080 pero no abre desde fuera. Como se relacionan puerto, IP publica y grupo de seguridad?', 'Jenkins debe estar corriendo en el puerto; el navegador debe apuntar a IP-publica:8080; y el grupo de seguridad debe permitir la entrada a ese puerto. Si la regla no existe, el trafico se bloquea antes de llegar.'],
    ['Dificil', 'Relaciona Dockerfile, imagen, contenedor, Engine y Compose al desplegar varios servicios.', 'El Dockerfile describe como construir la imagen. El Engine construye la imagen y ejecuta contenedores (instancias de ella). Compose describe los servicios y coordina sus contenedores y recursos usando el Engine.'],
    ['Dificil', 'Por que separar los datos del ciclo de vida del contenedor?', 'Los contenedores se borran y recrean; lo que quedo solo en su capa escribible se pierde. Un volumen mantiene los datos y un contenedor nuevo puede usarlos.']
  ]
}
];

if (typeof module !== 'undefined') module.exports = { MODULOS, IP };
