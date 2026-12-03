import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import AvatarPrestador from "../../components/AvatarPrestador";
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
import { ApiError, listarPrestadores, Prestador, ServicoOferecido } from "../../src/services/api";
import { Cores, useEstilos, useTema } from "../../src/tema";

export default function DetalhePrestador() {
  const { cores: CORES } = useTema();
  const styles = useEstilos(criarEstilos);
  const router = useRouter();
  // previa=1: o próprio prestador vendo o perfil como o cliente vê
  // (vem da aba Serviços); some com os botões de solicitar.
  const { id, previa } = useLocalSearchParams<{ id: string; previa?: string }>();
  const ehPrevia = previa === "1";

  const [prestador, setPrestador] = useState<Prestador | null>(null);
  const [local, setLocal] = useState<Coordenadas | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  // A API ainda não tem GET /prestadores/:id; buscamos a lista (já vem
  // com os serviços) e pegamos o prestador pelo id.
  const carregar = useCallback(async () => {
    try {
      setCarregando(true);
      setErro(null);
      const lista = await listarPrestadores();
      const encontrado = lista.find((p) => String(p.id) === String(id)) ?? null;
      setPrestador(encontrado);
      if (!encontrado) setErro("Prestador não encontrado.");
    } catch (e) {
      setErro(e instanceof ApiError ? e.message : "Não foi possível carregar o prestador.");
    } finally {
      setCarregando(false);
    }
  }, [id]);

  useEffect(() => {
    carregar();
    localizacaoOpcional().then(setLocal);
  }, [carregar]);

  function voltar() {
    if (router.canGoBack()) router.back();
    else router.replace("/busca");
  }

  function solicitar(servico: ServicoOferecido) {
    if (!prestador) return;
    router.push({
      pathname: "/solicitar-assistencia",
      params: {
        categoriaId: String(servico.categoria_id),
        categoriaNome: servico.categoria_nome ?? "",
        prestadorId: String(prestador.id),
      },
    });
  }

  const distancia = prestador && local ? distanciaKm(local, prestador) : null;

  return (
    <SafeAreaView style={styles.tela}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.conteudo}>
          <Pressable
            onPress={voltar}
            style={styles.voltar}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Voltar"
          >
            <MaterialCommunityIcons name="arrow-left" size={22} color={CORES.texto} />
            <Text style={styles.voltarTexto}>Voltar</Text>
          </Pressable>

          {carregando ? (
            <ActivityIndicator size="large" color={CORES.destaque} style={styles.carregando} />
          ) : erro || !prestador ? (
            <View style={styles.estado}>
              <MaterialCommunityIcons name="alert-circle-outline" size={28} color={CORES.erro} />
              <Text style={styles.estadoTexto}>{erro}</Text>
              <Pressable style={styles.botao} onPress={carregar}>
                <Text style={styles.botaoTexto}>Tentar novamente</Text>
              </Pressable>
            </View>
          ) : (
            <>
              {ehPrevia && (
                <View style={styles.previa}>
                  <MaterialCommunityIcons name="eye-outline" size={18} color={CORES.destaque} />
                  <Text style={styles.previaTexto}>
                    Prévia: é assim que os clientes veem o seu perfil na busca.
                  </Text>
                </View>
              )}

              {/* Identificação */}
              <View style={styles.hero}>
                <AvatarPrestador prestador={prestador} tamanho={84} cores={CORES} />
                <Text style={styles.nome}>{nomeDoPrestador(prestador)}</Text>
                <View style={styles.linhaSelos}>
                  <View style={styles.selo}>
                    <MaterialCommunityIcons
                      name={ehOficina(prestador) ? "garage-variant" : "account-wrench"}
                      size={14}
                      color={CORES.texto}
                    />
                    <Text style={styles.seloTexto}>{rotuloTipo(prestador)}</Text>
                  </View>
                  <View
                    style={[
                      styles.selo,
                      { backgroundColor: prestador.disponivel ? CORES.sucessoSuave : CORES.superficie },
                    ]}
                  >
                    <View
                      style={[
                        styles.ponto,
                        { backgroundColor: prestador.disponivel ? CORES.sucesso : CORES.textoSuave },
                      ]}
                    />
                    <Text
                      style={[
                        styles.seloTexto,
                        { color: prestador.disponivel ? CORES.sucesso : CORES.textoSuave },
                      ]}
                    >
                      {prestador.disponivel ? "Disponível agora" : "Indisponível no momento"}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Números rápidos */}
              <View style={styles.infos}>
                <Info
                  icone="map-marker-distance"
                  valor={distancia !== null ? formatarDistancia(distancia) : "—"}
                  rotulo="de você"
                  styles={styles}
                  cores={CORES}
                />
                <Info
                  icone="radius-outline"
                  valor={`${prestador.raio_atendimento_km} km`}
                  rotulo="raio de atendimento"
                  styles={styles}
                  cores={CORES}
                />
                <Info
                  icone="wrench-outline"
                  valor={String(prestador.servicos?.length ?? 0)}
                  rotulo={(prestador.servicos?.length ?? 0) === 1 ? "serviço" : "serviços"}
                  styles={styles}
                  cores={CORES}
                />
              </View>

              {prestador.descricao_empresa ? (
                <>
                  <Text style={styles.secao}>Sobre</Text>
                  <View style={styles.cartao}>
                    <Text style={styles.sobre}>{prestador.descricao_empresa}</Text>
                  </View>
                </>
              ) : null}

              <Text style={styles.secao}>Serviços e preços</Text>
              {!prestador.disponivel && !ehPrevia && (
                <View style={styles.aviso}>
                  <MaterialCommunityIcons name="clock-outline" size={18} color={CORES.atencao} />
                  <Text style={styles.avisoTexto}>
                    Este prestador não está atendendo agora. Você pode ver os serviços,
                    mas só dá para solicitar quando ele ficar disponível.
                  </Text>
                </View>
              )}

              {(prestador.servicos ?? []).length === 0 ? (
                <View style={styles.cartao}>
                  <Text style={styles.sobre}>Nenhum serviço cadastrado ainda.</Text>
                </View>
              ) : (
                <View style={styles.listaServicos}>
                  {(prestador.servicos ?? []).map((s) => (
                    <View key={s.id} style={styles.servico}>
                      <View style={styles.servicoIcone}>
                        <MaterialCommunityIcons
                          name={iconeDaCategoria(s.categoria_nome)}
                          size={22}
                          color={CORES.destaque}
                        />
                      </View>
                      <View style={styles.servicoTextos}>
                        <Text style={styles.servicoNome}>{s.categoria_nome}</Text>
                        <Text style={styles.servicoPreco}>
                          a partir de {formatarPreco(s.preco_base)}
                        </Text>
                      </View>
                      {!ehPrevia && (
                      <Pressable
                        style={({ pressed }) => [
                          styles.botaoSolicitar,
                          !prestador.disponivel && styles.botaoSolicitarDesativado,
                          pressed && prestador.disponivel && { opacity: 0.85 },
                        ]}
                        disabled={!prestador.disponivel}
                        onPress={() => solicitar(s)}
                        accessibilityRole="button"
                        accessibilityLabel={`Solicitar ${s.categoria_nome}`}
                        accessibilityState={{ disabled: !prestador.disponivel }}
                      >
                        <Text
                          style={[
                            styles.botaoSolicitarTexto,
                            !prestador.disponivel && styles.botaoSolicitarTextoDesativado,
                          ]}
                        >
                          Solicitar
                        </Text>
                      </Pressable>
                      )}
                    </View>
                  ))}
                </View>
              )}

              <Text style={styles.rodape}>
                O valor final é confirmado pelo prestador no atendimento.
              </Text>
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Info({
  icone,
  valor,
  rotulo,
  styles,
  cores,
}: {
  icone: keyof typeof MaterialCommunityIcons.glyphMap;
  valor: string;
  rotulo: string;
  styles: ReturnType<typeof criarEstilos>;
  cores: Cores;
}) {
  return (
    <View style={styles.info}>
      <MaterialCommunityIcons name={icone} size={20} color={cores.destaque} />
      <Text style={styles.infoValor}>{valor}</Text>
      <Text style={styles.infoRotulo}>{rotulo}</Text>
    </View>
  );
}

const criarEstilos = (CORES: Cores) =>
  StyleSheet.create({
    tela: { flex: 1, backgroundColor: "transparent" },
    scroll: { alignItems: "center", paddingVertical: 16 },
    conteudo: { width: "100%", maxWidth: 520, paddingHorizontal: 20 },

    voltar: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", marginBottom: 16 },
    voltarTexto: { color: CORES.texto, fontWeight: "600", fontSize: 15 },
    carregando: { marginTop: 40 },

    hero: { alignItems: "center", gap: 10, marginBottom: 20 },
    nome: {
      fontSize: 24,
      fontWeight: "800",
      color: CORES.texto,
      textAlign: "center",
      letterSpacing: -0.3,
    },
    linhaSelos: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 8 },
    selo: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      backgroundColor: CORES.superficie,
      borderRadius: 8,
      paddingHorizontal: 10,
      paddingVertical: 5,
    },
    seloTexto: { fontSize: 13, fontWeight: "600", color: CORES.texto },
    ponto: { width: 8, height: 8, borderRadius: 4 },

    infos: { flexDirection: "row", gap: 10, marginBottom: 8 },
    info: {
      flex: 1,
      alignItems: "center",
      gap: 2,
      backgroundColor: CORES.cartao,
      borderWidth: 1,
      borderColor: CORES.borda,
      borderRadius: 14,
      paddingVertical: 14,
      paddingHorizontal: 6,
    },
    infoValor: { fontSize: 17, fontWeight: "800", color: CORES.texto, marginTop: 4 },
    infoRotulo: { fontSize: 12, color: CORES.textoSuave, textAlign: "center" },

    secao: {
      fontSize: 13,
      fontWeight: "700",
      color: CORES.textoSuave,
      textTransform: "uppercase",
      letterSpacing: 0.8,
      marginTop: 20,
      marginBottom: 10,
    },
    cartao: {
      backgroundColor: CORES.cartao,
      borderWidth: 1,
      borderColor: CORES.borda,
      borderRadius: 14,
      padding: 16,
    },
    sobre: { fontSize: 15, color: CORES.texto, lineHeight: 22 },

    aviso: {
      flexDirection: "row",
      gap: 10,
      backgroundColor: CORES.atencaoSuave,
      borderRadius: 12,
      padding: 12,
      marginBottom: 10,
    },
    avisoTexto: { flex: 1, fontSize: 13, color: CORES.texto, lineHeight: 19 },

    listaServicos: { gap: 10 },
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
    servicoPreco: { fontSize: 13, color: CORES.textoSuave, marginTop: 2 },
    botaoSolicitar: {
      backgroundColor: CORES.primaria,
      borderRadius: 10,
      paddingHorizontal: 14,
      height: 40,
      alignItems: "center",
      justifyContent: "center",
    },
    // Desativado: fundo neutro + texto suave (e não a cor da marca
    // desbotada), para ficar claro que não dá para tocar.
    botaoSolicitarDesativado: { backgroundColor: CORES.superficie },
    botaoSolicitarTexto: { color: CORES.sobrePrimaria, fontWeight: "700", fontSize: 14 },
    botaoSolicitarTextoDesativado: { color: CORES.textoSuave },

    previa: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      backgroundColor: CORES.destaqueSuave,
      borderRadius: 12,
      padding: 12,
      marginBottom: 16,
    },
    previaTexto: { flex: 1, fontSize: 13, color: CORES.texto, lineHeight: 18 },
    rodape: {
      fontSize: 12,
      color: CORES.textoSuave,
      textAlign: "center",
      marginTop: 16,
      marginBottom: 8,
    },

    estado: {
      backgroundColor: CORES.cartao,
      borderColor: CORES.borda,
      borderWidth: 1,
      borderRadius: 16,
      padding: 24,
      alignItems: "center",
      gap: 8,
    },
    estadoTexto: { fontSize: 14, color: CORES.textoSuave, textAlign: "center" },
    botao: {
      marginTop: 8,
      backgroundColor: CORES.primaria,
      borderRadius: 10,
      paddingVertical: 10,
      paddingHorizontal: 22,
    },
    botaoTexto: { color: CORES.sobrePrimaria, fontWeight: "700", fontSize: 14 },
  });
