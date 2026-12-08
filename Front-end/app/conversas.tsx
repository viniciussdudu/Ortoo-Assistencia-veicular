import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { CabecalhoTela } from "../components/MenuMech";
import { Conversa, useCentral } from "../src/central";
import { tempoDesde } from "../src/prestadores";
import { Cores, useEstilos, useTema } from "../src/tema";
import { useUsuario } from "../src/useUsuario";

const ROTULO_STATUS: Record<string, string> = {
  PENDENTE: "Aguardando",
  ACEITO: "Aceito",
  A_CAMINHO: "A caminho",
  EM_ANDAMENTO: "Em andamento",
  CONCLUIDO: "Concluído",
  CANCELADO: "Cancelado",
};

// Histórico de conversas: o chat com o suporte (sempre no topo) e os chats
// de cada atendimento, do mais recente para o mais antigo.
export default function Conversas() {
  const { cores: CORES } = useTema();
  const styles = useEstilos(criarEstilos);
  const router = useRouter();
  const { usuario, carregando: carregandoUsuario } = useUsuario();
  const central = useCentral(usuario);

  function abrir(c: Conversa) {
    if (c.tipo === "suporte") {
      router.push("/suporte");
      return;
    }
    router.push({
      pathname: "/chat-vendedor",
      params: { solicitacaoId: String(c.solicitacaoId), vendedor: c.contato ?? c.titulo },
    });
  }

  const carregando = carregandoUsuario || (central.carregando && central.conversas.length === 0);
  const atendimentos = central.conversas.filter((c) => c.tipo === "atendimento");

  return (
    <SafeAreaView style={styles.tela}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl refreshing={central.carregando && !carregando} onRefresh={central.recarregar} tintColor={CORES.destaque} />
        }
      >
        <View style={styles.conteudo}>
          <CabecalhoTela titulo="Conversas" subtitulo="Suas mensagens com o suporte e com os prestadores." />

          {carregando ? (
            <ActivityIndicator size="large" color={CORES.destaque} style={{ marginTop: 32 }} />
          ) : (
            <>
              {central.conversas
                .filter((c) => c.tipo === "suporte")
                .map((c) => (
                  <ItemConversa key={c.chave} conversa={c} onPress={() => abrir(c)} styles={styles} cores={CORES} />
                ))}

              <Text style={styles.secao}>Atendimentos</Text>
              {atendimentos.length === 0 ? (
                <View style={styles.vazio}>
                  <MaterialCommunityIcons name="forum-outline" size={32} color={CORES.textoSuave} />
                  <Text style={styles.vazioTitulo}>Nenhuma conversa ainda</Text>
                  <Text style={styles.vazioTexto}>
                    Quando você conversar com {usuario?.tipo_usuario === "CLIENTE" ? "um prestador" : "um cliente"} num
                    atendimento, a conversa fica guardada aqui.
                  </Text>
                </View>
              ) : (
                <View style={styles.lista}>
                  {atendimentos.map((c) => (
                    <ItemConversa key={c.chave} conversa={c} onPress={() => abrir(c)} styles={styles} cores={CORES} />
                  ))}
                </View>
              )}
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function ItemConversa({
  conversa,
  onPress,
  styles,
  cores,
}: {
  conversa: Conversa;
  onPress: () => void;
  styles: ReturnType<typeof criarEstilos>;
  cores: Cores;
}) {
  const suporte = conversa.tipo === "suporte";
  const iniciais = conversa.titulo
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.conversa, pressed && { opacity: 0.85 }]}
      accessibilityRole="button"
      accessibilityLabel={`Conversa com ${conversa.titulo}${conversa.aguardandoVoce ? ", mensagem nova" : ""}`}
    >
      <View style={[styles.avatar, suporte && styles.avatarSuporte]}>
        {suporte ? (
          <MaterialCommunityIcons name="face-agent" size={24} color={cores.sobrePrimaria} />
        ) : (
          <Text style={styles.avatarTexto}>{iniciais || "?"}</Text>
        )}
      </View>
      <View style={styles.textos}>
        <View style={styles.linha}>
          <Text style={styles.titulo} numberOfLines={1}>
            {conversa.titulo}
          </Text>
          {conversa.quando ? <Text style={styles.quando}>{tempoDesde(conversa.quando)}</Text> : null}
        </View>
        <Text style={styles.subtitulo} numberOfLines={1}>
          {conversa.subtitulo}
          {conversa.status ? ` · ${ROTULO_STATUS[conversa.status] ?? conversa.status}` : ""}
        </Text>
        <View style={styles.linha}>
          <Text
            style={[styles.previa, conversa.aguardandoVoce && styles.previaNova]}
            numberOfLines={1}
          >
            {conversa.ultimaMensagem ?? (suporte ? "Tire dúvidas ou relate um problema" : "Nenhuma mensagem ainda")}
          </Text>
          {conversa.aguardandoVoce ? <View style={styles.ponto} /> : null}
        </View>
      </View>
    </Pressable>
  );
}

const criarEstilos = (CORES: Cores) =>
  StyleSheet.create({
    tela: { flex: 1, backgroundColor: "transparent" },
    scroll: { alignItems: "center", paddingVertical: 16 },
    conteudo: { width: "100%", maxWidth: 520, paddingHorizontal: 20, gap: 12 },
    secao: {
      fontSize: 13,
      fontWeight: "700",
      color: CORES.textoSuave,
      textTransform: "uppercase",
      letterSpacing: 0.8,
      marginTop: 12,
      marginLeft: 4,
    },
    lista: { gap: 10 },
    conversa: {
      flexDirection: "row",
      gap: 12,
      alignItems: "center",
      backgroundColor: CORES.cartao,
      borderWidth: 1,
      borderColor: CORES.borda,
      borderRadius: 16,
      padding: 14,
    },
    avatar: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: CORES.destaqueSuave,
      alignItems: "center",
      justifyContent: "center",
    },
    avatarSuporte: { backgroundColor: CORES.primaria },
    avatarTexto: { color: CORES.destaque, fontWeight: "800", fontSize: 16 },
    textos: { flex: 1, gap: 2 },
    linha: { flexDirection: "row", alignItems: "center", gap: 8 },
    titulo: { flex: 1, fontSize: 15, fontWeight: "700", color: CORES.texto },
    quando: { fontSize: 12, color: CORES.textoSuave },
    subtitulo: { fontSize: 12, color: CORES.textoSuave },
    previa: { flex: 1, fontSize: 14, color: CORES.textoSuave },
    previaNova: { color: CORES.texto, fontWeight: "600" },
    ponto: { width: 10, height: 10, borderRadius: 5, backgroundColor: CORES.primaria },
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
    vazioTexto: { fontSize: 14, color: CORES.textoSuave, textAlign: "center", lineHeight: 20 },
  });
