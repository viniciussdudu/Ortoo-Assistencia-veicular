import { MaterialCommunityIcons } from "@expo/vector-icons";

type NomeIcone = keyof typeof MaterialCommunityIcons.glyphMap;

// Ícone de cada categoria de serviço, pelo nome cadastrado no banco.
// Usado na home, na busca e no detalhe do prestador.
const ICONES: Record<string, NomeIcone> = {
  "pane seca": "gas-station",
  bateria: "car-battery",
  pneu: "car-tire-alert",
  chaveiro: "key-variant",
  reboque: "tow-truck",
  "mecanica leve": "wrench",
  "mecânica leve": "wrench",
};

export function iconeDaCategoria(nome?: string | null): NomeIcone {
  return ICONES[(nome ?? "").trim().toLowerCase()] ?? "car-wrench";
}

// "R$ 60,00" sem depender do Intl (nem todo motor JS do Android tem).
export function formatarPreco(valor: number | string | null | undefined) {
  const numero = Number(valor);
  if (!Number.isFinite(numero)) return "A combinar";
  const [inteiro, centavos] = numero.toFixed(2).split(".");
  const comPontos = inteiro.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `R$ ${comPontos},${centavos}`;
}
