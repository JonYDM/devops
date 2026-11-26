# Guia de estudio: EC2, Docker y Jenkins

Basada en los apuntes de clase (Notion Devops7). Practica interactiva: abre la pagina publicada, o ejecuta `node simulador.js` en esta carpeta.

## Orden del laboratorio
1. **EC2**: lanzar instancia (Ubuntu 24.04, t3.micro, llave RSA, 64 GiB, SSH abierto).
2. **Conectar**: `chmod 400 llave.pem` y `ssh -i llave.pem ubuntu@DNS`. En Windows: PuTTYgen (.pem a .ppk) y PuTTY.
3. **Grupo de seguridad**: regla de entrada TCP al puerto necesario (8080 para Jenkins).
4. **Instalar**: Git, Docker (repositorio oficial, `usermod -aG docker $USER`, reconectar) y Jenkins (Java 21, repositorio, `systemctl start jenkins`).
5. **Docker**: imagenes, contenedores, redes, volumenes.
6. **Concesionaria**: red, DB (MySQL), backend (Spring), frontend (React + Nginx).
7. **Cierre**: detener instancia y laboratorio.

## Conceptos clave
| Concepto | Idea |
|---|---|
| EC2 | Servidor virtual en la nube |
| AMI | Plantilla de sistema para lanzar la instancia |
| Tipo de instancia | CPU y memoria (t3.micro) |
| .pem / .ppk | Llave privada para SSH / formato de PuTTY |
| Grupo de seguridad | Firewall: reglas de entrada por puerto y origen |
| Docker CLI / Engine (dockerd) | El CLI manda comandos; el Engine los ejecuta |
| Dockerfile / Imagen / Contenedor | Receta / plantilla de solo lectura / instancia ejecutable |
| Docker Hub | Registro publico de imagenes |
| Compose | Define varios servicios en un YAML |
| Volumen | Datos fuera del ciclo de vida del contenedor |
| Red + alias | Los contenedores se encuentran por nombre |
| Webhook | GitHub avisa a Jenkins de un evento |

## Comandos Docker
| Comando | Para que |
|---|---|
| `docker build -t nombre:version .` | Construir imagen |
| `docker images` / `docker rmi id` | Ver / borrar imagenes |
| `docker run -d -p host:cont --name n --network red --network-alias a imagen` | Crear contenedor |
| `docker ps` / `docker ps -a` | Encendidos / todos |
| `docker start|stop|rm id` | Ciclo de vida |
| `docker inspect id` | Detalle de un contenedor |
| `docker network create|ls|inspect|rm|prune` | Redes |
| `docker network connect --alias a red cont` | Conectar a una red existente |
| `docker volume create v` | Volumen |
| `docker compose up -d` | Levantar servicios de Compose |

## Errores tipicos
- Servicio corriendo pero no abre desde fuera: falta la regla del puerto en el grupo de seguridad.
- `permission denied` de Docker: no reconectaste tras `usermod`.
- Dos servicios en el mismo puerto del host (Jenkins y backend en 8080): mapea otro puerto del host.
- Front sin datos: `VITE_API_URL` debe usar la IP publica, y se define antes de `docker build`.
- Instancia y laboratorio encendidos: gastan creditos.

## Nota sobre los apuntes
El comando `echo "deb ..."` de Jenkins, en la nota, tiene la comilla de cierre antes de la URL. La forma correcta lleva la URL dentro de las comillas (asi esta en el simulador). Compara antes de copiar.
