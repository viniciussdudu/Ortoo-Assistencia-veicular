import { LinearGradient } from "expo-linear-gradient";
import { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { useTema } from "../src/tema";

// Fundo padrão de todas as telas: a cor base do tema com um brilho
// vermelho da marca descendo do topo e se dissolvendo até a metade
// de baixo da tela. O brilho é suave para não competir com o conteúdo
// nem baixar o contraste dos textos.
//
// Várias paradas com alfa caindo aos poucos evitam faixas visíveis,
// e o último tom tem alfa 0 exatamente na borda da camada, sem corte.
// (Mesmo tom com alfa 0, e não "transparent": no iOS o "transparent"
// interpola passando pelo preto e suja o degradê.)
const BRILHO_CLARO = [
  "rgba(242, 37, 32, 0.13)",
  "rgba(242, 37, 32, 0.07)",
  "rgba(242, 37, 32, 0.03)",
  "rgba(242, 37, 32, 0.01)",
  "rgba(242, 37, 32, 0)",
] as const;

const BRILHO_ESCURO = [
  "rgba(242, 37, 32, 0.24)",
  "rgba(242, 37, 32, 0.12)",
  "rgba(242, 37, 32, 0.05)",
  "rgba(242, 37, 32, 0.015)",
  "rgba(242, 37, 32, 0)",
] as const;

const PARADAS = [0, 0.25, 0.5, 0.75, 1] as const;

export default function FundoMech({ children }: { children: ReactNode }) {
  const { cores, escuro } = useTema();

  return (
    <View style={[styles.tela, { backgroundColor: cores.fundo }]}>
      <LinearGradient
        pointerEvents="none"
        colors={escuro ? BRILHO_ESCURO : BRILHO_CLARO}
        locations={PARADAS}
        style={styles.brilho}
      />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1 },
  brilho: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: "75%",
  },
});
