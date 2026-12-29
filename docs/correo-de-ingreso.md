# Correo de ingreso

Configuración del panel de Supabase. No se guarda en el repositorio, así que hay que repetirla si se crea otro proyecto.

Orden: primero publicar la página `/auth/confirm`, después cambiar las plantillas. Al revés, los enlaces dan error.

## 1. Contraseña de aplicación de Gmail

1. Usar una cuenta de Gmail propia del proyecto (quien recibe el mail ve esa dirección).
2. Activar la verificación en dos pasos en <https://myaccount.google.com/security>.
3. Crear la contraseña en <https://myaccount.google.com/apppasswords>. Son 16 letras y se cargan sin espacios.

No pegarla en chats, mails ni en el repositorio.

## 2. SMTP

<https://supabase.com/dashboard/project/swobmmjjmcshpyhvtnrd/auth/smtp>

| Campo | Valor |
|---|---|
| Enable Custom SMTP | activado |
| Sender email | la cuenta de Gmail |
| Sender name | Olleando |
| Host | smtp.gmail.com |
| Port | 465 |
| Username | la cuenta de Gmail |
| Password | la contraseña de aplicación |

## 3. Direcciones

<https://supabase.com/dashboard/project/swobmmjjmcshpyhvtnrd/auth/url-configuration>

- Site URL: `https://olleando.vercel.app`
- Redirect URLs: `https://olleando.vercel.app/auth/callback`

## 4. Plantillas

<https://supabase.com/dashboard/project/swobmmjjmcshpyhvtnrd/auth/templates>

**Confirm signup**, asunto `Confirmá tu cuenta de Olleando`:

```html
<h2>Confirmá tu cuenta</h2>
<p><a href="https://olleando.vercel.app/auth/confirm?token_hash={{ .TokenHash }}">Confirmar mi cuenta</a></p>
<p>El enlace vence y sirve una sola vez. Si no creaste una cuenta, ignorá este mail.</p>
```

**Reset Password**, asunto `Tu contraseña de Olleando`:

```html
<h2>Elegí tu contraseña</h2>
<p><a href="https://olleando.vercel.app/auth/confirm?token_hash={{ .TokenHash }}&type=recovery">Elegir contraseña</a></p>
<p>El enlace vence y sirve una sola vez. Si no lo pediste, ignorá este mail.</p>
```

La plantilla **Magic Link** ya no se usa.

En <https://supabase.com/dashboard/project/swobmmjjmcshpyhvtnrd/auth/providers>, proveedor Email: dejar activado **Confirm email** y poner 8 como largo mínimo de contraseña.

## 5. Prueba

Con un mail que no sea miembro de la organización en Supabase: crear la cuenta, confirmar desde el teléfono, salir, volver a entrar con la contraseña y probar “Olvidé mi contraseña”.

Cuando haya dominio propio, reemplazar Gmail por un proveedor de envío y actualizar la dirección de la plantilla.
