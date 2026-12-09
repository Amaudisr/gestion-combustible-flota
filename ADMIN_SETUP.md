# Configurar el PIN administrador

La edición del precio de galón se valida en Apps Script; deshabilitar el campo del navegador por sí solo no sería suficiente.

1. En el editor de Apps Script abre **Configuración del proyecto** (icono de engranaje).
2. En **Propiedades de secuencia de comandos**, pulsa **Añadir propiedad de secuencia de comandos**.
3. Nombre: `ADMIN_PIN`.
4. Valor: crea un PIN/contraseña largo y único, de al menos 8 caracteres. No lo pongas en un archivo del repositorio ni lo envíes por chat.
5. Pulsa **Guardar propiedades de secuencia de comandos**.
6. Actualiza el código desde `backend/apps-script/Code.gs`, guarda y vuelve a implementar como **Nueva versión**.
7. Configura el precio desde **Configuración** en la PWA. El formulario de combustible lo mostrará como solo lectura y Apps Script aplicará el valor configurado aunque un cliente altere el formulario.

El PIN compartido es una barrera provisional para un prototipo público, no autenticación robusta por usuario. Para operar con datos reales hay que implementar inicio de sesión Google y autorización individual por rol antes de exponer la aplicación públicamente.
