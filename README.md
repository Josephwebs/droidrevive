# DroidRevive

Aplicación local para diagnosticar y optimizar Android mediante ADB, sin root. No necesita un modelo de IA, una cuenta ni una clave API: usa reglas deterministas y un catálogo cerrado de operaciones reversibles.

## Interfaz visual

En macOS, después de instalar la CLI, abre `DroidRevive.app` con doble clic; no abre Terminal. Instalación multiplataforma:

```bash
python3 -m pip install --user ./desktop
droidrevive-gui-check
droidrevive-gui
```

Windows usa `py -m pip install --user .\desktop` o `DroidRevive.bat`. La interfaz se abre en el navegador, funciona solo en `127.0.0.1` y no agrega dependencias Python externas. Instrucciones completas en `desktop/README.md`.

La pantalla principal usa un solo botón: busca el teléfono, conecta automáticamente, pide únicamente el código cuando necesita emparejar, captura un benchmark y prepara el plan. Los cambios se aplican solo después de aprobar el modo Equilibrado o Potente.

La propia pantalla incluye la guía **“¿Primera vez? Conectar por cable USB”**. El flujo es: activar Opciones de desarrollador, encender Depuración USB, conectar un cable de datos, desbloquear el teléfono y aceptar la autorización RSA.

## Instalación

Requisitos de la CLI: Node.js 22.12 o posterior, Android Platform Tools y Android 11+ para emparejamiento inalámbrico.

```bash
npm install
npm run build
npm link
```

### Instaladores de escritorio

Descarga el instalador de tu sistema desde [Releases](https://github.com/Josephwebs/droidrevive/releases/latest):

- macOS Apple Silicon: `DroidRevive-*-macOS-arm64.dmg` o `.zip`
- macOS Intel: `DroidRevive-*-macOS-x64.dmg` o `.zip`
- Windows x64: `DroidRevive-*-Windows-x64.exe`
- Linux x64: `DroidRevive-*-Linux-x86_64.AppImage` o `DroidRevive-*-Linux-amd64.deb`

Los instaladores no incluyen ADB: instala Android SDK Platform-Tools desde el enlace oficial que muestra la aplicación si ADB no está disponible. Las versiones publicadas no están firmadas ni notarizadas; el sistema operativo puede advertirlo al abrirlas.

## Primer teléfono

1. Mac y Android en una red Wi-Fi de confianza.
2. En Android: Opciones de desarrollador → Depuración inalámbrica → Emparejar dispositivo con código.
3. Busca automáticamente los anuncios ADB de la red:

```bash
droidrevive discover
```

La salida marca `EMPAREJAR` y `CONECTAR`. El servicio de emparejamiento solo suele anunciarse mientras la ventana con el código está abierta.

4. Usa el endpoint `EMPAREJAR` y el código:

```bash
droidrevive connect --pair 192.168.1.20:37123 --code 123456
```

5. Después conecta automáticamente el servicio ya emparejado o usa el endpoint `CONECTAR`:

```bash
droidrevive discover --connect
droidrevive connect --connect 192.168.1.20:40217
droidrevive scan
droidrevive analyze
droidrevive optimize --dry-run
```

No uses el ejemplo literal. Android genera puertos y código temporales.

## Comandos

`discover`, `connect`, `scan`, `analyze`, `apps`, `debloat`, `optimize`, `developer`, `storage`, `privacy`, `benchmark`, `recovery`, `rollback`, `report`.

### Apps sin uso y debloat reversible

```bash
droidrevive apps
droidrevive debloat
droidrevive debloat --group clima,gaming,meta
droidrevive debloat --group clima --apply
```

`apps` solo propone aplicaciones de usuario para desinstalar manualmente. `debloat` deshabilita únicamente paquetes exactos de un catálogo por fabricante. Para aplicar exige seleccionar `--group` o `--package`, muestra cada comando y crea un rollback verificado. Grupos disponibles: `clima`, `gaming`, `meta`, `multimedia`, `conectividad`, `extras` y `google-opcional`.

`storage` solo lista. `privacy` solo inspecciona. `recovery` nunca evita bloqueos ni restablece el equipo. `optimize` no aplica debloat; para eso se usa `debloat` con selección explícita. `rollback` usa los valores capturados antes del cambio.

## Seguridad

- Nada de root, bootloader, desinstalación o shell generada por IA.
- Catálogo cerrado de acciones mutables.
- Paquetes críticos excluidos.
- Datos y reportes locales en `data/` con archivos JSON modo 0600.
- Las métricas reales llevan `source: "real"`; las pruebas no se presentan como resultados del teléfono.

## Desarrollo

```bash
npm run check
npm run dev -- connect
```

## IA, navegador y publicación

La aplicación no llama a OpenAI ni a otra IA durante el análisis. Todo funciona localmente mediante ADB, reglas tipadas y un catálogo cerrado de operaciones. La IA se usó para desarrollar el proyecto; no controla el teléfono.

El repositorio puede publicarse como monorepo. Netlify sirve para una página pública o una futura interfaz WebUSB, pero no puede ejecutar el servidor Python, la CLI Node ni el ADB instalado en el computador del visitante. La opción más compatible sigue siendo la app local. Arquitectura y límites: [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md).
