import {
  GoogleSignin,
  isErrorWithCode,
} from "@react-native-google-signin/google-signin";
import { Platform } from "react-native";

import {
  getGoogleIosClientId,
  getGoogleWebClientId,
} from "@/lib/config";

/** Android CommonStatusCodes.DEVELOPER_ERROR — SHA-1 / package / cliente OAuth mal enlazados. */
const ANDROID_DEVELOPER_ERROR_CODE = "10";

function mapNativeGoogleSignInError(e: unknown): Error {
  if (isErrorWithCode(e)) {
    const code = String(e.code);
    if (code === ANDROID_DEVELOPER_ERROR_CODE) {
      return new Error(
        "OAuth Android: en Google Cloud → Credenciales, cliente OAuth tipo «Android» con paquete com.ziona.zionamobileandroid " +
          "y el SHA-1 del keystore que firma el build debug (en proyectos Expo/prebuild suele ser android/app/debug.keystore, " +
          "no el de ~/.android/debug.keystore). Compruébalo con: desde android/ ejecuta ./gradlew signingReport (Variant: debug) " +
          "o keytool -list -v -keystore app/debug.keystore -alias androiddebugkey (desde la carpeta android/). " +
          "EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID = cliente «Aplicación web» (zionaweb). Tras guardar, espera unos minutos y reinicia.",
      );
    }
  }
  if (e instanceof Error && e.message.includes("DEVELOPER_ERROR")) {
    return new Error(
      "OAuth Android: revisa paquete + SHA-1 en el cliente Android de Google Cloud (SHA-1 del debug.keystore del proyecto en android/app/). " +
        "Ver ./gradlew signingReport en android/. Web Client ID en .env.",
    );
  }
  return e instanceof Error ? e : new Error(String(e));
}

/** Usuario cerró el diálogo de Google; la UI no debe mostrarlo como fallo. */
export class SignInCancelledError extends Error {
  constructor() {
    super("SIGN_IN_CANCELLED");
    this.name = "SignInCancelledError";
  }
}

export function isSignInCancelledError(e: unknown): boolean {
  return e instanceof SignInCancelledError;
}

export function configureGoogleSignIn(): void {
  const webClientId = getGoogleWebClientId();
  const iosClientId = getGoogleIosClientId();

  if (Platform.OS === "ios") {
    if (!iosClientId || !webClientId) {
      return;
    }
    if (__DEV__ && webClientId.trim() === iosClientId.trim()) {
      throw new Error(
        "EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID no puede ser el mismo que EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID. " +
          "En zionaweb copia el valor de GOOGLE_CLIENT_ID (credencial tipo «Aplicación web» en Google Cloud), no el ID del cliente iOS.",
      );
    }
    GoogleSignin.configure({
      iosClientId,
      webClientId,
    });
    return;
  }

  // Android: solo hace falta el ID del cliente OAuth tipo «Aplicación web».
  // El cliente Android en Google Cloud se enlaza por package name + SHA-1, no se pasa aquí.
  if (!webClientId) {
    return;
  }
  GoogleSignin.configure({ webClientId });
}

export async function signInWithGoogle(): Promise<{
  email: string;
  name: string;
  imageUrl?: string;
  googleSub: string;
}> {
  const webClientId = getGoogleWebClientId();
  if (!webClientId) {
    throw new Error("EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID is not set.");
  }
  if (Platform.OS === "ios" && !getGoogleIosClientId()) {
    throw new Error(
      "EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID is not set. En Google Cloud crea un cliente OAuth tipo iOS para el bundle de la app.",
    );
  }

  if (Platform.OS === "android") {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  }

  let res: Awaited<ReturnType<typeof GoogleSignin.signIn>>;
  try {
    res = await GoogleSignin.signIn();
  } catch (e) {
    throw mapNativeGoogleSignInError(e);
  }

  if (res.type !== "success") {
    throw new SignInCancelledError();
  }

  const u = res.data.user;
  const email = u.email;
  const googleSub = u.id;
  if (!email || !googleSub) {
    throw new Error("Perfil de Google incompleto (email o id).");
  }

  const name = (u.name?.trim() && u.name.trim().length > 0 ? u.name : email) as string;
  const imageUrl = u.photo ?? undefined;

  return { email, name, imageUrl, googleSub };
}

export async function signOutGoogle(): Promise<void> {
  try {
    await GoogleSignin.signOut();
  } catch {
    /* ignore */
  }
}
