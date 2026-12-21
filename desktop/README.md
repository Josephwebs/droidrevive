# DroidRevive GUI

Interfaz web local servida por Python estándar, sin dependencias externas. Se abre en el navegador y escucha únicamente en `127.0.0.1`. Usa la CLI segura de DroidRevive; no ejecuta shell ni construye comandos ADB libres.

La pantalla incluye un tutorial de conexión USB. En macOS no suele hacer falta un controlador adicional. Windows puede necesitar el controlador ADB del fabricante y Linux reglas `udev` para reconocer ciertos equipos.

## Instalar

Primero instala Node.js, Android Platform Tools/ADB y la CLI DroidRevive. Después:

### macOS y Linux

```bash
python3 -m pip install --user ./desktop
droidrevive-gui-check
droidrevive-gui
```

Opcional: crea un lanzador macOS local después de instalar el paquete Python:

```bash
osacompile -o DroidRevive.app desktop/DroidRevive.applescript
```

Ese paquete `.app` es un artefacto local sin firma de distribución. Para entregarlo a terceros debe firmarse y notarizarse; no se publica en Git.

### Windows

```powershell
py -m pip install --user .\desktop
droidrevive-gui-check
droidrevive-gui
```

Instala Android Platform Tools y agrega `adb` al PATH. Si el comando visual no aparece, usa:

```bash
python3 -m droidrevive_gui
```

## Desarrollo sin instalar

```bash
PYTHONPATH=desktop python3 -m droidrevive_gui
PYTHONPATH=desktop python3 -m droidrevive_gui.health
python3 -m unittest discover -s desktop/tests
```
