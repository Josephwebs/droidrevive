# Modelo de seguridad

La frontera mutable es `SafeAction` → `compileAction`. Recomendaciones, perfiles y cualquier futura IA solo pueden seleccionar valores de esa unión; no pueden aportar comandos. El proceso usa `spawn` con `shell: false`.

Antes de aplicar un lote se capturan valores originales. Cada acción se marca como aplicada después de éxito y la instantánea se persiste en cada paso. El rollback recorre el lote en orden inverso.

El MVP no implementa borrado de archivos, revocación de permisos, desinstalación, restablecimiento de fábrica, root, bootloader ni bypass de autenticación.
