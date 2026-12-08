import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useState } from "react";
import { Image, View } from "react-native";

import { ehOficina } from "../src/prestadores";
import { enderecoFotoPerfil, Prestador } from "../src/services/api";
import { Cores } from "../src/tema";

// Foto do prestador ou, sem foto, um ícone: garagem para oficina
// (cantos arredondados) e mecânico para autônomo (círculo).
export default function AvatarPrestador({
  prestador,
  tamanho,
  cores,
}: {
  prestador: Prestador;
  tamanho: number;
  cores: Cores;
}) {
  const [falhou, setFalhou] = useState(false);
  const raio = ehOficina(prestador) ? tamanho * 0.28 : tamanho / 2;
  if (prestador.foto_url && !falhou) {
    return (
      <Image
        source={{ uri: enderecoFotoPerfil(prestador.foto_url) }}
        onError={() => setFalhou(true)}
        style={{ width: tamanho, height: tamanho, borderRadius: raio }}
      />
    );
  }
  return (
    <View
      style={{
        width: tamanho,
        height: tamanho,
        borderRadius: raio,
        backgroundColor: cores.destaqueSuave,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <MaterialCommunityIcons
        name={ehOficina(prestador) ? "garage-variant" : "account-wrench"}
        size={tamanho * 0.5}
        color={cores.destaque}
      />
    </View>
  );
}
