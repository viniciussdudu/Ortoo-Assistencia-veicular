import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { CabecalhoTela, ItemChave, Secao } from "../components/MenuMech";
import { codigoConfirmacao, lerPrivacidade, Privacidade, PRIVACIDADE_PADRAO, salvarPrivacidade } from "../src/dados-locais";
import { Cores, useEstilos, useTema } from "../src/tema";
import { useUsuario } from "../src/useUsuario";

const PASSOS = [
  { icone: "tow-truck", texto: "O prestador chega até você." },
  { icone: "account-question-outline", texto: "Ele pede o seu código de confirmação." },
  { icone: "shield-check-outline", texto: "Você fala os 4 números e ele confere no app dele antes de começar." },
] as const;

// PIN do atendimento (como no Uber): o cliente informa ao prestador na
// chegada, para os dois terem certeza de que é o atendimento certo.
export default function CodigoConfirmacao() {
  const { cores: CORES } = useTema();
  const styles = useEstilos(criarEstilos);
  const { usuario } = useUsuario();
  const [visivel, setVisivel] = useState(false);
  const [privacidade, setPrivacidade] = useState<Privacidade>(PRIVACIDADE_PADRAO);

  useEffect(() => {
    if (usuario) lerPrivacidade(usuario.id).then(setPrivacidade);
  }, [usuario]);

  async function alterarExigencia(valor: boolean) {
    if (!usuario) return;
    const nova = { ...privacidade, exigirCodigoConfirmacao: valor };
    setPrivacidade(nova);
    await salvarPrivacidade(usuario.id, nova);
  }

  const codigo = usuario ? codigoConfirmacao(usuario.id) : "";

  return (
    <SafeAreaView style={styles.tela}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.conteudo}>
          <CabecalhoTela
            titulo="Código de confirmação"
            subtitulo="Use este código para confirmar que o prestador que chegou é o do seu pedido."
          />

          {!usuario ? (
            <ActivityIndicator size="large" color={CORES.destaque} style={{ marginTop: 32 }} />
          ) : (
            <>
              <View style={styles.cartao}>
                <Text style={styles.rotulo}>Seu código</Text>
                <View style={styles.digitos} accessible accessibilityLabel={visivel ? `Código ${codigo.split("").join(" ")}` : "Código oculto"}>
                  {codigo.split("").map((d, i) => (
                    <View key={i} style={styles.digito}>
                      <Text style={styles.digitoTexto}>{visivel ? d : "•"}</Text>
                    </View>
                  ))}
                </View>
                <Pressable
                  onPress={() => setVisivel((v) => !v)}
                  style={styles.mostrar}
                  accessibilityRole="button"
                >
                  <MaterialCommunityIcons name={visivel ? "eye-off-outline" : "eye-outline"} size={18} color={CORES.destaque} />
                  <Text style={styles.mostrarTexto}>{visivel ? "Ocultar código" : "Mostrar código"}</Text>
                </Pressable>
              </View>

              <Text style={styles.secao}>Como funciona</Text>
              <View style={styles.passos}>
                {PASSOS.map((p, i) => (
                  <View key={i} style={styles.passo}>
                    <View style={styles.passoNumero}>
                      <Text style={styles.passoNumeroTexto}>{i + 1}</Text>
                    </View>
                    <MaterialCommunityIcons name={p.icone} size={20} color={CORES.destaque} />
                    <Text style={styles.passoTexto}>{p.texto}</Text>
                  </View>
                ))}
              </View>

              <Secao rodape="Nunca passe o código por mensagem antes de o prestador chegar. Ninguém do Mech vai pedir esse código por telefone.">
                <ItemChave
                  icone="shield-key-outline"
                  titulo="Pedir código nos atendimentos"
                  descricao={privacidade.exigirCodigoConfirmacao ? "Ligado: mais segurança na chegada" : "Desligado neste aparelho"}
                  valor={privacidade.exigirCodigoConfirmacao}
                  aoMudar={alterarExigencia}
                  ultimo
                />
              </Secao>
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
    scroll: { alignItems: "center", paddingVertical: 16 },
    conteudo: { width: "100%", maxWidth: 520, paddingHorizontal: 20 },
    cartao: {
      marginTop: 20,
      alignItems: "center",
      backgroundColor: CORES.cartao,
      borderWidth: 1,
      borderColor: CORES.borda,
      borderRadius: 20,
      paddingVertical: 24,
      paddingHorizontal: 16,
    },
    rotulo: { fontSize: 13, fontWeight: "700", color: CORES.textoSuave, textTransform: "uppercase", letterSpacing: 0.8 },
    digitos: { flexDirection: "row", gap: 12, marginTop: 16 },
    digito: {
      width: 58,
      height: 68,
      borderRadius: 14,
      backgroundColor: CORES.superficie,
      borderWidth: 1.5,
      borderColor: CORES.destaque,
      alignItems: "center",
      justifyContent: "center",
    },
    digitoTexto: { fontSize: 32, fontWeight: "800", color: CORES.texto },
    mostrar: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 16, padding: 6 },
    mostrarTexto: { color: CORES.destaque, fontWeight: "700", fontSize: 15 },
    secao: {
      fontSize: 13,
      fontWeight: "700",
      color: CORES.textoSuave,
      textTransform: "uppercase",
      letterSpacing: 0.8,
      marginTop: 24,
      marginBottom: 10,
      marginLeft: 4,
    },
    passos: {
      backgroundColor: CORES.cartao,
      borderWidth: 1,
      borderColor: CORES.borda,
      borderRadius: 16,
      padding: 16,
      gap: 14,
    },
    passo: { flexDirection: "row", alignItems: "center", gap: 10 },
    passoNumero: {
      width: 24,
      height: 24,
      borderRadius: 12,
      backgroundColor: CORES.primaria,
      alignItems: "center",
      justifyContent: "center",
    },
    passoNumeroTexto: { color: CORES.sobrePrimaria, fontSize: 12, fontWeight: "800" },
    passoTexto: { flex: 1, fontSize: 14, color: CORES.texto, lineHeight: 20 },
  });
