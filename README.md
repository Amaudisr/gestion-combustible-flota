# Gestión de combustible para flota

PWA en español para gestión de combustible de flota. Moneda DOP; combustible en galones; distancia en kilómetros. La interfaz se aloja en GitHub Pages y el backend de prototipo usa Apps Script, Google Sheets y Drive.

## Funciones actuales

- Gestión local y sincronización de vehículos y cargas con Sheets.
- Fotos obligatorias de odómetro y dispensador, guardadas privadas en Drive.
- Precio por galón administrado en Configuración y de solo lectura al registrar cargas.
- Apps Script valida el PIN administrador y aplica el precio del servidor; no confía en el precio enviado por el navegador.
- Resumen y reportes básicos con filtros, gráficos, gastos por estación y rendimiento cuando existen dos cargas de tanque lleno.
- Indicador de conexión y cola local de solicitudes sin conexión.

## Publicar la PWA

GitHub Pages desde `main` y `/(root)`. Dirección: https://amaudisr.github.io/gestion-combustible-flota/

## Apps Script

1. Pega `backend/apps-script/Code.gs` en el editor Apps Script asociado a la hoja.
2. Ejecuta `inicializarHojas` una vez.
3. En **Configuración del proyecto → Propiedades de secuencia de comandos**, agrega `ADMIN_PIN` con un valor secreto largo.
4. Implementa como aplicación web y configura acceso conforme a tu uso.
5. En cada actualización, publica **Nueva versión** de la implementación.
6. Sigue `ADMIN_SETUP.md` para el PIN.

## Limitaciones importantes

- GitHub Pages es público. Esta versión no implementa autenticación individual, roles seguros, ni control de acceso de conductores. El PIN de configuración es solo una protección inicial y compartida.
- Las escrituras desde el navegador usan una solicitud opaca de Apps Script; la interfaz indica que se envió, pero debe verificarse en Sheets/Drive para confirmar el resultado. No interpretes “enviado” como confirmación de persistencia.
- Las llamadas sin conexión se guardan en el navegador de ese dispositivo; no se sincronizan entre dispositivos hasta tener red.
- Antes de usar datos reales se debe añadir Google Sign-In, controles por rol en el backend, y pruebas de permisos y recuperación.

## Ejecutar localmente

```bash
python3 -m http.server 8080
```

Abre `http://localhost:8080`.
