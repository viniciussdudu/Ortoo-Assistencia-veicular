
  import { MaterialCommunityIcons } from "@expo/vector-icons";
  import { Stack, useFocusEffect, useRouter, useSegments } from "expo-router";
  import React, { useCallback, useEffect, useState } from "react";
  import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Modal,
    Platform,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TextInput,
    TouchableOpacity,
    View,
  } from "react-native";
  import { SafeAreaView } from "react-native-safe-area-context";

  import {
    ApiError,
    getUserProfile,
    logout,
    updateUserProfile,
    UserProfile,
  } from "../src/services/api";
import { Cores, useEstilos, useTema } from "../src/tema";
import { FotoPerfil } from "../components/FotoPerfil";
import { ItemMenu, Secao } from "../components/MenuMech";
import { useCentral } from "../src/central";
import { confirmar } from "../src/confirmar";
import {
  Endereco,
  ENDERECO_VAZIO,
  lerEndereco,
  lerPesquisa,
  limparHistoricoBusca,
  resumoEndereco,
} from "../src/dados-locais";

  export default function Perfil() {
  const { cores: CORES, preferencia } = useTema();
  const styles = useEstilos(criarEstilos);
    const router = useRouter();
    // Esta tela também é a aba "Perfil" do prestador (app/(prestador)/conta.tsx).
    // Como aba, não tem "Voltar": a navegação é pela barra de baixo.
    const segmentos = useSegments();
    const emAba = (segmentos as string[])[0] === "(prestador)";

    const [loading, setLoading] = useState(true);
    const [saindo, setSaindo] = useState(false);
    const [usuario, setUsuario] = useState<UserProfile | null>(null);

    // Estados do Modal de Edição
    const [modalVisivel, setModalVisivel] = useState(false);
    const [salvando, setSalvando] = useState(false);
    const [nome, setNome] = useState("");
    const [email, setEmail] = useState("");
    const [telefone, setTelefone] = useState("");
    const [senhaAtual, setSenhaAtual] = useState("");
    const [erroEdicao, setErroEdicao] = useState("");
    const [avisoPerfil, setAvisoPerfil] = useState("");
    const emailAlterado = !!usuario && email.trim().toLowerCase() !== usuario.email.toLowerCase();
    const [nomeFantasia, setNomeFantasia] = useState("");
    const [descricaoEmpresa, setDescricaoEmpresa] = useState("");
    const [raioAtendimento, setRaioAtendimento] = useState("");
    const [disponivel, setDisponivel] = useState(true);

    // Central de conversas e notificações + dados guardados no aparelho.
    const central = useCentral(usuario);
    const [endereco, setEndereco] = useState<Endereco>(ENDERECO_VAZIO);
    const [pesquisaRespondida, setPesquisaRespondida] = useState(false);
    const usuarioId = usuario?.id;
    useFocusEffect(
      useCallback(() => {
        if (!usuarioId) return;
        lerEndereco(usuarioId).then(setEndereco);
        lerPesquisa(usuarioId).then((r) => setPesquisaRespondida(!!r));
      }, [usuarioId]),
    );

    useEffect(() => {
      fetchPerfil();
    }, []);

    const fetchPerfil = async () => {
      try {
        setLoading(true);
        const data = await getUserProfile();
        setUsuario(data);
      } catch (error) {
        Alert.alert(
          "Erro ao carregar perfil",
          error instanceof ApiError
          ? error.message
          : "Verifique sua conexão e tente novamente."
        );
      } finally {
        setLoading(false);
      }
    };

    const abrirModalEdicao = () => {
      if (!usuario) return;
      setNome(usuario.nome || "");
      setEmail(usuario.email);
      setTelefone(usuario.telefone || "");
      setSenhaAtual("");
      setErroEdicao("");
      setAvisoPerfil("");
      setNomeFantasia(usuario.prestador?.nome_fantasia || "");
      setDescricaoEmpresa(usuario.prestador?.descricao_empresa || "");
      setRaioAtendimento(
        usuario.prestador?.raio_atendimento_km
        ? String(usuario.prestador.raio_atendimento_km)
        : "15"
      );
      setDisponivel(usuario.prestador?.disponivel ?? true);
      setModalVisivel(true);
    };

    const handleSalvarPerfil = async () => {
      if (!usuario || salvando) return;
      if (!nome.trim() || !email.trim() || !telefone.trim()) {
        setErroEdicao("Preencha nome, e-mail e telefone.");
        return;
      }
      if (emailAlterado && !/^\d{6}$/.test(senhaAtual)) {
        setErroEdicao("Informe a senha atual de seis dígitos para alterar o e-mail.");
        return;
      }

      try {
        setErroEdicao("");
        setSalvando(true);
        const isPrestador = usuario.tipo_usuario !== "CLIENTE";
        await updateUserProfile({
          nome: nome.trim(),
          email: email.trim().toLowerCase(),
          telefone: telefone.trim(),
          senha_atual: emailAlterado ? senhaAtual : undefined,
          nome_fantasia: isPrestador ? nomeFantasia.trim() : undefined,
          descricao_empresa: isPrestador ? descricaoEmpresa.trim() : undefined,
          raio_atendimento_km: isPrestador ? Number(raioAtendimento) || 15 : undefined,
          disponivel: isPrestador ? disponivel : undefined,
        });

        setSenhaAtual("");
        setUsuario({ ...usuario, nome: nome.trim(), email: email.trim().toLowerCase(), telefone: telefone.trim() });
        setAvisoPerfil(emailAlterado ? "Perfil atualizado. Use o novo e-mail no próximo login." : "Perfil atualizado com sucesso.");
        setModalVisivel(false);
        await fetchPerfil();
      } catch (error) {
        setErroEdicao(
          error instanceof ApiError ? error.message : "Tente novamente."
        );
      } finally {
        setSalvando(false);
      }
    };

    const handleLogout = async () => {
      setSaindo(true);
      try {
        await logout();
        router.replace("/");
      } catch (error) {
        Alert.alert(
          "Erro ao sair",
          error instanceof ApiError ? error.message : "Tente novamente."
        );
      } finally {
        setSaindo(false);
      }
    };

    if (loading) {
      return (
        <View style={[styles.container, styles.center]}>
        <Stack.Screen options={{ headerShown: false }} />
        <ActivityIndicator size="large" color={CORES.destaque} />
        </View>
      );
    }

    if (!usuario) {
      return (
        <View style={[styles.container, styles.center]}>
        <Stack.Screen options={{ headerShown: false }} />
        <MaterialCommunityIcons
        name="account-off-outline"
        size={48}
        color={CORES.textoSuave}
        />
        <Text style={styles.textoErro}>
        Não foi possível carregar os dados do perfil.
        </Text>
        <TouchableOpacity style={styles.botaoErroPrimario} onPress={fetchPerfil} activeOpacity={0.85}>
        <Text style={styles.botaoErroPrimarioTexto}>Tentar novamente</Text>
        </TouchableOpacity>
        {/* Na web a sessão fica só na memória: depois de recarregar a
            página, o único caminho é entrar de novo. */}
        <TouchableOpacity style={styles.botaoErroSecundario} onPress={() => router.replace("/")} activeOpacity={0.7}>
        <Text style={styles.botaoErroSecundarioTexto}>Entrar novamente</Text>
        </TouchableOpacity>
        </View>
      );
    }

    const isPrestador = usuario.tipo_usuario !== "CLIENTE";
    // Prestador aparece pelo nome fantasia (o mesmo do painel e da busca);
    // o nome da pessoa vira "Responsável".
    const fantasiaExibida = isPrestador ? usuario.prestador?.nome_fantasia?.trim() : "";
    const nomeExibido = fantasiaExibida || usuario.nome;

    const rotuloTipo =
      usuario.tipo_usuario === "CLIENTE"
        ? "Cliente"
        : usuario.tipo_usuario === "PRESTADOR_AUTONOMO"
          ? "Mecânico autônomo"
          : "Oficina / Empresa";
    const ultimaConversa = central.conversas.find((c) => c.ultimaMensagem);
    const enderecoResumo = resumoEndereco(endereco);

    async function limparBuscas() {
      if (!usuario) return;
      const ok = await confirmar(
        "Limpar histórico de busca?",
        "As buscas recentes da aba Buscar serão apagadas deste aparelho.",
        "Limpar",
      );
      if (!ok) return;
      await limparHistoricoBusca(usuario.id);
      setAvisoPerfil("Histórico de busca apagado.");
    }

    async function sair() {
      const ok = await confirmar("Sair da conta?", "Você vai precisar entrar de novo com e-mail e senha.", "Sair");
      if (ok) handleLogout();
    }

    return (
      <SafeAreaView style={styles.container} edges={emAba ? ["top", "left", "right"] : undefined}>
      <Stack.Screen options={{ headerShown: false }} />

      <ScrollView
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
      >
      <View style={styles.largura}>
      {/* CABEÇALHO / VOLTAR (só quando aberta por cima de outra tela) */}
      {emAba ? (
        <Text style={styles.tituloAba}>Perfil</Text>
      ) : (
      <TouchableOpacity
      style={styles.botaoVoltar}
      onPress={() => router.back()}
      >
      <MaterialCommunityIcons name="arrow-left" size={20} color={CORES.texto} />
      <Text style={styles.voltarTexto}>Voltar</Text>
      </TouchableOpacity>
      )}

      {/* IDENTIFICAÇÃO */}
      <View style={styles.header}>
        <FotoPerfil nome={nomeExibido} foto={usuario.foto_url} onChange={(foto_url) => setUsuario((atual) => atual && { ...atual, foto_url })} />

        <Text style={styles.nome}>{nomeExibido}</Text>
        {fantasiaExibida && fantasiaExibida !== usuario.nome ? (
          <Text style={styles.infoTexto}>Responsável: {usuario.nome}</Text>
        ) : null}
        <View style={styles.tagPerfil}>
          <Text style={styles.tagPerfilTexto}>{rotuloTipo}</Text>
        </View>
        <TouchableOpacity style={styles.botaoEditar} onPress={abrirModalEdicao} activeOpacity={0.8}>
          <MaterialCommunityIcons name="account-edit-outline" size={18} color={CORES.destaque} />
          <Text style={styles.botaoAcaoTexto}>Editar perfil</Text>
        </TouchableOpacity>
        {!!avisoPerfil && <Text accessibilityLiveRegion="polite" style={[styles.infoTexto, { color: CORES.sucesso, marginTop: 10 }]}>{avisoPerfil}</Text>}
      </View>

      {/* ATALHOS */}
      <View style={styles.atalhos}>
        <Atalho
          icone="forum-outline"
          rotulo="Conversas"
          contador={central.conversasAguardando}
          onPress={() => router.push("/conversas")}
          styles={styles}
          cores={CORES}
        />
        <Atalho
          icone="bell-outline"
          rotulo="Notificações"
          contador={central.naoLidas}
          onPress={() => router.push("/notificacoes")}
          styles={styles}
          cores={CORES}
        />
        {isPrestador ? (
          <Atalho
            icone="wrench-outline"
            rotulo="Serviços"
            onPress={() => router.push("/servicos")}
            styles={styles}
            cores={CORES}
          />
        ) : (
          <Atalho
            icone="clipboard-text-clock-outline"
            rotulo="Atendimentos"
            onPress={() => router.push("/atendimentos")}
            styles={styles}
            cores={CORES}
          />
        )}
      </View>

      {/* DADOS ESPECÍFICOS DO PRESTADOR */}
      {isPrestador && usuario.prestador && (
        <Secao titulo="Dados profissionais">
          <ItemMenu
            icone="storefront-outline"
            titulo={usuario.prestador.nome_fantasia || "Nome fantasia não informado"}
            descricao={usuario.prestador.descricao_empresa || "Sem descrição"}
            onPress={abrirModalEdicao}
          />
          <ItemMenu
            icone="radius-outline"
            titulo="Raio de atendimento"
            valor={`${usuario.prestador.raio_atendimento_km} km`}
            onPress={abrirModalEdicao}
          />
          <ItemMenu
            icone={usuario.prestador.disponivel ? "access-point" : "power-sleep"}
            titulo="Status para chamados"
            valor={usuario.prestador.disponivel ? "Disponível" : "Offline"}
            ultimo
          />
        </Secao>
      )}

      {/* MEU VEÍCULO (SE TIVER) */}
      {usuario.veiculo && (
        <Secao titulo="Meu veículo">
          <ItemMenu
            icone="car-sports"
            titulo={usuario.veiculo.modelo}
            descricao={`Placa ${usuario.veiculo.placa} · ${usuario.veiculo.cor}`}
            onPress={() => router.push("/veiculo")}
            ultimo
          />
        </Secao>
      )}

      <Secao titulo="Atividade">
        <ItemMenu
          icone="forum-outline"
          titulo="Histórico de conversas"
          descricao={ultimaConversa?.ultimaMensagem ? `${ultimaConversa.titulo}: ${ultimaConversa.ultimaMensagem}` : "Conversas com prestadores e com o suporte"}
          contador={central.conversasAguardando}
          onPress={() => router.push("/conversas")}
        />
        <ItemMenu
          icone="bell-outline"
          titulo="Notificações"
          descricao="Atendimentos, mensagens e melhorias do app"
          contador={central.naoLidas}
          onPress={() => router.push("/notificacoes")}
          ultimo={isPrestador}
        />
        {!isPrestador && (
          <ItemMenu
            icone="clipboard-text-clock-outline"
            titulo="Meus atendimentos"
            descricao="Pedidos de assistência feitos por você"
            onPress={() => router.push("/atendimentos")}
            ultimo
          />
        )}
      </Secao>

      <Secao titulo="Conta">
        <ItemMenu
          icone="card-account-details-outline"
          titulo="Dados pessoais"
          descricao={[usuario.email, usuario.telefone].filter(Boolean).join(" · ")}
          onPress={abrirModalEdicao}
        />
        <ItemMenu
          icone="map-marker-outline"
          titulo={isPrestador ? "Endereço da oficina / base" : "Endereço"}
          descricao={enderecoResumo || "Adicionar endereço"}
          onPress={() => router.push("/endereco")}
          ultimo={isPrestador}
        />
        {!isPrestador && (
          <>
            <ItemMenu
              icone="shield-key-outline"
              titulo="Código de confirmação"
              descricao="Informe ao prestador quando ele chegar"
              valor="••••"
              onPress={() => router.push("/codigo-confirmacao")}
            />
            <ItemMenu
              icone="credit-card-outline"
              titulo="Formas de pagamento"
              descricao="Cartões para pagar os atendimentos"
              onPress={() => router.push("/adicionar-cartao")}
              ultimo
            />
          </>
        )}
      </Secao>

      <Secao titulo="Configurações">
        <ItemMenu
          icone="theme-light-dark"
          titulo="Aparência"
          valor={preferencia === "escuro" ? "Escuro" : preferencia === "claro" ? "Claro" : "Sistema"}
          onPress={() => router.push("/configuracoes")}
        />
        <ItemMenu
          icone="bell-cog-outline"
          titulo="Gerenciar notificações"
          onPress={() => router.push("/configuracoes-notificacoes")}
        />
        <ItemMenu
          icone="lock-outline"
          titulo="Segurança e privacidade"
          onPress={() => router.push("/seguranca")}
          ultimo={isPrestador}
        />
        {!isPrestador && (
          <ItemMenu
            icone="history"
            titulo="Limpar histórico de busca"
            descricao="Apaga as buscas recentes deste aparelho"
            onPress={limparBuscas}
            ultimo
          />
        )}
      </Secao>

      <Secao titulo="Ajuda e melhorias">
        <ItemMenu
          icone="headset"
          titulo="Falar com o suporte"
          onPress={() => router.push("/suporte")}
        />
        <ItemMenu
          icone="clipboard-check-outline"
          titulo="Ajude a melhorar o Mech"
          descricao={pesquisaRespondida ? "Pesquisa respondida. Obrigado!" : "Pesquisa rápida, leva 1 minuto"}
          contador={pesquisaRespondida ? undefined : 1}
          onPress={() => router.push("/pesquisa")}
          ultimo
        />
      </Secao>

      <Secao>
        {saindo ? (
          <View style={styles.saindo}>
            <ActivityIndicator color={CORES.erro} />
          </View>
        ) : (
          <ItemMenu icone="logout" titulo="Sair da conta" onPress={sair} perigo ultimo />
        )}
      </Secao>

      <Text style={styles.versao}>Mech · Assistência veicular</Text>
      </View>
      </ScrollView>

          {/* MODAL DE EDIÇÃO DE PERFIL */}
          <Modal
          visible={modalVisivel}
          animationType="slide"
          transparent={true}
          onRequestClose={() => setModalVisivel(false)}
          >
          <KeyboardAvoidingView
          behavior="padding"
          style={styles.modalFundo}
          >
          <View style={styles.modalConteudo}>
          <View style={styles.modalCabecalho}>
          <Text style={styles.modalTitulo}>Editar Perfil</Text>
          <TouchableOpacity onPress={() => setModalVisivel(false)}>
          <MaterialCommunityIcons name="close" size={24} color={CORES.texto} />
          </TouchableOpacity>
          </View>

          <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
          >
          <Text style={styles.modalLabel}>Nome</Text>
          <TextInput
          style={styles.modalInput}
          value={nome}
          onChangeText={setNome}
          accessibilityLabel="Nome"
          maxLength={100}
          placeholder="Seu nome"
          placeholderTextColor={CORES.textoSuave}
          />

          <Text style={styles.modalLabel}>E-mail</Text>
          <TextInput
            style={styles.modalInput}
            accessibilityLabel="E-mail"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            maxLength={100}
          />

          <Text style={styles.modalLabel}>Telefone / WhatsApp</Text>
          <TextInput
          style={styles.modalInput}
          accessibilityLabel="Telefone / WhatsApp"
          value={telefone}
          onChangeText={setTelefone}
          maxLength={20}
          placeholder="Ex: 63999998888"
          placeholderTextColor={CORES.textoSuave}
          keyboardType="phone-pad"
          />

          {emailAlterado && (
            <>
              <Text style={styles.modalLabel}>Senha atual para alterar o e-mail</Text>
              <TextInput
                style={styles.modalInput}
                accessibilityLabel="Senha atual"
                value={senhaAtual}
                onChangeText={setSenhaAtual}
                secureTextEntry
                keyboardType="number-pad"
                maxLength={6}
              />
            </>
          )}

          {isPrestador && (
            <>
            <Text style={styles.modalSubsecao}>Dados da Empresa</Text>

            <Text style={styles.modalLabel}>Nome Fantasia</Text>
            <TextInput
            style={styles.modalInput}
            value={nomeFantasia}
            onChangeText={setNomeFantasia}
            placeholder="Nome da oficina / mecânico"
            placeholderTextColor={CORES.textoSuave}
            />

            <Text style={styles.modalLabel}>Descrição / Especialidades</Text>
            <TextInput
            style={[styles.modalInput, styles.modalTextArea]}
            value={descricaoEmpresa}
            onChangeText={setDescricaoEmpresa}
            placeholder="Serviços oferecidos"
            placeholderTextColor={CORES.textoSuave}
            multiline
            numberOfLines={3}
            />

            <Text style={styles.modalLabel}>Raio de Atendimento (km)</Text>
            <TextInput
            style={styles.modalInput}
            value={raioAtendimento}
            onChangeText={setRaioAtendimento}
            placeholder="Ex: 15"
            placeholderTextColor={CORES.textoSuave}
            keyboardType="numeric"
            />

            <View style={styles.switchLinha}>
            <Text style={styles.modalLabel}>Disponível para chamados</Text>
            <Switch
            value={disponivel}
            onValueChange={setDisponivel}
            trackColor={{ false: CORES.borda, true: CORES.primaria }}
            thumbColor={disponivel ? CORES.destaque : CORES.textoSuave}
            />
            </View>
            </>
          )}

          {!!erroEdicao && <Text accessibilityRole="alert" style={{ color: CORES.erro, marginTop: 12 }}>{erroEdicao}</Text>}
          <TouchableOpacity
          style={[
            styles.botaoSalvarModal,
            salvando && styles.botaoSairDesabilitado,
          ]}
          onPress={handleSalvarPerfil}
          disabled={salvando}
          >
          {salvando ? (
            <ActivityIndicator color={CORES.sobrePrimaria} />
          ) : (
            <Text style={styles.botaoSalvarTexto}>Salvar Alterações</Text>
          )}
          </TouchableOpacity>
          </ScrollView>
          </View>
          </KeyboardAvoidingView>
          </Modal>
          </SafeAreaView>
    );
  }

  function Atalho({
  icone,
  rotulo,
  contador,
  onPress,
  styles,
  cores,
}: {
  icone: keyof typeof MaterialCommunityIcons.glyphMap;
  rotulo: string;
  contador?: number;
  onPress: () => void;
  styles: ReturnType<typeof criarEstilos>;
  cores: Cores;
}) {
  return (
    <TouchableOpacity
      style={styles.atalho}
      onPress={onPress}
      activeOpacity={0.8}
      accessibilityRole="button"
      accessibilityLabel={contador ? `${rotulo}, ${contador} novas` : rotulo}
    >
      <View>
        <MaterialCommunityIcons name={icone} size={24} color={cores.destaque} />
        {contador ? (
          <View style={styles.atalhoContador}>
            <Text style={styles.atalhoContadorTexto}>{contador > 9 ? "9+" : contador}</Text>
          </View>
        ) : null}
      </View>
      <Text style={styles.atalhoTexto}>{rotulo}</Text>
    </TouchableOpacity>
  );
}

const criarEstilos = (CORES: Cores) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: "transparent",
    },
    center: {
      justifyContent: "center",
      alignItems: "center",
      paddingHorizontal: 24,
    },
    scrollContent: {
      paddingHorizontal: 20,
      paddingTop: 12,
      paddingBottom: 40,
    },
    botaoVoltar: {
      flexDirection: "row",
      alignItems: "center",
      alignSelf: "flex-start",
      gap: 6,
      marginBottom: 20,
      paddingVertical: 6,
    },
    voltarTexto: {
      color: CORES.texto,
      fontSize: 15,
      fontWeight: "600",
    },
    header: {
      alignItems: "center",
      marginBottom: 20,
    },
    nome: {
      fontSize: 22,
      fontWeight: "800",
      color: CORES.texto,
      marginBottom: 4,
    },
    infoTexto: {
      fontSize: 14,
      color: CORES.textoSuave,
      marginTop: 2,
    },
    tagPerfil: {
      backgroundColor: CORES.destaqueSuave,
                                   borderColor: CORES.primaria,
                                   borderWidth: 1,
                                   borderRadius: 12,
                                   paddingHorizontal: 10,
                                   paddingVertical: 4,
                                   marginTop: 8,
    },
    tagPerfilTexto: {
      color: CORES.destaque,
      fontSize: 12,
      fontWeight: "700",
    },
    botaoAcao: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      flex: 1,
      minHeight: 44,
      backgroundColor: CORES.cartao,
      borderWidth: 1,
      borderColor: CORES.borda,
      borderRadius: 12,
      paddingVertical: 10,
      paddingHorizontal: 8,
    },
    acoesPerfil: {
      flexDirection: "row",
      alignItems: "center",
      alignSelf: "stretch",
      gap: 10,
      marginTop: 16,
    },
    botaoAcaoTexto: {
      color: CORES.destaque,
      fontWeight: "600",
      fontSize: 14,
    },
    secaoContainer: {
      marginBottom: 24,
    },
    secaoTitulo: {
      fontSize: 13,
      fontWeight: "700",
      color: CORES.textoSuave,
      textTransform: "uppercase",
      letterSpacing: 0.8,
      marginBottom: 12,
    },
    card: {
      backgroundColor: CORES.cartao,
      borderWidth: 1,
      borderColor: CORES.borda,
      borderRadius: 16,
      padding: 16,
      marginBottom: 10,
    },
    linhaDetalhe: {
      flexDirection: "row",
      justifyContent: "space-between",
      marginBottom: 8,
    },
    rotulo: {
      color: CORES.textoSuave,
      fontSize: 14,
    },
    valor: {
      color: CORES.texto,
      fontWeight: "600",
      fontSize: 14,
    },
    descricaoCorpo: {
      color: CORES.texto,
      fontSize: 13,
      marginTop: 4,
      lineHeight: 18,
    },
    cardHeader: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
    },
    veiculoModelo: {
      fontSize: 16,
      fontWeight: "700",
      color: CORES.texto,
    },
    veiculoInfo: {
      fontSize: 13,
      color: CORES.textoSuave,
      marginTop: 8,
    },
    destaqueTexto: {
      color: CORES.texto,
      fontWeight: "600",
    },
    cardBotao: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      backgroundColor: CORES.cartao,
      borderWidth: 1,
      borderColor: CORES.borda,
      borderRadius: 16,
      padding: 16,
    },
    cardBotaoTexto: {
      fontSize: 15,
      fontWeight: "600",
      color: CORES.texto,
    },
    historicoLinha: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    historicoInfo: {
      flex: 1,
      marginRight: 10,
    },
    historicoProblema: {
      fontSize: 15,
      fontWeight: "600",
      color: CORES.texto,
    },
    historicoData: {
      fontSize: 13,
      color: CORES.textoSuave,
      marginTop: 4,
    },
    statusBadge: {
      borderRadius: 8,
      paddingHorizontal: 10,
      paddingVertical: 5,
    },
    statusConcluido: {
      backgroundColor: CORES.sucessoSuave,
    },
    statusTextoConcluido: {
      color: CORES.sucesso,
      fontSize: 12,
      fontWeight: "700",
    },
    statusCancelado: {
      backgroundColor: CORES.erroSuave,
    },
    statusTextoCancelado: {
      color: CORES.erro,
      fontSize: 12,
      fontWeight: "700",
    },
    statusPadrao: {
      backgroundColor: CORES.borda,
    },
    statusTextoPadrao: {
      color: CORES.textoSuave,
      fontSize: 12,
      fontWeight: "700",
    },
    botaoSair: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      flex: 1,
      minHeight: 44,
      backgroundColor: CORES.erroSuave,
      borderWidth: 1,
      borderColor: CORES.erro,
      borderRadius: 12,
      paddingVertical: 10,
      paddingHorizontal: 8,
    },
    botaoSairDesabilitado: {
      opacity: 0.5,
    },
    botaoSairTexto: {
      color: CORES.erro,
      fontWeight: "700",
      fontSize: 13,
    },
    largura: { width: "100%", maxWidth: 520, alignSelf: "center" },
    botaoEditar: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      marginTop: 14,
      height: 40,
      paddingHorizontal: 18,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: CORES.borda,
      backgroundColor: CORES.cartao,
    },
    atalhos: { flexDirection: "row", gap: 10, marginTop: 4 },
    atalho: {
      flex: 1,
      alignItems: "center",
      gap: 6,
      backgroundColor: CORES.cartao,
      borderWidth: 1,
      borderColor: CORES.borda,
      borderRadius: 16,
      paddingVertical: 14,
    },
    atalhoTexto: { fontSize: 13, fontWeight: "600", color: CORES.texto },
    atalhoContador: {
      position: "absolute",
      top: -6,
      right: -12,
      minWidth: 18,
      height: 18,
      borderRadius: 9,
      paddingHorizontal: 4,
      backgroundColor: CORES.primaria,
      alignItems: "center",
      justifyContent: "center",
    },
    atalhoContadorTexto: { color: CORES.sobrePrimaria, fontSize: 11, fontWeight: "800" },
    saindo: { height: 56, alignItems: "center", justifyContent: "center" },
    versao: { textAlign: "center", fontSize: 12, color: CORES.textoSuave, marginTop: 24, marginBottom: 8 },
    tituloAba: {
      fontSize: 28,
      fontWeight: "800",
      color: CORES.texto,
      letterSpacing: -0.5,
      marginBottom: 12,
    },
    // Botões do estado de erro: largura própria, sem o flex: 1 do
    // botaoAcao (que é feito para ficar lado a lado e aqui esticava
    // o botão na altura da tela toda).
    botaoErroPrimario: {
      minWidth: 220,
      height: 48,
      borderRadius: 12,
      backgroundColor: CORES.primaria,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 24,
    },
    botaoErroPrimarioTexto: { color: CORES.sobrePrimaria, fontSize: 15, fontWeight: "700" },
    botaoErroSecundario: {
      minWidth: 220,
      height: 48,
      alignItems: "center",
      justifyContent: "center",
      marginTop: 8,
    },
    botaoErroSecundarioTexto: { color: CORES.destaque, fontSize: 15, fontWeight: "700" },
    textoErro: {
      fontSize: 15,
      color: CORES.textoSuave,
      marginTop: 12,
      marginBottom: 20,
      textAlign: "center",
    },
    textoVazio: {
      fontSize: 14,
      color: CORES.textoSuave,
      textAlign: "center",
      marginVertical: 16,
    },
    modalFundo: {
      flex: 1,
      backgroundColor: CORES.sobreposicao,
                                   justifyContent: "flex-end",
    },
    modalConteudo: {
      backgroundColor: CORES.cartao,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      padding: 24,
      maxHeight: "85%",
    },
    modalCabecalho: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 20,
    },
    modalTitulo: {
      color: CORES.texto,
      fontSize: 18,
      fontWeight: "700",
    },
    modalLabel: {
      color: CORES.textoSuave,
      fontSize: 13,
      marginBottom: 6,
    },
    modalSubsecao: {
      color: CORES.destaque,
      fontSize: 14,
      fontWeight: "700",
      marginTop: 12,
      marginBottom: 10,
      textTransform: "uppercase",
    },
    modalInput: {
      backgroundColor: CORES.fundo,
      color: CORES.texto,
      borderRadius: 8,
      paddingHorizontal: 12,
      paddingVertical: 10,
      fontSize: 15,
      marginBottom: 14,
      borderWidth: 1,
      borderColor: CORES.borda,
    },
    modalTextArea: {
      height: 70,
      textAlignVertical: "top",
    },
    switchLinha: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 16,
    },
    temaOpcoes: {
      flexDirection: "row",
      gap: 8,
      backgroundColor: CORES.cartao,
      borderWidth: 1,
      borderColor: CORES.borda,
      borderRadius: 12,
      padding: 6,
    },
    temaOpcao: {
      flex: 1,
      alignItems: "center",
      gap: 4,
      paddingVertical: 10,
      borderRadius: 8,
    },
    temaOpcaoAtiva: {
      backgroundColor: CORES.primaria,
    },
    temaOpcaoTexto: {
      color: CORES.textoSuave,
      fontSize: 13,
      fontWeight: "600",
    },
    temaOpcaoTextoAtivo: {
      color: CORES.sobrePrimaria,
    },
    botaoSalvarModal: {
      backgroundColor: CORES.primaria,
      borderRadius: 10,
      paddingVertical: 14,
      alignItems: "center",
      marginTop: 10,
      marginBottom: 20,
    },
    botaoSalvarTexto: {
      color: CORES.sobrePrimaria,
      fontSize: 15,
      fontWeight: "700",
    },
  });
