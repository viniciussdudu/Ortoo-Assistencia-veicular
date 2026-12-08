import { MaterialCommunityIcons } from "@expo/vector-icons";
import Constants from "expo-constants";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { CabecalhoTela, ItemMenu, Secao } from "../components/MenuMech";
import { confirmar } from "../src/confirmar";
import { limparHistoricoBusca } from "../src/dados-locais";
import { Cores, PreferenciaTema, useEstilos, useTema } from "../src/tema";
import { useUsuario } from "../src/useUsuario";

const OPCOES_TEMA: {
  valor: PreferenciaTema;
  rotulo: string;
  descricao: string;
  icone: keyof typeof MaterialCommunityIcons.glyphMap;
  amostra: { fundo: string; cartao: string; texto: string };
}[] = [
  {
    valor: "escuro",
    rotulo: "Escuro",
    descricao: "Padrão do Mech",
    icone: "weather-night",
    amostra: { fundo: "#0D1117", cartao: "#151B23", texto: "#F0F6FC" },
  },
  {
    valor: "claro",
    rotulo: "Claro",
    descricao: "Melhor sob sol forte",
    icone: "white-balance-sunny",
    amostra: { fundo: "#F6F8FA", cartao: "#FFFFFF", texto: "#1F2328" },
  },
  {
    valor: "sistema",
    rotulo: "Sistema",
    descricao: "Segue o celular",
    icone: "theme-light-dark",
    amostra: { fundo: "#6E7781", cartao: "#8C959F", texto: "#FFFFFF" },
  },
];

export default function Configuracoes() {
  const { cores: CORES, preferencia, definirPreferencia } = useTema();
  const styles = useEstilos(criarEstilos);
  const router = useRouter();
  const { usuario } = useUsuario();
  const [aviso, setAviso] = useState("");
  const cliente = usuario?.tipo_usuario === "CLIENTE";

  async function limparBuscas() {
    if (!usuario) return;
    const ok = await confirmar(
      "Limpar histórico de busca?",
      "As buscas recentes da aba Buscar serão apagadas deste aparelho.",
      "Limpar",
    );
    if (!ok) return;
    await limparHistoricoBusca(usuario.id);
    setAviso("Histórico de busca apagado.");
  }

  return (
    <SafeAreaView style={styles.tela}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.conteudo}>
          <CabecalhoTela titulo="Configurações" />

          <Text style={styles.secao}>Aparência</Text>
          <View style={styles.temas} accessibilityRole="radiogroup">
            {OPCOES_TEMA.map((o) => {
              const ativo = preferencia === o.valor;
              return (
                <Pressable
                  key={o.valor}
                  onPress={() => definirPreferencia(o.valor)}
                  style={[styles.tema, ativo && styles.temaAtivo]}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: ativo }}
                  accessibilityLabel={`Tema ${o.rotulo}. ${o.descricao}`}
                >
                  {/* Miniatura do tema */}
                  <View style={[styles.amostra, { backgroundColor: o.amostra.fundo }]}>
                    <View style={[styles.amostraBarra, { backgroundColor: "#D72420" }]} />
                    <View style={[styles.amostraCartao, { backgroundColor: o.amostra.cartao }]}>
                      <View style={[styles.amostraLinha, { backgroundColor: o.amostra.texto }]} />
                      <View style={[styles.amostraLinha, { backgroundColor: o.amostra.texto, width: "55%", opacity: 0.5 }]} />
                    </View>
                  </View>
                  <View style={styles.temaRotulo}>
                    <MaterialCommunityIcons name={o.icone} size={16} color={ativo ? CORES.destaque : CORES.textoSuave} />
                    <Text style={[styles.temaTexto, ativo && styles.temaTextoAtivo]}>{o.rotulo}</Text>
                  </View>
                  <Text style={styles.temaDescricao}>{o.descricao}</Text>
                  {ativo ? (
                    <View style={styles.marcado}>
                      <MaterialCommunityIcons name="check" size={14} color={CORES.sobrePrimaria} />
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
          </View>

          <Secao titulo="Preferências">
            <ItemMenu
              icone="bell-cog-outline"
              titulo="Gerenciar notificações"
              descricao="Escolha o que você quer receber"
              onPress={() => router.push("/configuracoes-notificacoes")}
            />
            <ItemMenu
              icone="lock-outline"
              titulo="Segurança e privacidade"
              descricao="Senha, código de confirmação e seus dados"
              onPress={() => router.push("/seguranca")}
              ultimo={!cliente}
            />
            {cliente ? (
              <ItemMenu
                icone="history"
                titulo="Limpar histórico de busca"
                descricao="Apaga as buscas recentes deste aparelho"
                onPress={limparBuscas}
                ultimo
              />
            ) : null}
          </Secao>
          {aviso ? <Text style={styles.aviso}>{aviso}</Text> : null}

          <Secao titulo="Sobre">
            <ItemMenu icone="information-outline" titulo="Mech · Assistência veicular" valor={`v${Constants.expoConfig?.version ?? "1.0.0"}`} />
            <ItemMenu
              icone="star-four-points-outline"
              titulo="Novidades do app"
              onPress={() => router.push("/notificacoes")}
              ultimo
            />
          </Secao>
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
    secao: {
      fontSize: 13,
      fontWeight: "700",
      color: CORES.textoSuave,
      textTransform: "uppercase",
      letterSpacing: 0.8,
      marginTop: 20,
      marginBottom: 10,
      marginLeft: 4,
    },
    temas: { flexDirection: "row", gap: 10 },
    tema: {
      flex: 1,
      backgroundColor: CORES.cartao,
      borderWidth: 1.5,
      borderColor: CORES.borda,
      borderRadius: 16,
      padding: 10,
      gap: 6,
    },
    temaAtivo: { borderColor: CORES.destaque },
    amostra: { height: 70, borderRadius: 10, padding: 8, gap: 6, overflow: "hidden" },
    amostraBarra: { height: 8, width: "40%", borderRadius: 4 },
    amostraCartao: { flex: 1, borderRadius: 6, padding: 6, gap: 5 },
    amostraLinha: { height: 5, width: "80%", borderRadius: 3 },
    temaRotulo: { flexDirection: "row", alignItems: "center", gap: 5, marginTop: 2 },
    temaTexto: { fontSize: 14, fontWeight: "700", color: CORES.texto },
    temaTextoAtivo: { color: CORES.destaque },
    temaDescricao: { fontSize: 11, color: CORES.textoSuave },
    marcado: {
      position: "absolute",
      top: 6,
      right: 6,
      width: 22,
      height: 22,
      borderRadius: 11,
      backgroundColor: CORES.primaria,
      alignItems: "center",
      justifyContent: "center",
    },
    aviso: { color: CORES.sucesso, fontSize: 14, marginTop: 8, marginLeft: 4 },
  });
