import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { Platform, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import FundoMech from "../../components/FundoMech";
import { Cores, useEstilos, useTema } from "../../src/tema";

type NomeIcone = keyof typeof MaterialCommunityIcons.glyphMap;

// Barra de navegação do cliente. O grupo "(cliente)" não muda as URLs:
// "/home", "/busca" e "/veiculo" continuam funcionando em qualquer push.
export default function LayoutCliente() {
  const { cores } = useTema();
  const styles = useEstilos(criarEstilos);
  const insets = useSafeAreaInsets();

  function icone(nome: NomeIcone, nomeAtivo: NomeIcone) {
    function IconeAba({ focused, color }: { focused: boolean; color: string }) {
      return (
        <View style={[styles.pilula, focused && styles.pilulaAtiva]}>
          <MaterialCommunityIcons
            name={focused ? nomeAtivo : nome}
            size={24}
            color={color}
          />
        </View>
      );
    }
    return IconeAba;
  }

  return (
    <Tabs
      backBehavior="history"
      // Cada aba tem o próprio fundo opaco com degradê. Com fundo
      // transparente, as abas inativas (que continuam montadas)
      // apareceriam por trás da aba atual.
      screenLayout={({ children }) => <FundoMech>{children}</FundoMech>}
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
      <Tabs.Screen
        name="home"
        options={{
          title: "Assistência",
          tabBarAccessibilityLabel: "Pedir assistência",
          tabBarIcon: icone("lifebuoy", "lifebuoy"),
        }}
      />
      <Tabs.Screen
        name="busca"
        options={{
          title: "Buscar",
          tabBarAccessibilityLabel: "Buscar oficinas e mecânicos",
          tabBarIcon: icone("magnify", "store-search"),
        }}
      />
      <Tabs.Screen
        name="veiculo"
        options={{
          title: "Meu veículo",
          tabBarAccessibilityLabel: "Acompanhamento do veículo",
          tabBarIcon: icone("car-outline", "car"),
        }}
      />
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
