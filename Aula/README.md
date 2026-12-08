# Aula · Gestión académica

SPA para la evaluación final de Desarrollo de Interfaces 3 (IDAT). El administrador gestiona usuarios, cursos, asignaciones y matrículas. El profesor registra evaluaciones de su carga docente. El estudiante consulta sus cursos y sus propias notas.

## Actualizar el Aula que ya tienes en Windows

1. Descomprime esta versión en una carpeta nueva. Detén el Spring y el Angular anteriores.
2. Si ya tienes datos en `aula_idat`, guarda una copia de respaldo y ejecuta **solo `mysql/03_actualizar_bimestres.sql`** en MySQL Workbench. Las evaluaciones anteriores 1 y 2 pasan a parcial y final del primer bimestre. La tercera queda visible como histórica, fuera del cálculo.
3. Abre la carpeta nueva en VS Code e importa su carpeta `spring` en Spring Tools. Si el proyecto anterior ocupa el mismo nombre, abre otro workspace. Sigue los pasos 3 y 4 para iniciar ambos servidores.
4. Abre **Cursos → Ver detalle → Libreta de notas**. Entra con una cuenta del archivo `Credenciales_demo.txt`. Las cuentas corresponden a la carga de demostración.

## Gestión desde el panel de administración

- En Cursos → Nuevo curso → Nueva sección, ingresa el nombre, período y cupo. Al crearla se selecciona en el curso. Guarda el curso para completar su registro.
- Para eliminar una sección sin cursos ni matrículas, abre Cursos → Nuevo curso, selecciona su nombre y período, pulsa Eliminar sección y confirma. La operación es exclusiva del administrador.
- En Cursos → Ver detalle → Asignaciones y matrículas, usa Retirar del curso junto al docente o Retirar de la sección junto al estudiante. Confirma el nombre y el alcance del retiro. Se conservan las cuentas y calificaciones. El formulario Registrar vínculo permite reactivar una asignación o matrícula por DNI.

## 1. Preparar el equipo

- MySQL Community Server 8.0.16 o posterior (verificado con 8.4) y MySQL Workbench.
- JDK 17 o 21, con `JAVA_HOME` apuntando al JDK. En Spring Tools Suite puedes importar el proyecto Maven.
- Node.js 22.22.3+ dentro de la rama 22, o 24.15+ dentro de la rama 24, con npm. Se probó con Node.js 24.22.3. El CLI Angular viene con el proyecto.
- Conexión a Internet para la primera descarga de dependencias. Descomprime el ZIP y abre la carpeta `Aula` en el editor.

## 2. Crear la base en MySQL Workbench

1. Conecta Workbench a tu servidor MySQL local y comprueba que esté iniciado.
2. Con **File → Open SQL Script**, abre `mysql/01_esquema.sql`. Ejecuta el archivo completo con el rayo. Crea `aula_idat` y las nueve tablas del diagrama. Usa un esquema nuevo para esta demostración.
3. Abre `mysql/02_demo.sql` y ejecútalo **una sola vez** en el esquema recién creado. Incluye roles, cuatro cuentas, tres secciones, dos cursos, una asignación, dos matrículas y una nota inicial.
4. Actualiza **Schemas**. Ejecuta `SELECT nombre, apellido, dni FROM aula_idat.usuario;` para comprobar las cuatro cuentas. Al reiniciar el proyecto, empieza por el paso 3 de esta guía (arrancar Spring). Los datos se conservan.
5. Para visualizar el diagrama en Workbench, usa **Database → Reverse Engineer**, selecciona la conexión y el esquema `aula_idat` e importa sus tablas.

La cuenta usada por la API necesita permisos SELECT, INSERT, UPDATE y DELETE en `aula_idat.*`. Puedes crearla en **Administration → Users and Privileges** y asignarle esos privilegios de esquema. Los scripts iniciales se ejecutan con una cuenta que pueda crear la base y sus tablas.

## 3. Arrancar la API en Spring

En Windows abre PowerShell en la carpeta `Aula`. Sustituye los dos valores de conexión por los de tu instalación. La tercera variable genera una clave aleatoria para firmar tokens en esta ejecución.

```powershell
cd spring
$env:DB_USER = "tu_usuario_mysql"
$env:DB_PASSWORD = Read-Host "Contraseña de MySQL"
$env:JWT_SECRET = [Guid]::NewGuid().ToString("N") + [Guid]::NewGuid().ToString("N")
.\mvnw.cmd spring-boot:run
```

Con Spring Tools Suite, usa **File → Import → Maven → Existing Maven Projects**, selecciona `spring` (la carpeta del `pom.xml`), configura las tres variables en **Run Configurations → Spring Boot App → Environment** y ejecuta `AulaApplication`. Elige una de las dos formas de arrancar Spring.

En macOS/Linux, define `DB_USER`, `DB_PASSWORD` y `JWT_SECRET` con `export` y ejecuta `./mvnw spring-boot:run` dentro de `spring`. Si MySQL usa otra conexión, define también `DB_URL`, por ejemplo `jdbc:mysql://localhost:3307/aula_idat`. La API escucha en el puerto **9090**. Abrir un recurso privado directamente sin sesión devuelve 401.

## 4. Arrancar Angular

Abre una segunda terminal en la carpeta `Aula` y conserva Spring en ejecución.

```powershell
cd angular
npm ci
npm start
```

Abre **http://localhost:4200**. Angular envía las solicitudes bajo `/api` y el proxy de desarrollo las dirige a Spring en `127.0.0.1:9090`. Para compilar la SPA ejecuta `npm run build`. Al desplegar la compilación, configura en el servidor web el reenvío de `/api/*` a Spring y el retorno de `index.html` para rutas del cliente.

| Rol | DNI de demostración | Qué probar |
| --- | --- | --- |
| Administrador | 71000001 | Panel, usuarios, cursos y participantes |
| Profesor | 71000002 | Desarrollo de interfaces, estudiantes y notas |
| Estudiante de A | 71000003 | Su parcial inicial de 16 y el final pendiente |
| Estudiante de B | 71000004 | Base de datos, sección B |

Contraseña inicial para las cuatro cuentas de demostración: **AulaDemo2026!**. Las contraseñas de MySQL y la clave JWT se configuran fuera del repositorio. Usa los datos de demostración únicamente en la instalación de clase.

## 5. Recorrido para la exposición

1. **Integrante 1 · Angular.** Abre una ventana privada y escribe `/dashboard/usuarios`. Muestra la redirección a login. Ingresa como administrador. Abre Usuarios, crea un estudiante con DNI de ocho dígitos, edita el correo y verifica la tabla. Para demostrar el borrado, utiliza un usuario de prueba sin matrícula.
2. **Integrante 2 · Spring y JWT.** Crea un curso en la sección A y abre su detalle. En **Asignaciones y matrículas**, asigna al docente por DNI. Si matriculas un estudiante nuevo, pasará a ver los cursos de toda esa sección. En las herramientas de desarrollo del navegador, pestaña **Network**, muestra método, URL y estado de las peticiones. Mantén el valor del token fuera de la proyección.
3. **Integrante 3 · MySQL y notas.** Ingresa como profesor, abre Desarrollo de interfaces y registra el examen final con calificación 18 para Ana. La nota inicial es 16, por lo que el resultado del bimestre es 17,20 (16 × 0,40 + 18 × 0,60). Ingresa con el DNI de Ana para mostrar su lectura del mismo dato. Prueba la URL de Usuarios con ese rol. Cierra mostrando el diagrama en Workbench y el informe de pruebas.

## 6. Decisiones de implementación

- Se conservan el login por DNI, el interceptor y las versiones principales de los ejemplos. Se adaptó el modelo a las nueve tablas académicas y se usó Spring JDBC para que las consultas y permisos por fila sean fáciles de contrastar en Workbench.
- Angular usa componentes standalone con rutas funcionales, `loadChildren` y `loadComponent`. El rol dirige al panel adecuado. El interceptor lee el JWT de `sessionStorage`. Spring verifica firma, vigencia, estado, versión de token y rol de la cuenta.
- La libreta obtiene y guarda calificaciones mediante LibretaService. La directiva NotaBajaDirective destaca valores inferiores a 11 en el parcial, el final y el resultado, incluido el cero. Las notas pendientes quedan sin resaltar.
- El rol de un usuario se elige al crearlo y se conserva durante la edición, pues determina su perfil docente/alumno. Se puede actualizar su DNI, nombres, apellidos, correo y clave. Cambiar la contraseña invalida sus tokens previos.
- La matrícula se hace **por sección** y la asignación docente **por curso**. El administrador usa el detalle del curso para ambas operaciones. El administrador puede crear secciones con su período y cupo desde el formulario del curso. Un curso nuevo sin profesor asignado aparece para los estudiantes de la sección y para el administrador.
- La libreta ofrece cuatro bimestres. El parcial vale 40 % y el examen final 60 %. Se requieren ambas notas en escala 0–20. Un cero es válido. Una casilla vacía muestra «-- / No calificado». El profesor asignado y el administrador pueden editar. La fecha de registro y la última edición se muestran en hora de Lima.
- La eliminación de cursos/usuarios con referencias académicas responde 409. Para demostrar DELETE, crea y elimina un registro temporal sin vínculos.

## 7. Repetir las pruebas

Usa la demo recién cargada y los servidores en los puertos indicados. Las pruebas parten de la nota inicial 16, la evaluación 2 libre y las asignaciones originales. Ejecuta las pruebas antes del recorrido de exposición o en una base de ensayo aparte.

```powershell
# Desde Aula, con Python 3 instalado
py pruebas/api.py
# Opcional: repetir los recorridos reales de navegador
py -m pip install playwright
py -m playwright install chromium
py pruebas/navegador.py
```

En Linux/macOS cambia `py` por `python3`. `api.py` usa la biblioteca estándar, genera un DNI temporal y verifica también errores 400, 401, 403, 404 y 409. `navegador.py` usa Chromium y ambos servidores. En `docs/resultados.txt` están las salidas observadas.

## 8. Archivos y entrega en EVA

| Carpeta | Archivos para explicar |
| --- | --- |
| angular/src/app | routes.ts, core/seguridad.ts, core/servicios.ts, core/modelos.ts, paginas/ |
| spring/src/main/java/pe/idat/aula | Seguridad.java, Cuenta.java, Usuarios.java, Cursos.java, Libreta.java, Vinculos.java y Errores.java |
| mysql | 01_esquema.sql, 02_demo.sql, 03_actualizar_bimestres.sql y Aula_IDAT.mwb |
| docs | Informe técnico PDF, fuente HTML editable y resultados de pruebas |
| pruebas | Dos guiones ejecutables de verificación |

Repositorio del proyecto: https://github.com/ron10111aFla-star/Aula-Gesti-n-Academica

El informe actualizado está en `docs/Informe_Aula.pdf`. Las capturas proceden del recorrido automatizado de la interfaz. Para regenerarlas, define `AULA_CAPTURAS` con la ruta de destino antes de ejecutar la prueba de navegador.

Para verificar las altas de sección y los retiros desde el navegador, ejecuta `py pruebas/gestion.py` en una base de ensayo con los datos de demostración. Este recorrido crea datos de prueba.
