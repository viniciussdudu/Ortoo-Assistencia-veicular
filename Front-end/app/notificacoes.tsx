import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Href, useRouter } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { CabecalhoTela } from "../components/MenuMech";
import { Notificacao, useCentral } from "../src/central";
import { tempoDesde } from "../src/prestadores";
import { Cores, useEstilos, useTema } from "../src/tema";
import { useUsuario } from "../src/useUsuario";

type Filtro = "todas" | "atendimentos" | "mensagens" | "novidades";

const FILTROS: { valor: Filtro; rotulo: string }[] = [
  { valor: "todas", rotulo: "Todas" },
  { valor: "atendimentos", rotulo: "Atendimentos" },
  { valor: "mensagens", rotulo: "Mensagens" },
  { valor: "novidades", rotulo: "Novidades" },
];

// Central de notificações: status dos atendimentos, mensagens novas e
// melhorias do app. As preferências ficam em "Gerenciar notificações".
export default function Notificacoes() {
  const { cores: CORES } = useTema();
  const styles = useEstilos(criarEstilos);
  const router = useRouter();
  const { usuario, carregando: carregandoUsuario } = useUsuario();
  const central = useCentral(usuario);
  const [filtro, setFiltro] = useState<Filtro>("todas");

  const visiveis = central.notificacoes.filter(
    (n) => filtro === "todas" || n.tipo === filtro || (filtro === "novidades" && n.tipo === "dicas"),
  );
  const naoLidas = visiveis.filter((n) => !central.lidas.includes(n.id));

  async function abrir(n: Notificacao) {
    await central.marcarLidas([n.id]);
    if (n.destino) router.push({ pathname: n.destino.pathname, params: n.destino.params } as Href);
  }

  const carregando = carregandoUsuario || (central.carregando && central.notificacoes.length === 0);

  return (
    <SafeAreaView style={styles.tela}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl refreshing={central.carregando && !carregando} onRefresh={central.recarregar} tintColor={CORES.destaque} />
        }
      >
        <View style={styles.conteudo}>
          <CabecalhoTela titulo="Notificações" />

          <View style={styles.acoes}>
            <Pressable
              style={[styles.acao, naoLidas.length === 0 && styles.acaoDesativada]}
              disabled={naoLidas.length === 0}
              onPress={() => central.marcarLidas(naoLidas.map((n) => n.id))}
              accessibilityRole="button"
              accessibilityState={{ disabled: naoLidas.length === 0 }}
            >
              <MaterialCommunityIcons
                name="check-all"
                size={18}
                color={naoLidas.length ? CORES.destaque : CORES.textoSuave}
              />
              <Text style={[styles.acaoTexto, naoLidas.length === 0 && { color: CORES.textoSuave }]}>
                Marcar todas como lidas
              </Text>
            </Pressable>
            <Pressable
              style={styles.acao}
              onPress={() => router.push("/configuracoes-notificacoes")}
              accessibilityRole="button"
              accessibilityLabel="Gerenciar notificações"
            >
              <MaterialCommunityIcons name="cog-outline" size={18} color={CORES.destaque} />
              <Text style={styles.acaoTexto}>Gerenciar</Text>
            </Pressable>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtros} style={styles.filtrosScroll}>
            {FILTROS.map((f) => {
              const ativo = filtro === f.valor;
              return (
                <Pressable
                  key={f.valor}
                  onPress={() => setFiltro(f.valor)}
                  style={[styles.filtro, ativo && styles.filtroAtivo]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: ativo }}
                >
                  <Text style={[styles.filtroTexto, ativo && styles.filtroTextoAtivo]}>{f.rotulo}</Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {carregando ? (
            <ActivityIndicator size="large" color={CORES.destaque} style={{ marginTop: 32 }} />
          ) : visiveis.length === 0 ? (
            <View style={styles.vazio}>
              <MaterialCommunityIcons name="bell-check-outline" size={32} color={CORES.textoSuave} />
              <Text style={styles.vazioTitulo}>Tudo em dia</Text>
              <Text style={styles.vazioTexto}>Nenhuma notificação por aqui.</Text>
            </View>
          ) : (
            <View style={styles.lista}>
              {visiveis.map((n) => {
                const lida = central.lidas.includes(n.id);
                return (
                  <Pressable
                    key={n.id}
                    onPress={() => abrir(n)}
                    style={({ pressed }) => [styles.item, !lida && styles.itemNovo, pressed && { opacity: 0.85 }]}
                    accessibilityRole="button"
                    accessibilityLabel={`${lida ? "" : "Não lida. "}${n.titulo}. ${n.texto}`}
                  >
                    <View style={[styles.icone, n.tipo === "novidades" && styles.iconeNovidade]}>
                      <MaterialCommunityIcons name={n.icone} size={22} color={CORES.destaque} />
                    </View>
                    <View style={styles.textos}>
                      <View style={styles.linha}>
                        <Text style={[styles.titulo, !lida && styles.tituloNovo]} numberOfLines={1}>
                          {n.titulo}
                        </Text>
                        <Text style={styles.quando}>{tempoDesde(n.quando)}</Text>
                      </View>
                      <Text style={styles.texto}>{n.texto}</Text>
                      {n.tipo === "novidades" ? <Text style={styles.etiqueta}>Melhoria do app</Text> : null}
                    </View>
                    {!lida ? <View style={styles.ponto} /> : null}
                  </Pressable>
                );
              })}
            </View>
          )}

          <Text style={styles.rodape}>
            As notificações aparecem quando você abre o app. Avisos no celular com o app fechado
            ainda não estão disponíveis.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const criarEstilos = (CORES: Cores) =>
  StyleSheet.create({
    tela: { flex: 1, backgroundColor: "transparent" },
    scroll: { alignItems: "center", paddingVertical: 16 },
    conteudo: { width: "100%", maxWidth: 520, paddingHorizontal: 20 },
    acoes: { flexDirection: "row", justifyContent: "space-between", marginTop: 12 },
    acao: { flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 8 },
    acaoDesativada: { opacity: 0.7 },
    acaoTexto: { fontSize: 14, fontWeight: "700", color: CORES.destaque },
    filtrosScroll: { marginHorizontal: -20, marginVertical: 12 },
    filtros: { paddingHorizontal: 20, gap: 8 },
    filtro: {
      height: 34,
      paddingHorizontal: 14,
      borderRadius: 17,
      borderWidth: 1,
      borderColor: CORES.borda,
      backgroundColor: CORES.cartao,
      justifyContent: "center",
    },
    filtroAtivo: { backgroundColor: CORES.primaria, borderColor: CORES.primaria },
    filtroTexto: { fontSize: 13, fontWeight: "600", color: CORES.texto },
    filtroTextoAtivo: { color: CORES.sobrePrimaria },
    lista: { gap: 10 },
    item: {
      flexDirection: "row",
      gap: 12,
      backgroundColor: CORES.cartao,
      borderWidth: 1,
      borderColor: CORES.borda,
      borderRadius: 16,
      padding: 14,
    },
    itemNovo: { borderColor: CORES.destaque },
    icone: {
      width: 42,
      height: 42,
      borderRadius: 12,
      backgroundColor: CORES.destaqueSuave,
      alignItems: "center",
      justifyContent: "center",
    },
    iconeNovidade: { backgroundColor: CORES.superficie },
    textos: { flex: 1, gap: 4 },
    linha: { flexDirection: "row", alignItems: "center", gap: 8 },
    titulo: { flex: 1, fontSize: 15, fontWeight: "600", color: CORES.texto },
    tituloNovo: { fontWeight: "800" },
    quando: { fontSize: 12, color: CORES.textoSuave },
    texto: { fontSize: 14, color: CORES.textoSuave, lineHeight: 20 },
    etiqueta: {
      alignSelf: "flex-start",
      fontSize: 11,
      fontWeight: "700",
      color: CORES.destaque,
      backgroundColor: CORES.destaqueSuave,
      borderRadius: 6,
      paddingHorizontal: 6,
      paddingVertical: 2,
      overflow: "hidden",
    },
    ponto: { width: 10, height: 10, borderRadius: 5, backgroundColor: CORES.primaria, marginTop: 4 },
    vazio: {
      alignItems: "center",
      gap: 6,
      backgroundColor: CORES.cartao,
      borderWidth: 1,
      borderColor: CORES.borda,
      borderRadius: 16,
      padding: 24,
    },
    vazioTitulo: { fontSize: 16, fontWeight: "700", color: CORES.texto, marginTop: 4 },
    vazioTexto: { fontSize: 14, color: CORES.textoSuave, textAlign: "center" },
    rodape: { fontSize: 12, color: CORES.textoSuave, textAlign: "center", marginTop: 20, lineHeight: 17 },
  });
