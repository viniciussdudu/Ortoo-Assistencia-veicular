import * as Location from "expo-location";
import { Platform } from "react-native";

import { Prestador } from "./services/api";

export type Coordenadas = { latitude: number; longitude: number };

export function ehOficina(prestador: Prestador) {
  return prestador.tipo_usuario === "EMPRESA";
}

export function rotuloTipo(prestador: Prestador) {
  return ehOficina(prestador) ? "Oficina" : "Mecânico autônomo";
}

export function nomeDoPrestador(prestador: Prestador) {
  return prestador.nome_fantasia || prestador.nome || `Prestador #${prestador.id}`;
}

// Distância em linha reta (fórmula de Haversine), em km.
// Aceita coordenadas como número ou texto (o MySQL devolve DECIMAL como texto).
export function distanciaEntre(
  de: { latitude: number | string | null | undefined; longitude: number | string | null | undefined },
  ate: { latitude: number | string | null | undefined; longitude: number | string | null | undefined },
): number | null {
  const [lat1, lng1, lat2, lng2] = [de.latitude, de.longitude, ate.latitude, ate.longitude].map(Number);
  const validas = [lat1, lng1, lat2, lng2].every(Number.isFinite);
  if (!validas || (lat1 === 0 && lng1 === 0) || (lat2 === 0 && lng2 === 0)) return null;
  const rad = (graus: number) => (graus * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLng = rad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function distanciaKm(de: Coordenadas, prestador: Prestador): number | null {
  return distanciaEntre(de, {
    latitude: prestador.latitude_atual,
    longitude: prestador.longitude_atual,
  });
}

// "agora", "há 5 min", "há 2 h", "há 3 dias"
export function tempoDesde(data: string | null | undefined) {
  const instante = data ? new Date(data).getTime() : NaN;
  if (!Number.isFinite(instante)) return "";
  const minutos = Math.max(0, Math.round((Date.now() - instante) / 60000));
  if (minutos < 1) return "agora";
  if (minutos < 60) return `há ${minutos} min`;
  const horas = Math.round(minutos / 60);
  if (horas < 24) return `há ${horas} h`;
  const dias = Math.round(horas / 24);
  return `há ${dias} ${dias === 1 ? "dia" : "dias"}`;
}

export function formatarDistancia(km: number) {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(1).replace(".", ",")} km`;
}

// Localização para mostrar a distância na busca. Não é obrigatória:
// se o usuário negar ou der erro, a busca funciona sem distância.
export async function localizacaoOpcional(): Promise<Coordenadas | null> {
  try {
    if (Platform.OS === "web") {
      if (typeof navigator === "undefined" || !navigator.geolocation) return null;
      return await new Promise((resolve) => {
        navigator.geolocation.getCurrentPosition(
          ({ coords }) => resolve({ latitude: coords.latitude, longitude: coords.longitude }),
          () => resolve(null),
          { timeout: 8000, maximumAge: 5 * 60 * 1000 },
        );
      });
    }
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") return null;
    const ultima = await Location.getLastKnownPositionAsync();
    const posicao =
      ultima ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
    return { latitude: posicao.coords.latitude, longitude: posicao.coords.longitude };
  } catch {
    return null;
  }
}
