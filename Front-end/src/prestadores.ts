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
export function distanciaKm(de: Coordenadas, prestador: Prestador): number | null {
  const lat = Number(prestador.latitude_atual);
  const lng = Number(prestador.longitude_atual);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || (lat === 0 && lng === 0)) {
    return null;
  }
  const rad = (graus: number) => (graus * Math.PI) / 180;
  const dLat = rad(lat - de.latitude);
  const dLng = rad(lng - de.longitude);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(de.latitude)) * Math.cos(rad(lat)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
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
