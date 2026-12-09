# Configuración inicial de Google

## 1. Crear la hoja

1. Crear una hoja nueva en Google Sheets.
2. En **Extensiones → Apps Script** pegar el contenido de `backend/apps-script/Code.gs`.
3. Ejecutar `inicializarHojas` una vez.
4. Autorizar los permisos solicitados.
5. Pulsar **Implementar → Nuevas implementación**.
6. Elegir **Aplicación web**.
7. Ejecutar como la cuenta propia y permitir acceso a todos.

## 2. Conectar la PWA

Cuando tengas la URL que termina en `/exec`, se agregará una configuración de API y se reemplazará el almacenamiento local por la sincronización con Sheets.

## 3. Activar GitHub Pages

En el repositorio:

1. Abrir **Settings → Pages**.
2. En **Build and deployment**, elegir `Deploy from a branch`.
3. Seleccionar `main` y `/ (root)`.
4. Esperar el enlace público generado por GitHub.

## 4. Importante

El repositorio público no contiene credenciales ni secretos. Los permisos de edición se definirán después al añadir Google Sign-In.
