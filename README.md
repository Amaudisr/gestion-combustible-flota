# Gestión de combustible para flota

PWA gratuita para registrar combustible en República Dominicana. Usa DOP, galones y kilómetros, y puede trabajar sin conexión.

## Estado inicial

Esta versión incluye:

- Registro de vehículos activos e inactivos.
- Registro obligatorio de fotos del odómetro y dispensador.
- Guardado local y cola de sincronización sin conexión.
- Roles preparados para Administrador, Conductor y Auditor.
- Historial de cambios preparado para correcciones administrativas.
- Indicadores básicos de galones, gastos y kilómetros por galón.
- Diseño responsive para móvil y escritorio.

La integración real con Google Sheets y Google Apps Script se realizará después de configurar el proyecto en Google.

## Ejecutar localmente

```bash
python3 -m http.server 8080
```

Abrir `http://localhost:8080`.

## Alojamiento gratuito

GitHub Pages puede servir esta PWA desde la carpeta raíz. En el repositorio, configurar Pages para desplegar desde la rama `main` y la carpeta `/ (root)`.

## Próximos pasos

1. Crear el proyecto y el despliegue web en Apps Script o Google Sheets.
2. Configurar Google Sign-In.
3. Conectar `app.js` con la API de Apps Script.
4. Activar almacenamiento de fotos en Google Drive.
