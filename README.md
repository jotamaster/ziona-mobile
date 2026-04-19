# zionamobile

App móvil **Expo** (React Native) para Ziona. Usa el mismo backend Nest (`zionaback`) y el mismo flujo de autenticación que la web: Google → `POST /auth/exchange` → JWT almacenado con `expo-secure-store`.

## Requisitos

- **Node.js** ≥ 20.19.4 (Expo SDK 54 / React Native 0.81).
- Backend Ziona accesible desde el dispositivo o emulador (misma red o URL pública).
- Cuenta **Google Cloud** con OAuth: cliente tipo **Web** (obligatorio para Android y para `configure()`), cliente **iOS** si aplica, y en Android el SHA-1 de debug/release en la consola de Google.

## Configuración

1. Copia `.env.example` a `.env` y rellena:

   - `EXPO_PUBLIC_API_BASE_URL` — URL del API sin barra final (ej. `http://192.168.1.10:3000` si el backend está en tu LAN).
   - `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` — ID de cliente OAuth **Web**.
   - `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` — ID de cliente **iOS** (recomendado en iOS).
   - `EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME` — esquema invertido del cliente iOS para el plugin (ej. `com.googleusercontent.apps.xxxxx`).

2. **No uses Expo Go** para iniciar sesión con Google: `@react-native-google-signin/google-signin` requiere un **development build** nativo.

   ```bash
   npm install
   npx expo prebuild
   npm run ios
   # o
   npm run android
   ```

   Eso compila e instala el **development build** en simulador/emulador (puede tardar la primera vez).

   En siguientes sesiones, si solo cambias JS/TS: `npm run start:dev` y abre la app **zionamobile** ya instalada (o pulsa `i` / `a` en la terminal de Metro). Si Metro dice que no hay dev build, vuelve a ejecutar `npm run ios` o `npm run android`.

3. Opcional — builds en la nube con **EAS**:

   ```bash
   npm install -g eas-cli
   eas login
   eas init
   ```

   Tras `eas init`, EAS puede añadir `extra.eas.projectId` en `app.config.ts`. Los perfiles están en `eas.json` (`development`, `preview`, `production`).

## Scripts

| Comando | Descripción |
| -------- | ----------- |
| `npm start` | Metro estándar (proyectos con Expo Go; **este proyecto usa dev client**, preferir `start:dev` tras el primer build) |
| `npm run start:dev` | Metro enlazado al **development build** (rápido; el binario nativo debe estar ya instalado) |
| `npm run ios` / `npm run android` | Compila e instala el development build (`expo run:ios` / `expo run:android`). Úsalo la primera vez o tras cambiar plugins/código nativo |
| `npm run prebuild` | Genera o actualiza `ios/` y `android/` |
| `npm run typecheck` | `tsc --noEmit` |

## Estructura relevante

- `src/lib/auth/` — intercambio con backend (`exchange.ts`), token en Secure Store, Google Sign-In.
- `src/lib/api/` — cliente HTTP: espacios, miembros, tareas (CRUD, eventos, asignaciones), invitaciones.
- `src/navigation/` — **drawer** (Inicio, Espacios, Invitaciones, apariencia, Salir) y **stack** en Home: **hub** (`HomeHub`) → lista/gestión de espacios (`SpacesList`) → detalle de espacio → tarea → admin.
- `src/context/ThemeContext.tsx` — tema Neumorphism claro/oscuro, preferencia persistida (`AsyncStorage`), `useNeuTheme()` para estilos.
- `src/context/AuthContext.tsx` — sesión y login/logout.
- `src/context/SelectedSpaceContext.tsx` — lista de espacios y **espacio activo** persistido (`ziona:activeSpaceId`, misma clave que la web).
- `src/screens/` — login, hub de espacio activo (módulos; hoy «Tareas»), pantalla Espacios (crear/listar/eliminar), detalle de tarea, invitaciones, admin de espacio.

**Inicio / hub:** con espacios, el inicio muestra el espacio activo y accesos por módulos (p. ej. tareas); crear espacios ocurre en **Espacios**. Sin espacios, mensaje alineado con la web y enlace a administración de espacios. Sin modo offline.

## Pruebas en dispositivos reales

- **iOS**: TestFlight vía EAS Submit, o instalación directa con perfil de desarrollo.
- **Android**: APK/AAB interno (Play Internal testing) o `adb install` del artefacto de build.

Comprueba que el teléfono alcanza `EXPO_PUBLIC_API_BASE_URL` (firewall, HTTPS en producción, certificados).

## iOS: error «missing support for the following URL schemes»

1. En `.env`, pon `EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME` **exactamente** con la cadena que indica el mensaje de error (empieza por `com.googleusercontent.apps.` y **no** lleva el sufijo `.apps.googleusercontent.com`).
2. Regenera el proyecto nativo para que el plugin escriba el esquema en `Info.plist`:

   ```bash
   npx expo prebuild --clean
   npm run ios
   ```

Si cambiaste solo `.env` sin volver a hacer `prebuild`, el simulador seguirá con el esquema antiguo.

## Error `invalid_audience` / «Audience is not a valid client ID»

`GoogleSignin.configure()` usa **`webClientId`** = cliente OAuth tipo **Aplicación web**, no el cliente iOS.

1. En [Google Cloud Console](https://console.cloud.google.com/) → **APIs y servicios** → **Credenciales** → **Crear credenciales** → **ID de cliente de OAuth** → tipo **Aplicación web** (puede llamarse “Cliente web” o “Web client”).
2. Copia ese **ID de cliente** completo a `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`.
3. El cliente **iOS** (pantalla “Ziona Mobile iOS”, bundle `com.ziona.zionamobile`) va solo en `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` y su esquema en `EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME`.

Si en `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` pusiste por error el ID del cliente **iOS**, aparece exactamente `invalid_audience`. Debes tener **dos** credenciales en el mismo proyecto: una Web y una iOS.

Tras corregir `.env`, reinicia Metro (`npm run start:dev`) o vuelve a lanzar la app; no suele hacer falta `prebuild` solo por cambiar el Web client ID (es lectura en JS en tiempo de ejecución).

**Checklist si sigue `invalid_audience`:**

1. En **zionaweb** el valor correcto es **`GOOGLE_CLIENT_ID`** (no el secret). En **zionamobile** debe ir en **`EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`** el mismo string que `…apps.googleusercontent.com`.
2. En [Google Cloud](https://console.cloud.google.com/) → Credenciales, abre ese ID y confirma que el **tipo** es **Aplicación web**, no iOS ni Android.
3. El cliente **iOS** y el **Web** deben estar en el **mismo proyecto** de Google Cloud.
4. Tras editar `.env`, reinicia Metro con caché limpia: `npx expo start --clear` (o cierra Metro y vuelve a abrir).
