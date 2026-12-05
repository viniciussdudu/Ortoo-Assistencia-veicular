import { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { CabecalhoTela, ItemChave, Secao } from "../components/MenuMech";
import {
  lerPreferenciasNotificacao,
  PreferenciasNotificacao,
  salvarPreferenciasNotificacao,
} from "../src/dados-locais";
import { useEstilos, useTema } from "../src/tema";
import { useUsuario } from "../src/useUsuario";

// Gerenciador de notificações: o que aparece na central de notificações.
export default function ConfiguracoesNotificacoes() {
  const { cores: CORES } = useTema();
  const styles = useEstilos(criarEstilos);
  const { usuario } = useUsuario();
  const [prefs, setPrefs] = useState<PreferenciasNotificacao | null>(null);
  const cliente = usuario?.tipo_usuario === "CLIENTE";

  useEffect(() => {
    if (usuario) lerPreferenciasNotificacao(usuario.id).then(setPrefs);
  }, [usuario]);

  async function mudar(campo: keyof PreferenciasNotificacao, valor: boolean) {
    if (!usuario || !prefs) return;
    const novas = { ...prefs, [campo]: valor };
    setPrefs(novas);
    await salvarPreferenciasNotificacao(usuario.id, novas);
  }

  return (
    <SafeAreaView style={styles.tela}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.conteudo}>
          <CabecalhoTela titulo="Notificações" subtitulo="Escolha o que você quer ver na central de notificações." />

          {!prefs ? (
            <ActivityIndicator size="large" color={CORES.destaque} style={{ marginTop: 32 }} />
          ) : (
            <>
              <Secao titulo="Atendimentos">
                <ItemChave
                  icone="tow-truck"
                  titulo={cliente ? "Andamento dos pedidos" : "Chamados e atendimentos"}
                  descricao={cliente ? "Pedido aceito, prestador a caminho, concluído" : "Novos chamados e mudanças de status"}
                  valor={prefs.atendimentos}
                  aoMudar={(v) => mudar("atendimentos", v)}
                />
                <ItemChave
                  icone="message-text-outline"
                  titulo="Mensagens"
                  descricao={cliente ? "Quando o prestador ou o suporte responder" : "Quando o cliente ou o suporte responder"}
                  valor={prefs.mensagens}
                  aoMudar={(v) => mudar("mensagens", v)}
                  ultimo
                />
              </Secao>

              <Secao titulo="Mech" rodape="Os avisos de atendimento importantes, como cancelamentos, continuam aparecendo dentro do próprio atendimento.">
                <ItemChave
                  icone="star-four-points-outline"
                  titulo="Novidades e melhorias do app"
                  descricao="O que mudou em cada versão"
                  valor={prefs.novidades}
                  aoMudar={(v) => mudar("novidades", v)}
                  ultimo={!cliente}
                />
                {cliente ? (
                  <ItemChave
                    icone="lightbulb-on-outline"
                    titulo="Dicas de manutenção"
                    descricao="Lembretes simples para evitar pane"
                    valor={prefs.dicas}
                    aoMudar={(v) => mudar("dicas", v)}
                    ultimo
                  />
                ) : null}
              </Secao>
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const criarEstilos = () =>
  StyleSheet.create({
    tela: { flex: 1, backgroundColor: "transparent" },
    scroll: { alignItems: "center", paddingVertical: 16 },
    conteudo: { width: "100%", maxWidth: 520, paddingHorizontal: 20 },
  });
