---
title: Claves de acceso e inicio de sesión para apps
sidebar_label: Claves de acceso
sidebar_position: 2
description: Cómo demuestra tu código que puede leer tus datos de Rent Party. Las claves de acceso y sus permisos, la regla de 10 minutos para volver a ver una, las fechas de vencimiento, OAuth para apps, los límites de solicitudes y la forma de los errores.
topics: [account]
last_update:
  date: 2026-12-11
---

Una clave de acceso es un secreto largo que tu código envía en cada solicitud como `Authorization: Bearer <key>`. La creas en **Ajustes → Otras apps**, marcas qué puede ver, eliges cuándo deja de funcionar y la quitas cuando quieras. Una app que se conecta en tu nombre usa OAuth, así que nunca tienes que entregarle una clave.

## ¿Cómo creas una clave? {#make-a-token}

1. Abre **Ajustes → Otras apps → Claves de acceso** y elige **Crear clave de acceso**.
2. Ponle un nombre que reconozcas dentro de un mes. *Hoja de la noche de juego* dice más que *clave 1*.
3. Marca qué puede ver y elige cuándo deja de funcionar.
4. Elige **Crear la clave**. Se muestra completa, con un botón para copiarla. Guárdala en un lugar seguro antes de cerrar el panel.

Después, la lista muestra el nombre de cada clave, qué puede ver, sus primeros caracteres, su fecha de vencimiento y cuándo se usó por última vez. Nunca la clave completa. Recibes un correo cada vez que se crea o se reemplaza una clave, así que no se te escapará una que no hayas creado.

## ¿Puedes volver a ver una clave? {#reveal}

Sí, dentro de los **10 minutos posteriores al inicio de sesión**. Elige **Mostrar** en su fila:

| Cuándo | Qué sucede |
|---|---|
| Iniciaste sesión hace menos de 10 minutos | Se muestra la clave. Se oculta de nuevo después de un minuto o cuando sales del campo. |
| Iniciaste sesión hace más tiempo | Rent Party te lo indica y ofrece **Inicia sesión de nuevo para mostrarlo**, que te devuelve a la misma fila. |
| La verificación en dos pasos está activada | También escribes un código de tu app de autenticación, incluso dentro de esos 10 minutos. |

¿Por qué tanto cuidado? Mantener la sesión iniciada durante semanas es cómodo, pero un teléfono prestado se ve exactamente igual. Un inicio de sesión reciente demuestra que eres tú quien lo pide. **Mostrar** funciona 10 veces por hora, cada uso queda registrado en tu cuenta y una clave nunca se envía por correo.

## ¿Qué significan los permisos? {#scopes}

Cada parte de tus datos tiene un permiso de lectura. Las partidas guardadas tienen uno más:

| Permiso | Permite a la clave |
|---|---|
| `<part>:read` | Leer tu perfil y estadísticas, resultados de partidas terminadas, insignias e historial de puntuación, o partidas guardadas. |
| `saves:delete` | Eliminar una de tus partidas guardadas. |

Ningún permiso permite cambiar una partida, un perfil o un resultado. Los nombres exactos de los permisos están en el [archivo OpenAPI](./api.md#reference).

**Eliminar requiere un permiso aparte.** Leer partidas guardadas no permite que una clave las elimine. El permiso de eliminación aparece aparte en la pantalla, bajo **Qué puede cambiar**, y está desactivado hasta que lo marques. Los permisos de una clave nunca aumentan después de crearla: si necesitas más, crea una clave nueva y quita la anterior. Ninguna clave puede tener un permiso de equipo, nunca.

## ¿Cuánto dura una clave? {#expiry}

Eliges **30, 90 o 365 días**, o **Nunca**. Una clave que puede eliminar partidas guardadas necesita fecha de vencimiento, así que **Nunca** queda desactivado mientras esa casilla esté marcada. La lista muestra la fecha de vencimiento de cada clave. Rent Party te envía un correo 7 días antes de que venza una clave, salvo que ya la hayas reemplazado. Después de esa fecha, todas las solicitudes hechas con ella reciben `401`.

## ¿Cómo reemplazas o quitas una clave? {#rotate-and-revoke}

- **Reemplazar** crea una clave nueva con el mismo nombre y los mismos permisos. Dura 90 días, o no tiene fecha de vencimiento si la anterior no la tenía. La clave anterior sigue funcionando 24 horas mientras colocas la nueva en tu código, y después deja de funcionar.
- **Quitar** detiene una clave de inmediato. La siguiente solicitud hecha con ella recibe `401`. Tócalo dos veces para confirmar; no aparece ningún cuadro de diálogo.

Al eliminar tu cuenta de Rent Party, también se quitan todas tus claves, apps conectadas y webhooks.

## ¿Cómo se conecta una app sin una clave? {#oauth}

Mediante OAuth 2.1, el mismo inicio de sesión que usa un asistente de IA. La app te envía a la página de consentimiento de Rent Party, `https://rentparty.aoneahsan.com/oauth/consent`, donde ves:

- el nombre de la app y la dirección a la que te devolverá;
- la cuenta de Rent Party a la que está a punto de acceder;
- lo que pide, explicado con frases claras, con la lectura y la eliminación separadas, cada una con su propia casilla, y la eliminación desmarcada;
- **Aprobar** y **Rechazar**, uno junto al otro.

Con la verificación en dos pasos activada, al tocar Aprobar se pide un código. Después, la app aparece en **Ajustes → Otras apps → Apps conectadas**, donde puedes cambiarle el nombre o quitarla. Al quitarla, pierde el acceso en su siguiente solicitud. Más sobre esa página: [Asistentes de IA](./mcp.md#consent).

## ¿Cuántas solicitudes puedes enviar? {#rate-limits}

Cada clave y cada app conectada tienen **120 solicitudes por minuto**. Por encima hay un total diario para toda tu cuenta, que fija tu plan. Todas tus claves y apps lo comparten, así que crear más claves no lo aumenta. Ajustes → Otras apps muestra los límites de tu plan junto al uso de hoy, que vuelve a empezar a medianoche UTC.

Cada respuesta incluye tres encabezados:

| Encabezado | Significado |
|---|---|
| `RateLimit-Limit` | Solicitudes permitidas durante este intervalo. |
| `RateLimit-Remaining` | Solicitudes que quedan. |
| `RateLimit-Reset` | Segundos hasta que se reinicie el intervalo. |

Si superas el límite, recibes `429` con un encabezado `Retry-After`. Espera esa cantidad de segundos antes de intentarlo otra vez.

Si envías muchas solicitudes a la vez, la plataforma de alojamiento puede responder `546` antes de que Rent Party las reciba. Envíalas una tras otra, o en grupos pequeños, y reintenta un `546` después de un segundo.

## ¿Cómo es un error? {#errors}

Todos los errores, en todas las rutas, siguen la misma estructura:

```json
{
  "error": {
    "code": "reauth_required",
    "message": "Sign in again to do this. Revealing or creating a key needs a sign-in from the last 10 minutes.",
    "details": { "max_age_seconds": 600, "needs_aal2": false },
    "correlation_id": "…"
  }
}
```

Programa según `code`. `message` está pensado para las personas y su redacción puede cambiar. Si nos escribes por una solicitud fallida, incluye el `correlation_id`: nos permite encontrar esa solicitud sin más datos.

| Estado | Suele significar |
|---|---|
| `401` | Falta la clave, es incorrecta o ya se quitó o venció. |
| `403` | A la clave le falta un permiso (`details` lo indica), o hace falta iniciar sesión de nuevo. |
| `404` | No existe ese identificador en tus datos; también cubre los datos de otras personas. |
| `429` | Llegaste al límite. Consulta `Retry-After`. |

La lista completa de códigos está en el [archivo OpenAPI](./api.md#reference).
