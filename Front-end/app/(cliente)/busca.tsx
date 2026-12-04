import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import AvatarPrestador from "../../components/AvatarPrestador";
import { lerHistoricoBusca, limparHistoricoBusca, registrarBusca } from "../../src/dados-locais";
import { formatarPreco, iconeDaCategoria } from "../../src/icones-categorias";
import {
  Coordenadas,
  distanciaKm,
  ehOficina,
  formatarDistancia,
  localizacaoOpcional,
  nomeDoPrestador,
  rotuloTipo,
} from "../../src/prestadores";
import {
  ApiError,
  Categoria,
  listarCategorias,
  listarPrestadores,
  Prestador,
} from "../../src/services/api";
import { Cores, useEstilos, useTema } from "../../src/tema";
import { useUsuario } from "../../src/useUsuario";

type FiltroTipo = "todos" | "oficinas" | "mecanicos";

const FILTROS_TIPO: { valor: FiltroTipo; rotulo: string }[] = [
  { valor: "todos", rotulo: "Todos" },
  { valor: "oficinas", rotulo: "Oficinas" },
  { valor: "mecanicos", rotulo: "Mecânicos" },
];

type Resultado = Prestador & { distancia: number | null };

export default function Busca() {
  const { cores: CORES } = useTema();
  const styles = useEstilos(criarEstilos);
  const router = useRouter();

  const [prestadores, setPrestadores] = useState<Prestador[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [local, setLocal] = useState<Coordenadas | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [atualizando, setAtualizando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const [busca, setBusca] = useState("");
  const [tipo, setTipo] = useState<FiltroTipo>("todos");
  const [categoriaId, setCategoriaId] = useState<number | null>(null);
  const [soDisponiveis, setSoDisponiveis] = useState(false);

  // Buscas recentes (ficam no aparelho; dá para desligar em Segurança e privacidade).
  const { usuario } = useUsuario();
  const [historico, setHistorico] = useState<string[]>([]);
  const usuarioId = usuario?.id;
  useFocusEffect(
    useCallback(() => {
      if (usuarioId) lerHistoricoBusca(usuarioId).then(setHistorico);
    }, [usuarioId]),
  );

  async function guardarBusca() {
    if (!usuarioId || busca.trim().length < 2) return;
    await registrarBusca(usuarioId, busca);
    setHistorico(await lerHistoricoBusca(usuarioId));
  }

  async function apagarHistorico() {
    if (!usuarioId) return;
    await limparHistoricoBusca(usuarioId);
    setHistorico([]);
  }

  const carregar = useCallback(async (puxou = false) => {
    try {
      if (puxou) setAtualizando(true);
      else setCarregando(true);
      setErro(null);
      const [lista, cats] = await Promise.all([listarPrestadores(), listarCategorias()]);
      setPrestadores(lista);
      setCategorias(cats);
    } catch (e) {
      setErro(e instanceof ApiError ? e.message : "Não foi possível carregar os prestadores.");
    } finally {
      setCarregando(false);
      setAtualizando(false);
    }
  }, []);

  useEffect(() => {
    carregar();
    localizacaoOpcional().then(setLocal);
  }, [carregar]);

  const resultados = useMemo<Resultado[]>(() => {
    const termo = busca.trim().toLowerCase();
    return prestadores
      .filter((p) => (tipo === "todos" ? true : tipo === "oficinas" ? ehOficina(p) : !ehOficina(p)))
      .filter((p) => !soDisponiveis || p.disponivel)
      .filter((p) => !categoriaId || p.servicos?.some((s) => s.categoria_id === categoriaId))
      .filter((p) => {
        if (!termo) return true;
        const textos = [
          nomeDoPrestador(p),
          p.descricao_empresa ?? "",
          ...(p.servicos ?? []).map((s) => s.categoria_nome ?? ""),
        ];
        return textos.some((t) => t.toLowerCase().includes(termo));
      })
      .map((p) => ({ ...p, distancia: local ? distanciaKm(local, p) : null }))
      // Disponíveis primeiro, depois os mais perto, depois por nome.
      .sort((a, b) => {
        if (a.disponivel !== b.disponivel) return a.disponivel ? -1 : 1;
        if (a.distancia !== null && b.distancia !== null) return a.distancia - b.distancia;
        return nomeDoPrestador(a).localeCompare(nomeDoPrestador(b));
      });
  }, [prestadores, busca, tipo, categoriaId, soDisponiveis, local]);

  const filtrosAtivos = tipo !== "todos" || categoriaId !== null || soDisponiveis || busca !== "";

  function limparFiltros() {
    setBusca("");
    setTipo("todos");
    setCategoriaId(null);
    setSoDisponiveis(false);
  }

  function abrir(prestador: Prestador) {
    guardarBusca();
    router.push({ pathname: "/prestador/[id]", params: { id: String(prestador.id) } });
  }

  const cabecalho = (
    <View>
      <Text style={styles.titulo}>Buscar</Text>
      <Text style={styles.subtitulo}>
        Oficinas e mecânicos, os serviços que fazem e quanto cobram.
      </Text>

      <View style={styles.buscaCaixa}>
        <MaterialCommunityIcons name="magnify" size={20} color={CORES.textoSuave} />
        <TextInput
          style={styles.buscaInput}
          placeholder="Nome, serviço ou especialidade"
          placeholderTextColor={CORES.textoSuave}
          value={busca}
          onChangeText={setBusca}
          autoCapitalize="none"
          returnKeyType="search"
          onSubmitEditing={guardarBusca}
          accessibilityLabel="Buscar prestador"
        />
        {busca.length > 0 && (
          <Pressable onPress={() => setBusca("")} hitSlop={10} accessibilityLabel="Limpar busca">
            <MaterialCommunityIcons name="close-circle" size={18} color={CORES.textoSuave} />
          </Pressable>
        )}
      </View>

      {busca === "" && historico.length > 0 && (
        <View style={styles.historico}>
          <View style={styles.historicoTopo}>
            <Text style={styles.historicoTitulo}>Buscas recentes</Text>
            <Pressable onPress={apagarHistorico} hitSlop={8} accessibilityRole="button">
              <Text style={styles.historicoLimpar}>Limpar</Text>
            </Pressable>
          </View>
          <View style={styles.historicoItens}>
            {historico.map((termo) => (
              <Pressable
                key={termo}
                style={styles.historicoItem}
                onPress={() => setBusca(termo)}
                accessibilityRole="button"
                accessibilityLabel={`Buscar ${termo} de novo`}
              >
                <MaterialCommunityIcons name="history" size={14} color={CORES.textoSuave} />
                <Text style={styles.historicoTexto}>{termo}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}

      {/* Tipo de prestador */}
      <View style={styles.segmento} accessibilityRole="tablist">
        {FILTROS_TIPO.map((f) => {
          const ativo = tipo === f.valor;
          return (
            <Pressable
              key={f.valor}
              style={[styles.segmentoItem, ativo && styles.segmentoAtivo]}
              onPress={() => setTipo(f.valor)}
              accessibilityRole="tab"
              accessibilityState={{ selected: ativo }}
            >
              <Text style={[styles.segmentoTexto, ativo && styles.segmentoTextoAtivo]}>
                {f.rotulo}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Serviços */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}
        style={styles.chipsScroll}
      >
        <Chip
          rotulo="Todos os serviços"
          icone="view-grid-outline"
          ativo={categoriaId === null}
          onPress={() => setCategoriaId(null)}
          styles={styles}
          cores={CORES}
        />
        {categorias.map((c) => (
          <Chip
            key={c.id}
            rotulo={c.nome}
            icone={iconeDaCategoria(c.nome)}
            ativo={categoriaId === c.id}
            onPress={() => setCategoriaId(categoriaId === c.id ? null : c.id)}
            styles={styles}
            cores={CORES}
          />
        ))}
      </ScrollView>

      <View style={styles.linhaResumo}>
        <Text style={styles.resumo}>
          {carregando
            ? "Carregando..."
            : `${resultados.length} ${resultados.length === 1 ? "resultado" : "resultados"}`}
        </Text>
        <Pressable
          style={[styles.toggle, soDisponiveis && styles.toggleAtivo]}
          onPress={() => setSoDisponiveis((v) => !v)}
          accessibilityRole="switch"
          accessibilityState={{ checked: soDisponiveis }}
        >
          <View style={[styles.ponto, { backgroundColor: CORES.sucesso }]} />
          <Text style={[styles.toggleTexto, soDisponiveis && styles.toggleTextoAtivo]}>
            Disponíveis agora
          </Text>
        </Pressable>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.tela} edges={["top", "left", "right"]}>
      <FlatList
        data={carregando || erro ? [] : resultados}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.lista}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={cabecalho}
        refreshControl={
          <RefreshControl
            refreshing={atualizando}
            onRefresh={() => carregar(true)}
            tintColor={CORES.destaque}
          />
        }
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        renderItem={({ item }) => (
          <CartaoPrestador prestador={item} onPress={() => abrir(item)} styles={styles} cores={CORES} />
        )}
        ListEmptyComponent={
          carregando ? (
            <ActivityIndicator size="large" color={CORES.destaque} style={styles.carregando} />
          ) : erro ? (
            <View style={styles.estado}>
              <MaterialCommunityIcons name="wifi-off" size={28} color={CORES.textoSuave} />
              <Text style={styles.estadoTexto}>{erro}</Text>
              <Pressable style={styles.botao} onPress={() => carregar()}>
                <Text style={styles.botaoTexto}>Tentar novamente</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.estado}>
              <MaterialCommunityIcons name="store-search-outline" size={32} color={CORES.textoSuave} />
              <Text style={styles.estadoTitulo}>Nenhum prestador encontrado</Text>
              <Text style={styles.estadoTexto}>
                Tente outro serviço ou tire alguns filtros.
              </Text>
              {filtrosAtivos && (
                <Pressable style={styles.botaoSecundario} onPress={limparFiltros}>
                  <Text style={styles.botaoSecundarioTexto}>Limpar filtros</Text>
                </Pressable>
              )}
            </View>
          )
        }
      />
    </SafeAreaView>
  );
}

type Estilos = ReturnType<typeof criarEstilos>;

function Chip({
  rotulo,
  icone,
  ativo,
  onPress,
  styles,
  cores,
}: {
  rotulo: string;
  icone: keyof typeof MaterialCommunityIcons.glyphMap;
  ativo: boolean;
  onPress: () => void;
  styles: Estilos;
  cores: Cores;
}) {
  return (
    <Pressable
      style={[styles.chip, ativo && styles.chipAtivo]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: ativo }}
    >
      <MaterialCommunityIcons
        name={icone}
        size={16}
        color={ativo ? cores.sobrePrimaria : cores.destaque}
      />
      <Text style={[styles.chipTexto, ativo && styles.chipTextoAtivo]}>{rotulo}</Text>
    </Pressable>
  );
}

function CartaoPrestador({
  prestador,
  onPress,
  styles,
  cores,
}: {
  prestador: Resultado;
  onPress: () => void;
  styles: Estilos;
  cores: Cores;
}) {
  const servicos = prestador.servicos ?? [];
  const visiveis = servicos.slice(0, 3);
  const restantes = servicos.length - visiveis.length;
  const menorPreco = servicos.length
    ? Math.min(...servicos.map((s) => Number(s.preco_base)).filter(Number.isFinite))
    : null;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.cartao, pressed && styles.cartaoPressionado]}
      accessibilityRole="button"
      accessibilityLabel={`${nomeDoPrestador(prestador)}, ${rotuloTipo(prestador)}, ${
        prestador.disponivel ? "disponível" : "indisponível"
      }`}
    >
      <View style={styles.cartaoTopo}>
        <AvatarPrestador prestador={prestador} tamanho={52} cores={cores} />
        <View style={styles.cartaoTitulos}>
          <Text style={styles.cartaoNome} numberOfLines={1}>
            {nomeDoPrestador(prestador)}
          </Text>
          <View style={styles.linhaSelos}>
            <View style={styles.selo}>
              <Text style={styles.seloTexto}>{rotuloTipo(prestador)}</Text>
            </View>
            <View style={styles.status}>
              <View
                style={[
                  styles.ponto,
                  { backgroundColor: prestador.disponivel ? cores.sucesso : cores.textoSuave },
                ]}
              />
              <Text style={[styles.statusTexto, prestador.disponivel && { color: cores.sucesso }]}>
                {prestador.disponivel ? "Disponível" : "Indisponível"}
              </Text>
            </View>
          </View>
        </View>
        <MaterialCommunityIcons name="chevron-right" size={22} color={cores.textoSuave} />
      </View>

      {prestador.descricao_empresa ? (
        <Text style={styles.descricao} numberOfLines={2}>
          {prestador.descricao_empresa}
        </Text>
      ) : null}

      {visiveis.length > 0 && (
        <View style={styles.servicos}>
          {visiveis.map((s) => (
            <View key={s.id} style={styles.servico}>
              <MaterialCommunityIcons
                name={iconeDaCategoria(s.categoria_nome)}
                size={14}
                color={cores.destaque}
              />
              <Text style={styles.servicoTexto}>{s.categoria_nome}</Text>
            </View>
          ))}
          {restantes > 0 && (
            <View style={styles.servico}>
              <Text style={styles.servicoTexto}>+{restantes}</Text>
            </View>
          )}
        </View>
      )}

      <View style={styles.rodape}>
        <View style={styles.rodapeItem}>
          <MaterialCommunityIcons name="map-marker-outline" size={16} color={cores.textoSuave} />
          <Text style={styles.rodapeTexto}>
            {prestador.distancia !== null
              ? `${formatarDistancia(prestador.distancia)} de você`
              : `Atende até ${prestador.raio_atendimento_km} km`}
          </Text>
        </View>
        {menorPreco !== null && Number.isFinite(menorPreco) && (
          <Text style={styles.preco}>
            a partir de <Text style={styles.precoValor}>{formatarPreco(menorPreco)}</Text>
          </Text>
        )}
      </View>
    </Pressable>
  );
}

const criarEstilos = (CORES: Cores) =>
  StyleSheet.create({
    tela: { flex: 1, backgroundColor: "transparent" },
    lista: {
      width: "100%",
      maxWidth: 520,
      alignSelf: "center",
      paddingHorizontal: 20,
      paddingTop: 20,
      paddingBottom: 32,
    },

    titulo: {
      fontSize: 28,
      fontWeight: "800",
      color: CORES.texto,
      letterSpacing: -0.5,
    },
    subtitulo: {
      fontSize: 14,
      color: CORES.textoSuave,
      lineHeight: 20,
      marginTop: 6,
      marginBottom: 20,
    },

    buscaCaixa: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      backgroundColor: CORES.cartao,
      borderWidth: 1,
      borderColor: CORES.borda,
      borderRadius: 12,
      paddingHorizontal: 14,
      height: 48,
      marginBottom: 14,
    },
    buscaInput: { flex: 1, fontSize: 15, color: CORES.texto },

    historico: { marginTop: -4, marginBottom: 14 },
    historicoTopo: { flexDirection: "row", justifyContent: "space-between", marginBottom: 8 },
    historicoTitulo: { fontSize: 13, fontWeight: "600", color: CORES.textoSuave },
    historicoLimpar: { fontSize: 13, fontWeight: "700", color: CORES.destaque },
    historicoItens: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    historicoItem: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      paddingHorizontal: 10,
      height: 30,
      borderRadius: 15,
      backgroundColor: CORES.superficie,
    },
    historicoTexto: { fontSize: 13, color: CORES.texto },
    segmento: {
      flexDirection: "row",
      backgroundColor: CORES.superficie,
      borderRadius: 12,
      padding: 4,
      marginBottom: 14,
    },
    segmentoItem: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 9,
      borderRadius: 9,
    },
    segmentoAtivo: {
      backgroundColor: CORES.cartao,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.08,
      shadowRadius: 3,
      elevation: 1,
    },
    segmentoTexto: { fontSize: 14, fontWeight: "600", color: CORES.textoSuave },
    segmentoTextoAtivo: { color: CORES.texto },

    chipsScroll: { marginHorizontal: -20, marginBottom: 16 },
    chips: { paddingHorizontal: 20, gap: 8 },
    chip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: 12,
      height: 36,
      borderRadius: 18,
      backgroundColor: CORES.cartao,
      borderWidth: 1,
      borderColor: CORES.borda,
    },
    chipAtivo: { backgroundColor: CORES.primaria, borderColor: CORES.primaria },
    chipTexto: { fontSize: 13, fontWeight: "600", color: CORES.texto },
    chipTextoAtivo: { color: CORES.sobrePrimaria },

    linhaResumo: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 12,
    },
    resumo: {
      fontSize: 13,
      fontWeight: "700",
      color: CORES.textoSuave,
      textTransform: "uppercase",
      letterSpacing: 0.8,
    },
    toggle: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: 12,
      height: 32,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: CORES.borda,
      backgroundColor: CORES.cartao,
    },
    toggleAtivo: { borderColor: CORES.sucesso, backgroundColor: CORES.sucessoSuave },
    toggleTexto: { fontSize: 13, fontWeight: "600", color: CORES.textoSuave },
    toggleTextoAtivo: { color: CORES.sucesso },
    ponto: { width: 8, height: 8, borderRadius: 4 },

    cartao: {
      backgroundColor: CORES.cartao,
      borderWidth: 1,
      borderColor: CORES.borda,
      borderRadius: 16,
      padding: 16,
      gap: 12,
    },
    cartaoPressionado: { opacity: 0.85 },
    cartaoTopo: { flexDirection: "row", alignItems: "center", gap: 12 },
    cartaoTitulos: { flex: 1, gap: 6 },
    cartaoNome: { fontSize: 16, fontWeight: "700", color: CORES.texto },
    linhaSelos: { flexDirection: "row", alignItems: "center", gap: 10, flexWrap: "wrap" },
    selo: {
      backgroundColor: CORES.superficie,
      borderRadius: 6,
      paddingHorizontal: 8,
      paddingVertical: 3,
    },
    seloTexto: { fontSize: 12, fontWeight: "600", color: CORES.texto },
    status: { flexDirection: "row", alignItems: "center", gap: 5 },
    statusTexto: { fontSize: 12, fontWeight: "600", color: CORES.textoSuave },

    descricao: { fontSize: 14, color: CORES.textoSuave, lineHeight: 20 },

    servicos: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
    servico: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      backgroundColor: CORES.destaqueSuave,
      borderRadius: 8,
      paddingHorizontal: 8,
      paddingVertical: 4,
    },
    servicoTexto: { fontSize: 12, fontWeight: "600", color: CORES.texto },

    rodape: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      borderTopWidth: 1,
      borderTopColor: CORES.borda,
      paddingTop: 12,
    },
    rodapeItem: { flexDirection: "row", alignItems: "center", gap: 4 },
    rodapeTexto: { fontSize: 13, color: CORES.textoSuave },
    preco: { fontSize: 13, color: CORES.textoSuave },
    precoValor: { fontWeight: "700", color: CORES.texto },

    carregando: { marginTop: 32 },
    estado: {
      backgroundColor: CORES.cartao,
      borderColor: CORES.borda,
      borderWidth: 1,
      borderRadius: 16,
      padding: 24,
      alignItems: "center",
      gap: 8,
    },
    estadoTitulo: { fontSize: 16, fontWeight: "700", color: CORES.texto, marginTop: 4 },
    estadoTexto: { fontSize: 14, color: CORES.textoSuave, textAlign: "center", lineHeight: 20 },
    botao: {
      marginTop: 8,
      backgroundColor: CORES.primaria,
      borderRadius: 10,
      paddingVertical: 10,
      paddingHorizontal: 22,
    },
    botaoTexto: { color: CORES.sobrePrimaria, fontWeight: "700", fontSize: 14 },
    botaoSecundario: {
      marginTop: 8,
      borderWidth: 1,
      borderColor: CORES.borda,
      borderRadius: 10,
      paddingVertical: 10,
      paddingHorizontal: 22,
    },
    botaoSecundarioTexto: { color: CORES.texto, fontWeight: "700", fontSize: 14 },
  });
