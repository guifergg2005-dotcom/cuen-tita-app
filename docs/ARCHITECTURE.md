# Arquitectura de Cuen-tita (`by F.G`) — 100% Local y Privada

Monorepo **Turborepo + TypeScript** diseñado para funcionar en **iOS (iPhone), Android y Web** guardando el 100% de la información **directamente en el dispositivo de cada usuario** (sin servidores externos, sin Firebase y sin IA).

## Seguridad y Desbloqueo (Estilo Y Altoque)

- **iPhone (iOS):** Desbloqueo con **Face ID / Touch ID** (`expo-local-authentication`) + **Patrón 3×3** con hash seguro guardado en **iOS Keychain** (`expo-secure-store`).
- **Android:** Desbloqueo con **Huella digital / Biometría** + **Patrón 3×3** guardado en **Android Keystore**.
- **Web:** Bloqueo con **Patrón 3×3** local + exportación e importación de respaldo JSON en el dispositivo.
- **Modo Dual `Personal` ↔ `Empresa`:** Cambia entre finanzas personales y de negocio en la misma cuenta.
- **Edición Exclusiva VIP para Wendy:** Registro con *Wendy / Wendy Guerrero / Wendy Guerrero Calva / Wendy Gerrero Calva* + `925717923` desbloquea la carta con confeti de `F.G`, tema **Obsidiana & Rosa (Negro/Rosado)**, notificaciones personalizadas locales, **Mi Catálogo con fotos** y **Ventas con motor `Coti Ya GG`** (con exportación PDF nativa).

## Cómo instalar de forma segura en iPhone (y Android)

### Opción 1 — Prueba inmediata en tu iPhone (gratis, sin Apple Developer)
1. Instala **Expo Go** desde el App Store oficial en tu iPhone (o Google Play en Android).
2. En tu PC, ejecuta:
   ```bash
   npm run dev:mobile
   ```
3. Escanea el código QR con la cámara de tu iPhone para abrir **Cuen-tita** de inmediato.

### Opción 2 — App independiente y segura en iPhone (TestFlight / App Store con EAS Build)
La configuración de Apple ya está lista en `apps/mobile/app.json` (`ITSAppUsesNonExemptEncryption: false`, `NSFaceIDUsageDescription`, `bundleIdentifier: com.fg.cuentita`) y `apps/mobile/eas.json`:
1. Instala EAS CLI e inicia sesión en Expo:
   ```bash
   npm install -g eas-cli
   eas login
   ```
2. Entra a `apps/mobile` y compila en los servidores de Expo (no necesitas Mac):
   ```bash
   cd apps/mobile
   eas build --platform ios --profile production
   ```
3. Súbela a **TestFlight** (con cuenta Apple Developer) para instalarla en cualquier iPhone de forma 100% oficial y segura sin advertencias ni perfiles no confiables:
   ```bash
   eas submit --platform ios
   ```
4. Para **Android (APK instalable directo)**:
   ```bash
   eas build --platform android --profile preview
   ```

## Comandos Rápidos

```bash
npm run dev:web      # Web App + Landing en http://localhost:3000
npm run dev:mobile   # App iOS y Android (QR para Expo Go)
npm test             # Pruebas unitarias de @control-gastos/core
npm run typecheck    # Verificación TypeScript en core, web y mobile
```
