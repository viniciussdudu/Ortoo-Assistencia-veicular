import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { codigoConfirmacao, lerPrivacidade } from "../../src/dados-locais";
import { iconeDaCategoria } from "../../src/icones-categorias";
import { distanciaEntre, formatarDistancia, tempoDesde } from "../../src/prestadores";
import {
  ApiError,
  atualizarDisponibilidadePrestador,
  atualizarStatusSolicitacao,
  listarSolicitacoesPendentes,
  Solicitacao,
  SolicitacaoStatus,
} from "../../src/services/api";
import { Cores, useEstilos, useTema } from "../../src/tema";
import { ROTULO_TIPO_PRESTADOR, usePrestadorLogado } from "../../src/usePrestadorLogado";

// Novos chamados chegam sem o prestador precisar puxar a tela.
const INTERVALO_ATUALIZACAO_MS = 15000;

const ROTULO_STATUS: Record<SolicitacaoStatus, string> = {
  PENDENTE: "Novo chamado",
  ACEITO: "Aceito",
  A_CAMINHO: "A caminho",
  EM_ANDAMENTO: "Em andamento",
  CONCLUIDO: "Concluído",
  CANCELADO: "Cancelado",
};

// Aba "Chamados": a primeira tela do prestador. O que importa aqui é
// "estou recebendo chamados?" e "tem alguém precisando de mim agora?".
// Dados da conta ficam na aba Perfil e os serviços na aba Serviços.
export default function Chamados() {
  const { cores: CORES, escuro } = useTema();
  const styles = useEstilos(criarEstilos);
  const router = useRouter();
  const { usuario, prestador, setPrestador, carregando, erro, carregar, nomeExibido } =
    usePrestadorLogado();

  const [chamados, setChamados] = useState<Solicitacao[]>([]);
  const [atualizando, setAtualizando] = useState(false);
  const [mudandoDisponibilidade, setMudandoDisponibilidade] = useState(false);
  const [aceitando, setAceitando] = useState<number | null>(null);

  // Conferência do código de confirmação que o cliente informa na chegada.
  const [conferirCodigo, setConferirCodigo] = useState(true);
  const [codigos, setCodigos] = useState<Record<number, string>>({});
  const [conferidos, setConferidos] = useState<Record<number, "ok" | "erro">>({});
  const usuarioId = usuario?.id;
  useFocusEffect(
    useCallback(() => {
      if (usuarioId) lerPrivacidade(usuarioId).then((p) => setConferirCodigo(p.exigirCodigoConfirmacao));
    }, [usuarioId]),
  );

  function conferir(chamado: Solicitacao) {
    const digitado = (codigos[chamado.id] ?? "").trim();
    const certo = digitado === codigoConfirmacao(chamado.cliente_id);
    setConferidos((c) => ({ ...c, [chamado.id]: certo ? "ok" : "erro" }));
  }

  const carregarChamados = useCallback(async () => {
    try {
      setChamados(await listarSolicitacoesPendentes());
    } catch {
      // Falha pontual na atualização automática: mantém a lista atual.
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      carregarChamados();
      const intervalo = setInterval(carregarChamados, INTERVALO_ATUALIZACAO_MS);
      return () => clearInterval(intervalo);
    }, [carregarChamados]),
  );

  async function aoPuxar() {
    setAtualizando(true);
    await Promise.all([carregar(), carregarChamados()]);
    setAtualizando(false);
  }

  async function alterarDisponibilidade(disponivel: boolean) {
    if (!prestador || mudandoDisponibilidade) return;
    setMudandoDisponibilidade(true);
    try {
      await atualizarDisponibilidadePrestador(disponivel);
      setPrestador((atual) => atual && { ...atual, disponivel });
    } catch (e) {
      Alert.alert(
        "Não foi possível atualizar",
        e instanceof ApiError ? e.message : "Verifique a conexão e tente novamente.",
      );
    } finally {
      setMudandoDisponibilidade(false);
    }
  }

  async function aceitar(chamado: Solicitacao) {
    if (!prestador) return;
    setAceitando(chamado.id);
    try {
      await atualizarStatusSolicitacao(chamado.id, "ACEITO", prestador.id);
      router.push({
        pathname: "/status-atendimento",
        params: { solicitacaoId: String(chamado.id), modo: "mecanico" },
      });
    } catch {
      Alert.alert("Erro", "Não foi possível aceitar este chamado no momento.");
    } finally {
      setAceitando(null);
    }
  }

  function acompanhar(chamado: Solicitacao) {
    router.push({
      pathname: "/status-atendimento",
      params: { solicitacaoId: String(chamado.id), modo: "mecanico" },
    });
  }

  function conversar(chamado: Solicitacao) {
    router.push({
      pathname: "/chat-vendedor",
      params: { solicitacaoId: String(chamado.id), vendedor: chamado.cliente_nome ?? "Cliente" },
    });
  }

  if (carregando && !usuario) {
    return (
      <View style={styles.centro}>
        <ActivityIndicator size="large" color={CORES.destaque} />
      </View>
    );
  }

  if (erro || !usuario) {
    return (
      <View style={styles.centro}>
        <MaterialCommunityIcons name="wifi-off" size={40} color={CORES.textoSuave} />
        <Text style={styles.textoCentro}>{erro ?? "Não foi possível carregar seus dados."}</Text>
        <Pressable style={styles.botaoPrimario} onPress={carregar}>
          <Text style={styles.botaoPrimarioTexto}>Tentar novamente</Text>
        </Pressable>
        <Pressable style={styles.botaoTexto} onPress={() => router.replace("/")}>
          <Text style={styles.botaoTextoRotulo}>Entrar novamente</Text>
        </Pressable>
      </View>
    );
  }

  const novos = chamados.filter((c) => c.status === "PENDENTE");
  const emAndamento = chamados.filter((c) => c.status !== "PENDENTE");
  const disponivel = !!prestador?.disponivel;

  return (
    <SafeAreaView style={styles.tela} edges={["top", "left", "right"]}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl refreshing={atualizando} onRefresh={aoPuxar} tintColor={CORES.destaque} />
        }
      >
        <View style={styles.conteudo}>
          {/* CABEÇALHO */}
          <View style={styles.cabecalho}>
            <View
              style={styles.marca}
              accessible
              accessibilityRole="image"
              accessibilityLabel="Mech: Assistência veicular"
            >
              <Image
                source={require("../../assets/images/marca/mech-mascote.png")}
                style={styles.logoMascote}
                resizeMode="contain"
              />
              <Image
                source={
                  escuro
                    ? require("../../assets/images/marca/mech-nome.png")
                    : require("../../assets/images/marca/mech-nome-claro.png")
                }
                style={styles.logoNome}
                resizeMode="contain"
              />
            </View>
            <View style={styles.seloPainel}>
              <Text style={styles.seloPainelTexto}>Parceiro</Text>
            </View>
          </View>

          <Text style={styles.saudacao}>Olá, {nomeExibido}</Text>
          <Text style={styles.subtitulo}>{ROTULO_TIPO_PRESTADOR[usuario.tipo_usuario]}</Text>

          {!prestador ? (
            <View style={styles.cartaoAviso}>
              <MaterialCommunityIcons name="alert-circle-outline" size={22} color={CORES.atencao} />
              <Text style={styles.cartaoAvisoTexto}>
                Não encontramos um cadastro de prestador para a sua conta. Fale com o suporte
                pela aba Perfil.
              </Text>
            </View>
          ) : (
            <>
              {/* DISPONIBILIDADE: o controle mais importante do prestador */}
              <View style={[styles.disponibilidade, disponivel && styles.disponibilidadeAtiva]}>
                <View style={[styles.dispIcone, disponivel && styles.dispIconeAtivo]}>
                  <MaterialCommunityIcons
                    name={disponivel ? "access-point" : "power-sleep"}
                    size={24}
                    color={disponivel ? CORES.sucesso : CORES.textoSuave}
                  />
                </View>
                <View style={styles.dispTextos}>
                  <Text style={styles.dispTitulo}>
                    {disponivel ? "Você está disponível" : "Você está offline"}
                  </Text>
                  <Text style={styles.dispSubtitulo}>
                    {disponivel
                      ? `Clientes num raio de ${prestador.raio_atendimento_km} km podem te chamar.`
                      : "Ative para aparecer na busca e receber chamados."}
                  </Text>
                </View>
                {mudandoDisponibilidade ? (
                  <ActivityIndicator color={CORES.sucesso} />
                ) : (
                  <Switch
                    value={disponivel}
                    onValueChange={alterarDisponibilidade}
                    accessibilityLabel="Disponível para receber chamados"
                    accessibilityRole="switch"
                    accessibilityState={{ checked: disponivel }}
                    // Bolinha sempre branca e trilho com contraste nos dois temas:
                    // antes, desligado no escuro, a chave sumia no cartão.
                    trackColor={{ false: escuro ? "#4A535E" : "#C3CBD4", true: CORES.sucesso }}
                    thumbColor="#FFFFFF"
                    ios_backgroundColor={escuro ? "#4A535E" : "#C3CBD4"}
                  />
                )}
              </View>

              {/* NÚMEROS RÁPIDOS */}
              <View style={styles.numeros}>
                <Numero valor={novos.length} rotulo="novos" icone="bell-ring-outline" styles={styles} cores={CORES} destaque={novos.length > 0} />
                <Numero valor={emAndamento.length} rotulo="em andamento" icone="tow-truck" styles={styles} cores={CORES} />
                <Numero valor={prestador.servicos?.length ?? 0} rotulo="serviços" icone="wrench-outline" styles={styles} cores={CORES} />
              </View>
            </>
          )}

          {/* CHAMADOS */}
          <View style={styles.secaoLinha}>
            <Text style={styles.secao}>Chamados</Text>
            <Text style={styles.atualizacao}>atualiza sozinho</Text>
          </View>

          {chamados.length === 0 ? (
            <View style={styles.vazio}>
              <MaterialCommunityIcons
                name={disponivel ? "bell-sleep-outline" : "bell-off-outline"}
                size={32}
                color={CORES.textoSuave}
              />
              <Text style={styles.vazioTitulo}>Nenhum chamado agora</Text>
              <Text style={styles.vazioTexto}>
                {disponivel
                  ? "Quando um cliente perto de você pedir ajuda, ele aparece aqui."
                  : "Você está offline. Fique disponível para começar a receber chamados."}
              </Text>
            </View>
          ) : (
            <View style={styles.lista}>
              {[...novos, ...emAndamento].map((chamado) => {
                const pendente = chamado.status === "PENDENTE";
                const distancia = prestador
                  ? distanciaEntre(
                      { latitude: prestador.latitude_atual, longitude: prestador.longitude_atual },
                      { latitude: chamado.latitude_origem, longitude: chamado.longitude_origem },
                    )
                  : null;
                return (
                  <View key={chamado.id} style={[styles.chamado, pendente && styles.chamadoNovo]}>
                    <View style={styles.chamadoTopo}>
                      <View style={styles.chamadoIcone}>
                        <MaterialCommunityIcons
                          name={iconeDaCategoria(chamado.categoria_nome)}
                          size={22}
                          color={CORES.destaque}
                        />
                      </View>
                      <View style={styles.chamadoTitulos}>
                        <Text style={styles.chamadoNome}>
                          {chamado.categoria_nome ?? "Assistência veicular"}
                        </Text>
                        <Text style={styles.chamadoMeta}>
                          #{chamado.id}
                          {tempoDesde(chamado.criado_em) ? ` · ${tempoDesde(chamado.criado_em)}` : ""}
                          {distancia !== null ? ` · ${formatarDistancia(distancia)}` : ""}
                        </Text>
                      </View>
                      <View style={[styles.status, pendente ? styles.statusNovo : styles.statusAndamento]}>
                        <Text style={[styles.statusTexto, { color: pendente ? CORES.atencao : CORES.sucesso }]}>
                          {ROTULO_STATUS[chamado.status]}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.chamadoCorpo}>
                      <View style={styles.linhaInfo}>
                        <MaterialCommunityIcons name="account-outline" size={16} color={CORES.textoSuave} />
                        <Text style={styles.chamadoTexto}>{chamado.cliente_nome ?? "Motorista"}</Text>
                      </View>
                      {chamado.descricao_problema ? (
                        <View style={styles.linhaInfo}>
                          <MaterialCommunityIcons name="text-box-outline" size={16} color={CORES.textoSuave} />
                          <Text style={styles.chamadoTexto}>{chamado.descricao_problema}</Text>
                        </View>
                      ) : null}
                    </View>

                    {!pendente && conferirCodigo && (
                      <View style={styles.codigo}>
                        {conferidos[chamado.id] === "ok" ? (
                          <View style={styles.codigoOk}>
                            <MaterialCommunityIcons name="shield-check" size={20} color={CORES.sucesso} />
                            <Text style={[styles.codigoResultado, { color: CORES.sucesso }]}>
                              Código confere. Pode começar o atendimento.
                            </Text>
                          </View>
                        ) : (
                          <>
                            <Text style={styles.codigoRotulo}>Na chegada, peça o código de confirmação do cliente</Text>
                            <View style={styles.codigoLinha}>
                              <TextInput
                                style={styles.codigoInput}
                                value={codigos[chamado.id] ?? ""}
                                onChangeText={(t) => {
                                  setCodigos((c) => ({ ...c, [chamado.id]: t.replace(/\D/g, "").slice(0, 4) }));
                                  setConferidos((c) => {
                                    const { [chamado.id]: _, ...resto } = c;
                                    return resto;
                                  });
                                }}
                                keyboardType="number-pad"
                                maxLength={4}
                                placeholder="0000"
                                placeholderTextColor={CORES.textoSuave}
                                accessibilityLabel="Código de confirmação do cliente"
                              />
                              <Pressable
                                style={[styles.codigoBotao, (codigos[chamado.id] ?? "").length !== 4 && styles.codigoBotaoDesativado]}
                                disabled={(codigos[chamado.id] ?? "").length !== 4}
                                onPress={() => conferir(chamado)}
                                accessibilityRole="button"
                              >
                                <Text
                                  style={[
                                    styles.codigoBotaoTexto,
                                    (codigos[chamado.id] ?? "").length !== 4 && { color: CORES.textoSuave },
                                  ]}
                                >
                                  Conferir
                                </Text>
                              </Pressable>
                            </View>
                            {conferidos[chamado.id] === "erro" ? (
                              <Text style={[styles.codigoResultado, { color: CORES.erro }]}>
                                Código não confere. Confirme com o cliente antes de começar.
                              </Text>
                            ) : null}
                          </>
                        )}
                      </View>
                    )}

                    <View style={styles.acoes}>
                      <Pressable
                        style={({ pressed }) => [styles.acaoPrincipal, pressed && { opacity: 0.85 }]}
                        onPress={() => (pendente ? aceitar(chamado) : acompanhar(chamado))}
                        disabled={aceitando === chamado.id}
                        accessibilityRole="button"
                      >
                        {aceitando === chamado.id ? (
                          <ActivityIndicator color={CORES.sobrePrimaria} />
                        ) : (
                          <>
                            <MaterialCommunityIcons
                              name={pendente ? "check-circle-outline" : "map-marker-path"}
                              size={18}
                              color={CORES.sobrePrimaria}
                            />
                            <Text style={styles.acaoPrincipalTexto}>
                              {pendente ? "Aceitar chamado" : "Acompanhar"}
                            </Text>
                          </>
                        )}
                      </Pressable>
                      <Pressable
                        style={({ pressed }) => [styles.acaoSecundaria, pressed && { opacity: 0.7 }]}
                        onPress={() => conversar(chamado)}
                        accessibilityRole="button"
                        accessibilityLabel={`Conversar com ${chamado.cliente_nome ?? "o cliente"}`}
                      >
                        <MaterialCommunityIcons name="message-text-outline" size={18} color={CORES.destaque} />
                        <Text style={styles.acaoSecundariaTexto}>Chat</Text>
                      </Pressable>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Numero({
  valor,
  rotulo,
  icone,
  destaque,
  styles,
  cores,
}: {
  valor: number;
  rotulo: string;
  icone: keyof typeof MaterialCommunityIcons.glyphMap;
  destaque?: boolean;
  styles: ReturnType<typeof criarEstilos>;
  cores: Cores;
}) {
  return (
    <View style={[styles.numero, destaque && styles.numeroDestaque]}>
      <MaterialCommunityIcons name={icone} size={20} color={cores.destaque} />
      <Text style={styles.numeroValor}>{valor}</Text>
      <Text style={styles.numeroRotulo}>{rotulo}</Text>
    </View>
  );
}

const criarEstilos = (CORES: Cores) =>
  StyleSheet.create({
    tela: { flex: 1, backgroundColor: "transparent" },
    scroll: { alignItems: "center", paddingVertical: 20 },
    conteudo: { width: "100%", maxWidth: 520, paddingHorizontal: 20 },
    centro: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      padding: 24,
      gap: 12,
      backgroundColor: "transparent",
    },
    textoCentro: { color: CORES.textoSuave, fontSize: 15, textAlign: "center" },

    cabecalho: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 24,
    },
    marca: { flexDirection: "row", alignItems: "center", gap: 8 },
    logoMascote: { width: 64, height: 43 },
    logoNome: { width: 124, height: 38 },
    seloPainel: {
      backgroundColor: CORES.destaqueSuave,
      borderRadius: 8,
      paddingHorizontal: 10,
      paddingVertical: 5,
    },
    seloPainelTexto: { color: CORES.destaque, fontSize: 12, fontWeight: "700" },

    saudacao: { fontSize: 26, fontWeight: "800", color: CORES.texto, letterSpacing: -0.5 },
    subtitulo: { fontSize: 14, color: CORES.textoSuave, marginTop: 4, marginBottom: 20 },

    cartaoAviso: {
      flexDirection: "row",
      gap: 10,
      backgroundColor: CORES.atencaoSuave,
      borderRadius: 14,
      padding: 14,
      marginBottom: 8,
    },
    cartaoAvisoTexto: { flex: 1, color: CORES.texto, fontSize: 14, lineHeight: 20 },

    disponibilidade: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      backgroundColor: CORES.cartao,
      borderWidth: 1.5,
      borderColor: CORES.borda,
      borderRadius: 18,
      padding: 16,
      marginBottom: 12,
    },
    disponibilidadeAtiva: { borderColor: CORES.sucesso, backgroundColor: CORES.sucessoSuave },
    dispIcone: {
      width: 46,
      height: 46,
      borderRadius: 23,
      backgroundColor: CORES.superficie,
      alignItems: "center",
      justifyContent: "center",
    },
    dispIconeAtivo: { backgroundColor: CORES.cartao },
    dispTextos: { flex: 1 },
    dispTitulo: { fontSize: 16, fontWeight: "800", color: CORES.texto },
    dispSubtitulo: { fontSize: 13, color: CORES.textoSuave, marginTop: 2, lineHeight: 18 },

    numeros: { flexDirection: "row", gap: 10, marginBottom: 8 },
    numero: {
      flex: 1,
      alignItems: "center",
      gap: 2,
      backgroundColor: CORES.cartao,
      borderWidth: 1,
      borderColor: CORES.borda,
      borderRadius: 14,
      paddingVertical: 12,
    },
    numeroDestaque: { borderColor: CORES.destaque },
    numeroValor: { fontSize: 20, fontWeight: "800", color: CORES.texto, marginTop: 2 },
    numeroRotulo: { fontSize: 12, color: CORES.textoSuave },

    secaoLinha: {
      flexDirection: "row",
      alignItems: "baseline",
      justifyContent: "space-between",
      marginTop: 20,
      marginBottom: 12,
    },
    secao: {
      fontSize: 13,
      fontWeight: "700",
      color: CORES.textoSuave,
      textTransform: "uppercase",
      letterSpacing: 0.8,
    },
    atualizacao: { fontSize: 12, color: CORES.textoSuave },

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

    lista: { gap: 12 },
    chamado: {
      backgroundColor: CORES.cartao,
      borderWidth: 1,
      borderColor: CORES.borda,
      borderRadius: 16,
      padding: 16,
      gap: 12,
    },
    chamadoNovo: { borderColor: CORES.destaque, borderWidth: 1.5 },
    chamadoTopo: { flexDirection: "row", alignItems: "center", gap: 12 },
    chamadoIcone: {
      width: 44,
      height: 44,
      borderRadius: 12,
      backgroundColor: CORES.destaqueSuave,
      alignItems: "center",
      justifyContent: "center",
    },
    chamadoTitulos: { flex: 1 },
    chamadoNome: { fontSize: 16, fontWeight: "700", color: CORES.texto },
    chamadoMeta: { fontSize: 12, color: CORES.textoSuave, marginTop: 2 },
    status: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
    statusNovo: { backgroundColor: CORES.atencaoSuave },
    statusAndamento: { backgroundColor: CORES.sucessoSuave },
    statusTexto: { fontSize: 12, fontWeight: "700" },
    chamadoCorpo: { gap: 6 },
    linhaInfo: { flexDirection: "row", gap: 8, alignItems: "flex-start" },
    chamadoTexto: { flex: 1, fontSize: 14, color: CORES.texto, lineHeight: 20 },

    codigo: {
      backgroundColor: CORES.superficie,
      borderRadius: 12,
      padding: 12,
      gap: 8,
    },
    codigoRotulo: { fontSize: 13, color: CORES.textoSuave },
    codigoLinha: { flexDirection: "row", gap: 8 },
    codigoInput: {
      flex: 1,
      // Sem isto, na web o campo usa a largura padrão do <input> e empurra o botão.
      minWidth: 0,
      width: "100%",
      height: 44,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: CORES.borda,
      backgroundColor: CORES.cartao,
      paddingHorizontal: 12,
      fontSize: 20,
      fontWeight: "800",
      letterSpacing: 8,
      color: CORES.texto,
    },
    codigoBotao: {
      height: 44,
      paddingHorizontal: 16,
      borderRadius: 10,
      backgroundColor: CORES.primaria,
      alignItems: "center",
      justifyContent: "center",
    },
    codigoBotaoDesativado: { backgroundColor: CORES.cartao, borderWidth: 1, borderColor: CORES.borda },
    codigoBotaoTexto: { color: CORES.sobrePrimaria, fontWeight: "700", fontSize: 14 },
    codigoOk: { flexDirection: "row", alignItems: "center", gap: 8 },
    codigoResultado: { flex: 1, fontSize: 13, fontWeight: "600" },
    acoes: { flexDirection: "row", gap: 10 },
    acaoPrincipal: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      height: 46,
      borderRadius: 12,
      backgroundColor: CORES.primaria,
    },
    acaoPrincipalTexto: { color: CORES.sobrePrimaria, fontWeight: "700", fontSize: 15 },
    acaoSecundaria: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      height: 46,
      paddingHorizontal: 16,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: CORES.borda,
      backgroundColor: CORES.cartao,
    },
    acaoSecundariaTexto: { color: CORES.texto, fontWeight: "700", fontSize: 15 },

    botaoPrimario: {
      minWidth: 220,
      height: 48,
      borderRadius: 12,
      backgroundColor: CORES.primaria,
      alignItems: "center",
      justifyContent: "center",
      marginTop: 8,
    },
    botaoPrimarioTexto: { color: CORES.sobrePrimaria, fontSize: 15, fontWeight: "700" },
    botaoTexto: { minWidth: 220, height: 44, alignItems: "center", justifyContent: "center" },
    botaoTextoRotulo: { color: CORES.destaque, fontSize: 15, fontWeight: "700" },
  });
