# Publicación y arquitectura

## Qué ejecuta el producto hoy

DroidRevive no consume un modelo de IA ni una API externa. El flujo operativo es local:

1. La interfaz web local llama al servidor Python en `127.0.0.1`.
2. Python solo acepta una lista cerrada de acciones.
3. La CLI TypeScript inspecciona el dispositivo mediante ADB.
4. Las modificaciones se compilan desde `SafeAction` a argumentos ADB fijos, con instantánea, confirmación y rollback.

Las herramientas usadas durante el desarrollo no forman parte del producto distribuido ni del repositorio público.

## Qué puede alojar Netlify

Netlify puede alojar el sitio público, documentación, descargas y una futura PWA. No puede ejecutar el servidor Python local, la CLI Node ni el proceso ADB del computador del visitante. Por eso, desplegar la interfaz actual tal cual produciría una página sin backend funcional.

Hay dos rutas válidas:

### Ruta recomendada: sitio público + aplicación local

- Netlify: portada, tutorial, privacidad y descargas.
- App local: Python, CLI, ADB, datos, snapshots y rollback.
- Ventaja: USB y depuración inalámbrica con el soporte completo de Platform Tools.
- Límite: el usuario debe instalar la aplicación y ADB.

### Ruta experimental: WebUSB

Una aplicación HTTPS puede solicitar un dispositivo USB desde un gesto del usuario y comunicarse con él usando WebUSB. Para DroidRevive haría falta implementar un transporte ADB en JavaScript y adaptar el núcleo para no depender del binario `adb`.

Límites importantes:

- Solo navegadores con WebUSB, principalmente Chromium de escritorio.
- El usuario siempre debe elegir el teléfono y aceptar permisos; el sitio no puede conectarlo silenciosamente.
- El teléfono debe estar desbloqueado y autorizar la clave de depuración.
- Safari y Firefox no ofrecen una ruta WebUSB equivalente para este producto.
- La depuración inalámbrica actual usa ADB/mDNS local y no puede trasladarse directamente a una página alojada. Para soporte amplio seguiría haciendo falta un compañero local.

Referencias: [conexión ADB por USB](https://developer.android.com/studio/run/device), [seguridad y autorización RSA de ADB](https://developer.android.com/tools/adb), [requisitos de WebUSB](https://developer.chrome.com/docs/capabilities/usb), [HTTPS en Netlify](https://docs.netlify.com/manage/domains/secure-domains-with-https/https-ssl/).

## Monorepo propuesto

El repositorio actual ya contiene el núcleo TypeScript y la app local Python. Si se agrega la web pública, conviene evolucionarlo sin duplicar las reglas:

```text
apps/
  desktop/       interfaz y compañero local
  web/           sitio/PWA desplegable en Netlify
packages/
  core/          modelos, reglas, catálogo y reportes
  adb-node/      transporte mediante Platform Tools
  adb-webusb/    transporte experimental del navegador
```

`packages/core` debe conservar la frontera de seguridad: ninguna explicación generada, remota o local puede aportar comandos ADB libres.

## Antes de hacer público el repositorio

- Confirmar que `data/` no aporta reportes, benchmarks ni snapshots reales.
- No versionar `.env`, registros ni paquetes `.app` generados.
- Elegir una licencia.
- Publicar binarios firmados o instrucciones reproducibles de instalación.
- Añadir una política de privacidad antes de transmitir cualquier dato del dispositivo.
