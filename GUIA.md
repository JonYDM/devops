# Guía básica: DevOps, contenedores y Docker en AWS (CloudShell)

> Armada con el flujo típico del laboratorio. Contrástala con tu Notion.

## 1. Conceptos mínimos
- **DevOps**: unir desarrollo y operaciones para entregar software de forma rápida y repetible (código → build → prueba → despliegue).
- **Contenedor**: proceso aislado que lleva su app y dependencias. Se ejecuta igual en cualquier máquina.
- **Imagen**: plantilla de solo lectura. Un contenedor es una imagen en ejecución.
- **Dockerfile**: receta de texto para construir una imagen.
- **Registro**: almacén de imágenes. En AWS es **ECR** (Elastic Container Registry).
- **CloudShell**: terminal en el navegador, con AWS CLI y Docker ya instalados y con tus credenciales de sesión.

## 2. Flujo del laboratorio (el orden importa)
1. Verificar identidad: `aws sts get-caller-identity`
2. Crear la app (`app.js`, `package.json`) y el `Dockerfile`
3. Construir la imagen: `docker build -t mi-app .`
4. Probar local: `docker run -d -p 8080:3000 mi-app` y `curl localhost:8080`
5. Crear el repositorio ECR: `aws ecr create-repository --repository-name mi-app`
6. Login de Docker contra ECR:
   `aws ecr get-login-password --region REGION | docker login --username AWS --password-stdin CUENTA.dkr.ecr.REGION.amazonaws.com`
7. Etiquetar: `docker tag mi-app:latest CUENTA.dkr.ecr.REGION.amazonaws.com/mi-app:latest`
8. Subir: `docker push CUENTA.dkr.ecr.REGION.amazonaws.com/mi-app:latest`
9. Desplegar la imagen (ECS, App Runner o EC2, según indique el lab)
10. **Limpiar recursos** para no generar cobros.

## 3. Comandos Docker que debes saber
| Comando | Para qué |
|---|---|
| `docker build -t nombre .` | Construir imagen |
| `docker images` | Listar imágenes |
| `docker run -d -p 8080:3000 nombre` | Correr contenedor (puerto host:contenedor) |
| `docker ps` / `docker ps -a` | Ver contenedores activos / todos |
| `docker logs ID` | Ver salida |
| `docker stop ID` / `docker rm ID` | Parar / borrar contenedor |
| `docker rmi nombre` | Borrar imagen |

## 4. Credenciales y claves
- En CloudShell **no pegas claves**: usa las de tu sesión de AWS.
- Fuera de CloudShell: `aws configure` pide Access Key ID, Secret Access Key, región y formato.
- Nunca subas claves a Git ni las pegues en capturas o chats.
- La clave de ejemplo `AKIAIOSFODNN7EXAMPLE` es falsa (es la de la documentación de AWS).

## 5. Errores comunes
- `permission denied` en Docker: falta permiso o el servicio no corre.
- `no basic auth credentials`: te faltó el login a ECR (paso 6), o el token venció.
- `denied` al hacer push: el nombre del tag no coincide con el repositorio.
- Región distinta entre el repositorio y el login.
- Puerto mal mapeado: la app escucha en 3000 pero publicaste otro.

## 6. Cómo practicar
Ejecuta `node simulador.js` en esta carpeta. Recorre los pasos del laboratorio, crea archivos simulados en `lab-simulado/` y no toca AWS ni Docker.
