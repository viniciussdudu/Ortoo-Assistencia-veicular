import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { formatarPreco, iconeDaCategoria } from "../../src/icones-categorias";
import { Cores, useEstilos, useTema } from "../../src/tema";
import { usePrestadorLogado } from "../../src/usePrestadorLogado";

// Aba "Serviços": o que o prestador atende e quanto cobra.
// É exatamente o que o cliente vê na tela Buscar.
export default function Servicos() {
  const { cores: CORES } = useTema();
  const styles = useEstilos(criarEstilos);
  const router = useRouter();
  const { usuario, prestador, carregando, erro, carregar } = usePrestadorLogado();
  const [atualizando, setAtualizando] = useState(false);

  async function aoPuxar() {
    setAtualizando(true);
    await carregar();
    setAtualizando(false);
  }

  function cadastrar() {
    if (!prestador) return;
    router.push({ pathname: "/cadastroServico", params: { prestadorId: String(prestador.id) } });
  }

  function verComoCliente() {
    if (!prestador) return;
    router.push({ pathname: "/prestador/[id]", params: { id: String(prestador.id), previa: "1" } });
  }

  const servicos = prestador?.servicos ?? [];

  return (
    <SafeAreaView style={styles.tela} edges={["top", "left", "right"]}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl refreshing={atualizando} onRefresh={aoPuxar} tintColor={CORES.destaque} />
        }
      >
        <View style={styles.conteudo}>
          <Text style={styles.titulo}>Meus serviços</Text>
          <Text style={styles.subtitulo}>
            O que você atende e quanto cobra. É isso que o cliente vê quando busca prestadores.
          </Text>

          {carregando && !usuario ? (
            <ActivityIndicator size="large" color={CORES.destaque} style={styles.carregando} />
          ) : erro ? (
            <View style={styles.vazio}>
              <MaterialCommunityIcons name="wifi-off" size={28} color={CORES.textoSuave} />
              <Text style={styles.vazioTexto}>{erro}</Text>
              <Pressable style={styles.botaoPrimario} onPress={carregar}>
                <Text style={styles.botaoPrimarioTexto}>Tentar novamente</Text>
              </Pressable>
            </View>
          ) : !prestador ? (
            <View style={styles.vazio}>
              <MaterialCommunityIcons name="alert-circle-outline" size={28} color={CORES.atencao} />
              <Text style={styles.vazioTexto}>
                Sem um cadastro de prestador não é possível cadastrar serviços.
              </Text>
            </View>
          ) : (
            <>
              <Pressable
                style={({ pressed }) => [styles.botaoPrimario, styles.botaoLargo, pressed && { opacity: 0.85 }]}
                onPress={cadastrar}
                accessibilityRole="button"
              >
                <MaterialCommunityIcons name="plus" size={20} color={CORES.sobrePrimaria} />
                <Text style={styles.botaoPrimarioTexto}>Cadastrar serviço</Text>
              </Pressable>

              <Text style={styles.secao}>
                {servicos.length} {servicos.length === 1 ? "serviço cadastrado" : "serviços cadastrados"}
              </Text>

              {servicos.length === 0 ? (
                <View style={styles.vazio}>
                  <MaterialCommunityIcons name="wrench-clock" size={32} color={CORES.textoSuave} />
                  <Text style={styles.vazioTitulo}>Nenhum serviço ainda</Text>
                  <Text style={styles.vazioTexto}>
                    Cadastre pelo menos um serviço para aparecer na busca dos clientes.
                  </Text>
                </View>
              ) : (
                <View style={styles.lista}>
                  {servicos.map((servico) => (
                    <View key={servico.id} style={styles.servico}>
                      <View style={styles.servicoIcone}>
                        <MaterialCommunityIcons
                          name={iconeDaCategoria(servico.categoria_nome)}
                          size={22}
                          color={CORES.destaque}
                        />
                      </View>
                      <View style={styles.servicoTextos}>
                        <Text style={styles.servicoNome}>
                          {servico.categoria_nome ?? `Categoria ${servico.categoria_id}`}
                        </Text>
                        <Text style={styles.servicoPrecoRotulo}>preço base</Text>
                      </View>
                      <Text style={styles.servicoPreco}>{formatarPreco(servico.preco_base)}</Text>
                    </View>
                  ))}
                </View>
              )}

              <Pressable
                style={({ pressed }) => [styles.previa, pressed && { opacity: 0.7 }]}
                onPress={verComoCliente}
                accessibilityRole="button"
              >
                <MaterialCommunityIcons name="eye-outline" size={20} color={CORES.destaque} />
                <Text style={styles.previaTexto}>Ver meu perfil como o cliente vê</Text>
                <MaterialCommunityIcons name="chevron-right" size={20} color={CORES.textoSuave} />
              </Pressable>
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const criarEstilos = (CORES: Cores) =>
  StyleSheet.create({
    tela: { flex: 1, backgroundColor: "transparent" },
    scroll: { alignItems: "center", paddingVertical: 20 },
    conteudo: { width: "100%", maxWidth: 520, paddingHorizontal: 20 },
    carregando: { marginTop: 32 },

    titulo: { fontSize: 28, fontWeight: "800", color: CORES.texto, letterSpacing: -0.5 },
    subtitulo: {
      fontSize: 14,
      color: CORES.textoSuave,
      lineHeight: 20,
      marginTop: 6,
      marginBottom: 20,
    },

    botaoPrimario: {
      flexDirection: "row",
      gap: 8,
      height: 50,
      borderRadius: 12,
      paddingHorizontal: 22,
      backgroundColor: CORES.primaria,
      alignItems: "center",
      justifyContent: "center",
      marginTop: 4,
    },
    botaoLargo: { alignSelf: "stretch" },
    botaoPrimarioTexto: { color: CORES.sobrePrimaria, fontSize: 15, fontWeight: "700" },

    secao: {
      fontSize: 13,
      fontWeight: "700",
      color: CORES.textoSuave,
      textTransform: "uppercase",
      letterSpacing: 0.8,
      marginTop: 24,
      marginBottom: 12,
    },

    lista: { gap: 10 },
    servico: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      backgroundColor: CORES.cartao,
      borderWidth: 1,
      borderColor: CORES.borda,
      borderRadius: 14,
      padding: 14,
    },
    servicoIcone: {
      width: 44,
      height: 44,
      borderRadius: 12,
      backgroundColor: CORES.destaqueSuave,
      alignItems: "center",
      justifyContent: "center",
    },
    servicoTextos: { flex: 1 },
    servicoNome: { fontSize: 15, fontWeight: "700", color: CORES.texto },
    servicoPrecoRotulo: { fontSize: 12, color: CORES.textoSuave, marginTop: 2 },
    servicoPreco: { fontSize: 16, fontWeight: "800", color: CORES.texto },

    vazio: {
      alignItems: "center",
      gap: 8,
      backgroundColor: CORES.cartao,
      borderWidth: 1,
      borderColor: CORES.borda,
      borderRadius: 16,
      padding: 24,
    },
    vazioTitulo: { fontSize: 16, fontWeight: "700", color: CORES.texto },
    vazioTexto: { fontSize: 14, color: CORES.textoSuave, textAlign: "center", lineHeight: 20 },

    previa: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      backgroundColor: CORES.cartao,
      borderWidth: 1,
      borderColor: CORES.borda,
      borderRadius: 14,
      padding: 16,
      marginTop: 20,
    },
    previaTexto: { flex: 1, fontSize: 15, fontWeight: "600", color: CORES.texto },
  });
