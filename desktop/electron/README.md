# Aplicación de escritorio

Electron encapsula la interfaz local y ejecuta la CLI compilada con el runtime Node incluido en Electron. El usuario no necesita instalar Node ni Python.

## ADB

El instalador no redistribuye Android SDK Platform-Tools. Al iniciar, DroidRevive busca `adb` en `ADB_PATH`, `ANDROID_HOME`, `ANDROID_SDK_ROOT`, el `PATH` y las ubicaciones habituales de Android Studio. Si no existe, muestra el enlace oficial de descarga.

Esto evita redistribuir binarios sujetos a la licencia del Android SDK. El usuario instala Platform-Tools directamente desde Google y acepta sus términos.

## Desarrollo

```bash
npm run build
python3 scripts/export_webui.py
node --test desktop/electron/security.test.cjs
npx electron .
```

Los instaladores se generan con `desktop/electron/electron-builder.yml`. El flujo de GitHub produce:

- macOS Intel: DMG y ZIP.
- macOS Apple Silicon: DMG y ZIP.
- Windows x64: instalador NSIS.
- Linux x64: AppImage y DEB.

Los artefactos sin firma sirven para pruebas. Una distribución pública necesita certificados de firma de Apple y Windows.
