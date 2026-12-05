import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { CabecalhoTela, ItemChave, ItemMenu, Secao } from "../components/MenuMech";
import { avisar, confirmar } from "../src/confirmar";
import { lerPrivacidade, limparHistoricoBusca, Privacidade, salvarPrivacidade } from "../src/dados-locais";
import { ApiError, enviarMensagemSuporte } from "../src/services/api";
import { Cores, useEstilos, useTema } from "../src/tema";
import { useUsuario } from "../src/useUsuario";

const DADOS_COLETADOS = [
  "Nome, e-mail, telefone e CPF/CNPJ: para identificar a sua conta.",
  "Localização: só quando você pede ajuda ou está em atendimento, para achar e guiar o prestador.",
  "Conversas e atendimentos: para o histórico e para o suporte resolver problemas.",
  "Endereço, histórico de busca e preferências: ficam só neste aparelho.",
];

export default function Seguranca() {
  const { cores: CORES } = useTema();
  const styles = useEstilos(criarEstilos);
  const router = useRouter();
  const { usuario } = useUsuario();
  const [privacidade, setPrivacidade] = useState<Privacidade | null>(null);
  const [enviando, setEnviando] = useState(false);
  const cliente = usuario?.tipo_usuario === "CLIENTE";

  useEffect(() => {
    if (usuario) lerPrivacidade(usuario.id).then(setPrivacidade);
  }, [usuario]);

  async function mudar(campo: keyof Privacidade, valor: boolean) {
    if (!usuario || !privacidade) return;
    const nova = { ...privacidade, [campo]: valor };
    setPrivacidade(nova);
    await salvarPrivacidade(usuario.id, nova);
    // Parou de salvar o histórico: apaga o que já existia.
    if (campo === "salvarHistoricoBusca" && !valor) await limparHistoricoBusca(usuario.id);
  }

  // Exclusão de conta ainda não é automática: vira um pedido para o suporte (LGPD).
  async function pedirExclusao() {
    const ok = await confirmar(
      "Pedir exclusão da conta?",
      "Vamos enviar o pedido ao suporte. A conta e os dados pessoais são apagados depois da confirmação, exceto o que a lei obriga a guardar.",
      "Enviar pedido",
    );
    if (!ok) return;
    setEnviando(true);
    try {
      await enviarMensagemSuporte(
        "Quero excluir a minha conta e os meus dados pessoais do Mech (pedido feito pelo app, em Segurança e privacidade).",
      );
      avisar("Pedido enviado", "O suporte vai confirmar a exclusão pela conversa de suporte.");
      router.push("/suporte");
    } catch (e) {
      avisar("Não foi possível enviar", e instanceof ApiError ? e.message : "Tente novamente em instantes.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <SafeAreaView style={styles.tela}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.conteudo}>
          <CabecalhoTela titulo="Segurança e privacidade" />

          {!privacidade ? (
            <ActivityIndicator size="large" color={CORES.destaque} style={{ marginTop: 32 }} />
          ) : (
            <>
              <Secao titulo="Acesso à conta">
                <ItemMenu
                  icone="form-textbox-password"
                  titulo="Trocar senha"
                  descricao="Você recebe as instruções no seu e-mail"
                  onPress={() => router.push("/recuperar-senha")}
                  ultimo={!cliente}
                />
                {cliente ? (
                  <ItemMenu
                    icone="shield-key-outline"
                    titulo="Código de confirmação"
                    descricao="Confirme o prestador quando ele chegar"
                    onPress={() => router.push("/codigo-confirmacao")}
                    ultimo
                  />
                ) : null}
              </Secao>

              <Secao titulo="Privacidade">
                {cliente ? (
                  <ItemChave
                    icone="history"
                    titulo="Salvar histórico de busca"
                    descricao="Mostra suas buscas recentes na aba Buscar"
                    valor={privacidade.salvarHistoricoBusca}
                    aoMudar={(v) => mudar("salvarHistoricoBusca", v)}
                  />
                ) : null}
                <ItemChave
                  icone="shield-check-outline"
                  titulo={cliente ? "Pedir código nos atendimentos" : "Conferir código do cliente"}
                  descricao={cliente ? "O prestador confirma o seu código na chegada" : "Mostra o campo de código nos chamados aceitos"}
                  valor={privacidade.exigirCodigoConfirmacao}
                  aoMudar={(v) => mudar("exigirCodigoConfirmacao", v)}
                  ultimo
                />
              </Secao>

              <Text style={styles.secao}>Dados que usamos</Text>
              <View style={styles.cartao}>
                {DADOS_COLETADOS.map((d) => (
                  <View key={d} style={styles.linha}>
                    <View style={styles.marcador} />
                    <Text style={styles.texto}>{d}</Text>
                  </View>
                ))}
              </View>

              <Secao titulo="Seus direitos (LGPD)">
                <ItemMenu
                  icone="headset"
                  titulo="Pedir uma cópia dos meus dados"
                  descricao="Fale com o suporte"
                  onPress={() => router.push("/suporte")}
                />
                {enviando ? (
                  <View style={styles.enviando}>
                    <ActivityIndicator color={CORES.erro} />
                  </View>
                ) : (
                  <ItemMenu icone="account-remove-outline" titulo="Pedir exclusão da conta" onPress={pedirExclusao} perigo ultimo />
                )}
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
    cartao: {
      backgroundColor: CORES.cartao,
      borderWidth: 1,
      borderColor: CORES.borda,
      borderRadius: 16,
      padding: 16,
      gap: 10,
    },
    linha: { flexDirection: "row", gap: 10 },
    marcador: { width: 6, height: 6, borderRadius: 3, backgroundColor: CORES.destaque, marginTop: 7 },
    texto: { flex: 1, fontSize: 14, color: CORES.texto, lineHeight: 20 },
    enviando: { height: 56, alignItems: "center", justifyContent: "center" },
  });
