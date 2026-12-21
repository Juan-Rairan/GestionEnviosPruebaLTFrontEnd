# Gestión de envíos · Frontend

Desde el portal puedes cotizar un envío, registrar la venta e imprimir la guía y la factura. El coordinador también puede consultar ventas anteriores y reimprimir sus documentos.

## 1. Antes de empezar

Necesitas Git, Node.js 24.15 o posterior de la rama 24 y npm 11. Cada proyecto instala su propia CLI de Angular 22.

Para iniciar sesión, la [API debe estar disponible](http://localhost:5100/api/v1/obtenerEstado). Si aún no está en ejecución, sigue primero la [guía del backend](https://github.com/Juan-Rairan/GestionEnviosPruebaLTBackend/blob/Desarrollo/README.md). El frontend solo se conecta a la API, así que aquí no necesitas configurar la base de datos.

## 2. Descarga e instala el frontend

Abre otra terminal de PowerShell. Si ya tienes el repositorio, entra a su raíz y ejecuta solo `npm run install:all`.

```powershell
git clone --branch Desarrollo https://github.com/Juan-Rairan/GestionEnviosPruebaLTFrontEnd.git
cd .\GestionEnviosPruebaLTFrontEnd
npm run install:all
```

## 3. Inicia el portal

Desde la raíz de `GestionEnviosPruebaLTFrontEnd` ejecuta:

```powershell
npm run start:all
```

Espera a que los cuatro proyectos terminen de compilar y abre **[http://localhost:4200](http://localhost:4200)**. Deja la terminal abierta mientras usas el portal. La próxima vez basta con este paso si la API ya está en ejecución.

`start:all` ejecuta los cuatro servidores locales con los paquetes optimizados para reducir la descarga inicial. Si necesitas depurar el TypeScript, detén los servidores y ejecuta `npm start` desde la carpeta de cada proyecto en terminales independientes.

| Microfrontend | Puerto | Función |
| --- | --- | --- |
| Orquestador | 4200 | Navegación, sesión y carga de los demás módulos. |
| Autenticación | 4201 | Inicio de sesión. |
| Admisión | 4202 | Cotización, registro de envíos y visor de documentos. |
| Reportes | 4203 | Búsqueda de ventas y reimpresión. |

Si la API usa un puerto distinto de `5100`, define `API_ENVIOS` en la misma terminal antes de iniciar el portal. Por ejemplo: `$env:API_ENVIOS = 'http://localhost:5200'`.

Para iniciar sesión usa `http://localhost:4200` tal como aparece en `ORIGEN_FRONTEND` del backend. El proxy reenvía `/api` a .NET. Si actualizas desde la versión anterior, reinicia la API y vuelve a ingresar.

## 4. Prueba una venta

| Usuario | Contraseña | Permisos |
| --- | --- | --- |
| `operador` | `operador123456` | Registrar envíos e imprimir documentos. |
| `coordinador` | `coordinador123456` | Lo anterior y acceso a Reportes. |

1. Ingresa como `coordinador` y abre **Nuevo envío**.
2. Completa los datos del remitente y el destinatario. Usa datos de prueba. Puedes buscar la ciudad por nombre o código DANE.
3. Ingresa un peso de **4 kg**, largo de **0,40 m**, ancho de **0,30 m**, alto de **0,20 m** y valor declarado de **80000**. Con las tarifas iniciales, el total es **$54.085,50**.
4. Si solo quieres cotizar, detente aquí. **Confirmar venta** guarda el envío en la base configurada por la API. Si usas la base publicada, la venta será visible para los demás evaluadores.
5. Anota el número de remesa. Abre **Imprimir remesa** y **Generar factura**. En **Reportes** puedes buscar la misma remesa y volver a imprimir los documentos.

## Compilación y pruebas unitarias

Después de instalar las dependencias, puedes ejecutar estos comandos sin iniciar la API:

```powershell
npm run build
npm run test:coverage
```

Desde la raíz se ejecutan para los cuatro proyectos. Para probar solo uno, entra en su carpeta y ejecuta `npm run test:coverage`. El informe de Vitest queda en `coverage/<nombre-del-proyecto>/index.html`.

## Cómo está organizado

El orquestador usa la sesión del BFF integrado en .NET. El navegador envía automáticamente la cookie `HttpOnly` y Angular recibe el perfil y los vencimientos, sin recibir el JWT ni el token de renovación. El interceptor identifica las solicitudes del portal y coordina la renovación ante un `401`. La API directa de Swagger conserva su flujo Bearer.

Separé el portal por dominios y usé Angular Elements para cargar cada microfrontend como un Web Component. Admisión y Reportes se comunican por eventos y reutilizan el mismo visor de documentos.

Los Signals actualizan el resumen al cambiar los datos del paquete. Con el formulario visible, el portal consulta las tarifas cada cinco segundos y al recuperar el foco. Si cambian, recalcula el total sin borrar los datos ingresados.
