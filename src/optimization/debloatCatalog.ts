import type { Risk } from "../core/types.js";

export type DebloatGroup = "clima" | "gaming" | "meta" | "multimedia" | "conectividad" | "extras" | "google-opcional";
export interface DebloatEntry {
  packageName: string;
  group: DebloatGroup;
  manufacturer?: "HONOR" | "SAMSUNG" | "XIAOMI";
  title: string;
  sacrifice: string;
  risk: Risk;
}

export const debloatCatalog: readonly DebloatEntry[] = [
  { packageName: "com.hihonor.android.totemweather", group: "clima", manufacturer: "HONOR", title: "Clima HONOR", sacrifice: "Pierdes clima y widgets meteorológicos HONOR.", risk: "bajo" },
  { packageName: "com.hihonor.gameassistant", group: "gaming", manufacturer: "HONOR", title: "Asistente de juegos HONOR", sacrifice: "Pierdes overlay, atajos y optimización HONOR para juegos.", risk: "medio" },
  { packageName: "com.hihonor.game.kitserver", group: "gaming", manufacturer: "HONOR", title: "Kit de juegos HONOR", sacrifice: "Pierdes el backend de funciones gaming; deshabilitar junto al asistente.", risk: "medio" },
  { packageName: "com.facebook.appmanager", group: "meta", title: "Meta App Manager", sacrifice: "Pierdes administración y actualización auxiliar de apps Meta.", risk: "medio" },
  { packageName: "com.facebook.services", group: "meta", title: "Meta Services", sacrifice: "Puede afectar notificaciones e integración de Facebook.", risk: "medio" },
  { packageName: "com.facebook.system", group: "meta", title: "Meta System", sacrifice: "Pierdes integración auxiliar preinstalada de Meta.", risk: "medio" },
  { packageName: "com.hihonor.hnmusicplayer", group: "multimedia", manufacturer: "HONOR", title: "Música HONOR", sacrifice: "Pierdes el reproductor de música HONOR.", risk: "bajo" },
  { packageName: "com.hihonor.hnvideoplayer", group: "multimedia", manufacturer: "HONOR", title: "Video HONOR", sacrifice: "Pierdes el reproductor de video HONOR.", risk: "bajo" },
  { packageName: "com.hihonor.videoeditor", group: "multimedia", manufacturer: "HONOR", title: "Editor de video HONOR", sacrifice: "Pierdes la edición integrada de videos.", risk: "bajo" },
  { packageName: "com.honor.browser", group: "multimedia", manufacturer: "HONOR", title: "Navegador HONOR", sacrifice: "Pierdes el navegador HONOR; conserva otro navegador instalado.", risk: "medio" },
  { packageName: "com.hihonor.android.instantshare", group: "conectividad", manufacturer: "HONOR", title: "HONOR Share", sacrifice: "Pierdes compartir rápido con dispositivos HONOR.", risk: "medio" },
  { packageName: "com.hihonor.nearby", group: "conectividad", manufacturer: "HONOR", title: "HONOR Nearby", sacrifice: "Pierdes descubrimiento y conexión cercana HONOR.", risk: "medio" },
  { packageName: "com.hihonor.airlink", group: "conectividad", manufacturer: "HONOR", title: "HONOR AirLink", sacrifice: "Pierdes funciones entre dispositivos HONOR.", risk: "medio" },
  { packageName: "com.hihonor.synergy", group: "conectividad", manufacturer: "HONOR", title: "HONOR Synergy", sacrifice: "Pierdes colaboración multipantalla HONOR.", risk: "medio" },
  { packageName: "com.hihonor.linktowindowsservice", group: "conectividad", manufacturer: "HONOR", title: "Enlace a Windows HONOR", sacrifice: "Pierdes integración con Windows.", risk: "bajo" },
  { packageName: "com.hihonor.assetsync", group: "conectividad", manufacturer: "HONOR", title: "Sincronización HONOR", sacrifice: "Puede afectar sincronización de recursos entre dispositivos HONOR.", risk: "medio" },
  { packageName: "com.hihonor.assetsyncservice", group: "conectividad", manufacturer: "HONOR", title: "Servicio de sincronización HONOR", sacrifice: "Puede afectar sincronización de recursos entre dispositivos HONOR.", risk: "medio" },
  { packageName: "com.hihonor.tips", group: "extras", manufacturer: "HONOR", title: "Consejos HONOR", sacrifice: "Pierdes consejos y tutoriales del fabricante.", risk: "bajo" },
  { packageName: "com.hihonor.android.upgradeguide", group: "extras", manufacturer: "HONOR", title: "Guía de actualización HONOR", sacrifice: "Pierdes la guía posterior a actualizaciones; no desactiva OTA.", risk: "bajo" },
  { packageName: "com.hihonor.magazine", group: "extras", manufacturer: "HONOR", title: "Revista de pantalla de bloqueo", sacrifice: "Pierdes fondos y contenido rotativo de bloqueo.", risk: "bajo" },
  { packageName: "com.hihonor.printservice", group: "extras", manufacturer: "HONOR", title: "Impresión HONOR", sacrifice: "Pierdes impresión mediante el servicio HONOR.", risk: "bajo" },
  { packageName: "com.hihonor.android.fmradio", group: "extras", manufacturer: "HONOR", title: "Radio FM", sacrifice: "Pierdes la aplicación Radio FM.", risk: "bajo" },
  { packageName: "com.hihonor.compass", group: "extras", manufacturer: "HONOR", title: "Brújula HONOR", sacrifice: "Pierdes la aplicación Brújula.", risk: "bajo" },
  { packageName: "com.hihonor.email", group: "extras", manufacturer: "HONOR", title: "Correo HONOR", sacrifice: "Pierdes el cliente de correo HONOR.", risk: "bajo" },
  { packageName: "com.aura.oobe.honor", group: "extras", manufacturer: "HONOR", title: "Recomendaciones de aplicaciones HONOR", sacrifice: "Pierdes recomendaciones/promociones de configuración.", risk: "bajo" },
  { packageName: "com.google.android.apps.wellbeing", group: "google-opcional", title: "Bienestar Digital", sacrifice: "Pierdes estadísticas, límites de apps y modo concentración.", risk: "medio" },
  { packageName: "com.google.android.apps.youtube.music", group: "google-opcional", title: "YouTube Music", sacrifice: "Pierdes YouTube Music.", risk: "bajo" },
  { packageName: "com.google.android.videos", group: "google-opcional", title: "Google TV", sacrifice: "Pierdes Google TV y su biblioteca local.", risk: "bajo" },
  { packageName: "com.google.android.apps.tachyon", group: "google-opcional", title: "Google Meet", sacrifice: "Pierdes Google Meet.", risk: "bajo" },
  { packageName: "com.google.android.apps.bard", group: "google-opcional", title: "Gemini", sacrifice: "Pierdes Gemini como aplicación/asistente.", risk: "medio" },
  { packageName: "com.google.android.printservice.recommendation", group: "google-opcional", title: "Recomendador de impresión Google", sacrifice: "Pierdes recomendaciones de servicios de impresión.", risk: "bajo" },
  { packageName: "com.samsung.android.game.gamehome", group: "gaming", manufacturer: "SAMSUNG", title: "Samsung Gaming Hub", sacrifice: "Pierdes Gaming Hub.", risk: "medio" },
  { packageName: "com.samsung.android.game.gametools", group: "gaming", manufacturer: "SAMSUNG", title: "Samsung Game Tools", sacrifice: "Pierdes herramientas de juego.", risk: "medio" },
  { packageName: "com.samsung.android.app.tips", group: "extras", manufacturer: "SAMSUNG", title: "Consejos Samsung", sacrifice: "Pierdes consejos del fabricante.", risk: "bajo" },
  { packageName: "com.miui.analytics", group: "extras", manufacturer: "XIAOMI", title: "Analítica MIUI", sacrifice: "Pierdes telemetría de uso MIUI.", risk: "bajo" },
  { packageName: "com.miui.msa.global", group: "extras", manufacturer: "XIAOMI", title: "Anuncios MIUI", sacrifice: "Puede reducir recomendaciones y anuncios MIUI.", risk: "medio" }
];

export function compatibleDebloatEntries(manufacturer: string | undefined): DebloatEntry[] {
  const normalized = manufacturer?.toUpperCase();
  return debloatCatalog.filter((entry) => !entry.manufacturer || entry.manufacturer === normalized);
}
