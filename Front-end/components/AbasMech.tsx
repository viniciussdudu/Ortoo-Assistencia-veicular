import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { ReactNode } from "react";
import { Platform, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Cores, useEstilos, useTema } from "../src/tema";
import FundoMech from "./FundoMech";

type NomeIcone = keyof typeof MaterialCommunityIcons.glyphMap;

export type Aba = {
  nome: string;
  titulo: string;
  descricao: string;
  icone: NomeIcone;
  iconeAtivo: NomeIcone;
};

// Barra de abas padrão do Mech, usada pelo cliente e pelo prestador.
// Cada aba tem o próprio fundo opaco com degradê: com fundo transparente,
// as abas inativas (que continuam montadas) apareceriam por trás.
export default function AbasMech({ abas }: { abas: Aba[] }) {
  const { cores } = useTema();
  const styles = useEstilos(criarEstilos);
  const insets = useSafeAreaInsets();

  function icone(nome: NomeIcone, nomeAtivo: NomeIcone) {
    function IconeAba({ focused, color }: { focused: boolean; color: string }) {
      return (
        <View style={[styles.pilula, focused && styles.pilulaAtiva]}>
          <MaterialCommunityIcons name={focused ? nomeAtivo : nome} size={24} color={color} />
        </View>
      );
    }
    return IconeAba;
  }

  return (
    <Tabs
      backBehavior="history"
      screenLayout={({ children }: { children: ReactNode }) => <FundoMech>{children}</FundoMech>}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: cores.fundo },
        tabBarActiveTintColor: cores.destaque,
        tabBarInactiveTintColor: cores.textoSuave,
        tabBarLabelStyle: styles.rotulo,
        tabBarItemStyle: styles.item,
        tabBarStyle: [
          styles.barra,
          { height: 70 + insets.bottom, paddingBottom: insets.bottom + 10 },
        ],
      }}
    >
      {abas.map((aba) => (
        <Tabs.Screen
          key={aba.nome}
          name={aba.nome}
          options={{
            title: aba.titulo,
            tabBarAccessibilityLabel: aba.descricao,
            tabBarIcon: icone(aba.icone, aba.iconeAtivo),
          }}
        />
      ))}
    </Tabs>
  );
}

const criarEstilos = (cores: Cores) =>
  StyleSheet.create({
    barra: {
      backgroundColor: cores.cartao,
      borderTopColor: cores.borda,
      borderTopWidth: StyleSheet.hairlineWidth,
      paddingTop: 8,
      ...Platform.select({
        web: { boxShadow: "0 -4px 16px rgba(0, 0, 0, 0.06)" },
        default: {
          shadowColor: "#000",
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.06,
          shadowRadius: 10,
          elevation: 12,
        },
      }),
    },
    item: { gap: 2 },
    rotulo: { fontSize: 12, fontWeight: "600", marginTop: 2 },
    // Fundo suave atrás do ícone ativo: reforça a aba atual além da cor
    // (bom para quem tem dificuldade em distinguir vermelho).
    pilula: {
      width: 56,
      height: 30,
      borderRadius: 15,
      alignItems: "center",
      justifyContent: "center",
    },
    pilulaAtiva: { backgroundColor: cores.destaqueSuave },
  });
