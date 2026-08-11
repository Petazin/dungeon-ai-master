# Changelog

Todos los cambios notables de este proyecto se documentarán en este archivo.

## [Unreleased] - 2026-05-16

### Añadido (Added)
- **Campos Obligatorios Dinámicos**: Si se crea una campaña sin módulo oficial, la Descripción y el Lore pasan a ser estrictamente obligatorios (con advertencias visuales y bloqueo de botón) para no dejar a la IA sin contexto.
- **Asistencia de Redacción con IA**: Nuevos botones "Mejorar" en los campos de Descripción y Lore. Al pulsarlos, Gemini toma las notas sueltas del usuario y las reescribe en un tono épico y organizado, eliminando los tiempos de espera largos de la función anterior.
- **Detalles en Tarjetas de Campaña**: El dashboard ahora muestra a los personajes que participan en cada campaña con un avatar generado con sus iniciales.
- **Contador de Días**: Las tarjetas de campaña muestran la cantidad de días transcurridos desde que se creó la sesión.
- **Eliminación de Campañas**: El dueño (Owner) de una campaña ahora puede eliminarla permanentemente mediante un botón en la tarjeta de la campaña.
- **Reglas de Seguridad**: Actualización en `firestore.rules` para autorizar la acción de `delete` exclusivamente al propietario de la campaña.

### Corregido (Fixed)
- Solucionado el error que causaba que una campaña volviera a aparecer en el listado tras ser borrada optimísticamente debido al rechazo del servidor por falta de permisos.
- Sustitución del componente `<Button>` de UI en `CampaignView.tsx` por un `<button>` nativo de HTML para asegurar la correcta propagación del evento de retorno al menú principal.
