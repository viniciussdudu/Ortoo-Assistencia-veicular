import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { ReactNode, useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { CabecalhoTela } from "../components/MenuMech";
import { lerPesquisa, marcarPesquisaRespondida } from "../src/dados-locais";
import { ApiError, enviarMensagemSuporte } from "../src/services/api";
import { Cores, useEstilos, useTema } from "../src/tema";
import { useUsuario } from "../src/useUsuario";

const FACILIDADE = ["Muito fácil", "Fácil", "Mais ou menos", "Difícil", "Muito difícil"];

const MAIS_USA_CLIENTE = ["Pedir assistência", "Buscar oficinas e mecânicos", "Meu veículo", "Chat com o prestador", "Suporte"];
const MAIS_USA_PRESTADOR = ["Receber chamados", "Cadastrar serviços", "Chat com o cliente", "Perfil", "Suporte"];

const MELHORAR = [
  "Velocidade do app",
  "Visual e organização",
  "Achar prestador mais rápido",
  "Clareza nos preços",
  "Pagamento",
  "Notificações",
  "Mapa e localização",
  "Cadastro e login",
];

const NOVAS_FUNCOES_CLIENTE = [
  "Agendar manutenção",
  "Avaliar o prestador",
  "Pagar com Pix",
  "Acompanhar o prestador no mapa",
  "Lembrete de revisão",
  "Cupons e descontos",
];
const NOVAS_FUNCOES_PRESTADOR = [
  "Agenda de serviços",
  "Avaliações dos clientes",
  "Receber com Pix",
  "Rota até o cliente",
  "Relatório de ganhos",
  "Fotos dos serviços",
];

// Pesquisa de melhorias do app. As respostas vão para o suporte como
// mensagem (sem tabela nova na API) e o app lembra que você já respondeu.
export default function Pesquisa() {
  const { cores: CORES } = useTema();
  const styles = useEstilos(criarEstilos);
  const router = useRouter();
  const { usuario } = useUsuario();
  const prestador = usuario ? usuario.tipo_usuario !== "CLIENTE" : false;

  const [jaRespondida, setJaRespondida] = useState<string | null>(null);
  const [nota, setNota] = useState(0);
  const [facilidade, setFacilidade] = useState<string | null>(null);
  const [maisUsa, setMaisUsa] = useState<string[]>([]);
  const [melhorar, setMelhorar] = useState<string[]>([]);
  const [novas, setNovas] = useState<string[]>([]);
  const [recomenda, setRecomenda] = useState<number | null>(null);
  const [comentario, setComentario] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const [enviada, setEnviada] = useState(false);

  useEffect(() => {
    if (usuario) lerPesquisa(usuario.id).then((r) => setJaRespondida(r?.respondidaEm ?? null));
  }, [usuario]);

  const alternar = (lista: string[], setLista: (l: string[]) => void, item: string) =>
    setLista(lista.includes(item) ? lista.filter((i) => i !== item) : [...lista, item]);

  const pronta = nota > 0 && !!facilidade && recomenda !== null;

  async function enviar() {
    if (!usuario || !pronta) return;
    setEnviando(true);
    setErro("");
    const linhas = [
      "PESQUISA DE MELHORIAS DO APP",
      `Perfil: ${prestador ? "prestador" : "cliente"}`,
      `Nota geral: ${nota}/5`,
      `${prestador ? "Receber chamados" : "Pedir ajuda"} é: ${facilidade}`,
      `Mais usa: ${maisUsa.join(", ") || "-"}`,
      `Melhorar: ${melhorar.join(", ") || "-"}`,
      `Quer no app: ${novas.join(", ") || "-"}`,
      `Recomendaria (0 a 10): ${recomenda}`,
      `Comentário: ${comentario.trim() || "-"}`,
    ];
    try {
      await enviarMensagemSuporte(linhas.join("\n"));
      await marcarPesquisaRespondida(usuario.id);
      setEnviada(true);
    } catch (e) {
      setErro(e instanceof ApiError ? e.message : "Não foi possível enviar agora. Tente de novo.");
    } finally {
      setEnviando(false);
    }
  }

  if (enviada) {
    return (
      <SafeAreaView style={styles.tela}>
        <View style={styles.obrigado}>
          <View style={styles.obrigadoIcone}>
            <MaterialCommunityIcons name="heart-outline" size={40} color={CORES.destaque} />
          </View>
          <Text style={styles.obrigadoTitulo}>Valeu pela ajuda!</Text>
          <Text style={styles.obrigadoTexto}>
            Suas respostas chegaram para a equipe do Mech e vão orientar as próximas melhorias.
          </Text>
          <Pressable style={styles.botao} onPress={() => router.back()} accessibilityRole="button">
            <Text style={styles.botaoTexto}>Voltar ao perfil</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.tela}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.conteudo}>
            <CabecalhoTela
              titulo="Ajude a melhorar o Mech"
              subtitulo="São 7 perguntas rápidas. As marcadas com * são obrigatórias."
            />

            {!usuario ? (
              <ActivityIndicator size="large" color={CORES.destaque} style={{ marginTop: 32 }} />
            ) : (
              <>
                {jaRespondida ? (
                  <View style={styles.aviso}>
                    <MaterialCommunityIcons name="check-circle-outline" size={18} color={CORES.sucesso} />
                    <Text style={styles.avisoTexto}>
                      Você já respondeu em {new Date(jaRespondida).toLocaleDateString("pt-BR")}. Pode responder de novo se
                      mudou de opinião.
                    </Text>
                  </View>
                ) : null}

                <Pergunta numero={1} titulo="Que nota você dá para o app? *" styles={styles}>
                  <View style={styles.estrelas} accessibilityRole="radiogroup">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Pressable
                        key={n}
                        onPress={() => setNota(n)}
                        hitSlop={4}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: nota === n }}
                        accessibilityLabel={`${n} ${n === 1 ? "estrela" : "estrelas"}`}
                      >
                        <MaterialCommunityIcons
                          name={n <= nota ? "star" : "star-outline"}
                          size={40}
                          color={n <= nota ? CORES.atencao : CORES.textoSuave}
                        />
                      </Pressable>
                    ))}
                  </View>
                  <Text style={styles.legenda}>
                    {["Toque nas estrelas", "Ruim", "Pode melhorar", "Bom", "Muito bom", "Excelente"][nota]}
                  </Text>
                </Pergunta>

                <Pergunta
                  numero={2}
                  titulo={prestador ? "Receber e atender chamados pelo app é: *" : "Pedir ajuda pelo app é: *"}
                  styles={styles}
                >
                  <View style={styles.opcoes} accessibilityRole="radiogroup">
                    {FACILIDADE.map((f) => (
                      <Opcao key={f} rotulo={f} marcada={facilidade === f} tipo="radio" onPress={() => setFacilidade(f)} styles={styles} cores={CORES} />
                    ))}
                  </View>
                </Pergunta>

                <Pergunta numero={3} titulo="O que você mais usa?" dica="Marque quantas quiser" styles={styles}>
                  <View style={styles.chips}>
                    {(prestador ? MAIS_USA_PRESTADOR : MAIS_USA_CLIENTE).map((f) => (
                      <Chip key={f} rotulo={f} marcado={maisUsa.includes(f)} onPress={() => alternar(maisUsa, setMaisUsa, f)} styles={styles} cores={CORES} />
                    ))}
                  </View>
                </Pergunta>

                <Pergunta numero={4} titulo="O que devemos melhorar primeiro?" dica="Marque quantas quiser" styles={styles}>
                  <View style={styles.opcoes}>
                    {MELHORAR.map((f) => (
                      <Opcao key={f} rotulo={f} marcada={melhorar.includes(f)} tipo="checkbox" onPress={() => alternar(melhorar, setMelhorar, f)} styles={styles} cores={CORES} />
                    ))}
                  </View>
                </Pergunta>

                <Pergunta numero={5} titulo="O que você gostaria de ter no app?" dica="Marque quantas quiser" styles={styles}>
                  <View style={styles.chips}>
                    {(prestador ? NOVAS_FUNCOES_PRESTADOR : NOVAS_FUNCOES_CLIENTE).map((f) => (
                      <Chip key={f} rotulo={f} marcado={novas.includes(f)} onPress={() => alternar(novas, setNovas, f)} styles={styles} cores={CORES} />
                    ))}
                  </View>
                </Pergunta>

                <Pergunta numero={6} titulo="De 0 a 10, quanto você recomendaria o Mech a um amigo? *" styles={styles}>
                  {/* Duas linhas (0–5 e 6–10) com botões do mesmo tamanho,
                      grandes o bastante para o dedo. */}
                  <View style={styles.escala} accessibilityRole="radiogroup">
                    {[
                      [0, 1, 2, 3, 4, 5],
                      [6, 7, 8, 9, 10, -1],
                    ].map((linha, i) => (
                      <View key={i} style={styles.escalaLinha}>
                        {linha.map((n) =>
                          n < 0 ? (
                            <View key="vazio" style={styles.escalaVazio} />
                          ) : (
                            <Pressable
                              key={n}
                              onPress={() => setRecomenda(n)}
                              style={[styles.escalaItem, recomenda === n && styles.escalaItemAtivo]}
                              accessibilityRole="radio"
                              accessibilityState={{ checked: recomenda === n }}
                              accessibilityLabel={`Nota ${n}`}
                            >
                              <Text style={[styles.escalaTexto, recomenda === n && styles.escalaTextoAtivo]}>{n}</Text>
                            </Pressable>
                          ),
                        )}
                      </View>
                    ))}
                  </View>
                  <View style={styles.escalaLegenda}>
                    <Text style={styles.legendaPequena}>Nada provável</Text>
                    <Text style={styles.legendaPequena}>Muito provável</Text>
                  </View>
                </Pergunta>

                <Pergunta numero={7} titulo="Quer contar mais alguma coisa?" dica="Opcional" styles={styles}>
                  <TextInput
                    style={styles.comentario}
                    value={comentario}
                    onChangeText={setComentario}
                    placeholder="Sugestões, problemas que encontrou, elogios…"
                    placeholderTextColor={CORES.textoSuave}
                    multiline
                    maxLength={600}
                    textAlignVertical="top"
                    accessibilityLabel="Comentário"
                  />
                  <Text style={styles.contador}>{comentario.length}/600</Text>
                </Pergunta>

                {erro ? <Text style={styles.erro}>{erro}</Text> : null}

                <Pressable
                  style={({ pressed }) => [styles.botao, !pronta && styles.botaoDesativado, pressed && pronta && { opacity: 0.85 }]}
                  onPress={enviar}
                  disabled={!pronta || enviando}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: !pronta }}
                >
                  {enviando ? (
                    <ActivityIndicator color={CORES.sobrePrimaria} />
                  ) : (
                    <Text style={[styles.botaoTexto, !pronta && styles.botaoTextoDesativado]}>Enviar respostas</Text>
                  )}
                </Pressable>
                {!pronta ? <Text style={styles.falta}>Responda as perguntas 1, 2 e 6 para enviar.</Text> : null}
              </>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

type Estilos = ReturnType<typeof criarEstilos>;

function Pergunta({ numero, titulo, dica, children, styles }: { numero: number; titulo: string; dica?: string; children: ReactNode; styles: Estilos }) {
  return (
    <View style={styles.pergunta}>
      <View style={styles.perguntaTopo}>
        <View style={styles.perguntaNumero}>
          <Text style={styles.perguntaNumeroTexto}>{numero}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.perguntaTitulo}>{titulo}</Text>
          {dica ? <Text style={styles.perguntaDica}>{dica}</Text> : null}
        </View>
      </View>
      {children}
    </View>
  );
}

function Opcao({
  rotulo,
  marcada,
  tipo,
  onPress,
  styles,
  cores,
}: {
  rotulo: string;
  marcada: boolean;
  tipo: "radio" | "checkbox";
  onPress: () => void;
  styles: Estilos;
  cores: Cores;
}) {
  const icone =
    tipo === "radio"
      ? marcada
        ? "radiobox-marked"
        : "radiobox-blank"
      : marcada
        ? "checkbox-marked"
        : "checkbox-blank-outline";
  return (
    <Pressable
      onPress={onPress}
      style={[styles.opcao, marcada && styles.opcaoMarcada]}
      accessibilityRole={tipo}
      accessibilityState={{ checked: marcada }}
    >
      <MaterialCommunityIcons name={icone} size={22} color={marcada ? cores.destaque : cores.textoSuave} />
      <Text style={styles.opcaoTexto}>{rotulo}</Text>
    </Pressable>
  );
}

function Chip({ rotulo, marcado, onPress, styles, cores }: { rotulo: string; marcado: boolean; onPress: () => void; styles: Estilos; cores: Cores }) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.chip, marcado && styles.chipMarcado]}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: marcado }}
    >
      {marcado ? <MaterialCommunityIcons name="check" size={16} color={cores.sobrePrimaria} /> : null}
      <Text style={[styles.chipTexto, marcado && styles.chipTextoMarcado]}>{rotulo}</Text>
    </Pressable>
  );
}

const criarEstilos = (CORES: Cores) =>
  StyleSheet.create({
    tela: { flex: 1, backgroundColor: "transparent" },
    scroll: { alignItems: "center", paddingVertical: 16 },
    conteudo: { width: "100%", maxWidth: 520, paddingHorizontal: 20, paddingBottom: 24 },
    aviso: {
      flexDirection: "row",
      gap: 8,
      backgroundColor: CORES.sucessoSuave,
      borderRadius: 12,
      padding: 12,
      marginTop: 16,
    },
    avisoTexto: { flex: 1, color: CORES.texto, fontSize: 13, lineHeight: 18 },
    pergunta: {
      marginTop: 16,
      backgroundColor: CORES.cartao,
      borderWidth: 1,
      borderColor: CORES.borda,
      borderRadius: 16,
      padding: 16,
      gap: 14,
    },
    perguntaTopo: { flexDirection: "row", gap: 10 },
    perguntaNumero: {
      width: 26,
      height: 26,
      borderRadius: 13,
      backgroundColor: CORES.destaqueSuave,
      alignItems: "center",
      justifyContent: "center",
    },
    perguntaNumeroTexto: { color: CORES.destaque, fontWeight: "800", fontSize: 13 },
    perguntaTitulo: { fontSize: 16, fontWeight: "700", color: CORES.texto, lineHeight: 22 },
    perguntaDica: { fontSize: 12, color: CORES.textoSuave, marginTop: 2 },
    estrelas: { flexDirection: "row", justifyContent: "center", gap: 6 },
    legenda: { textAlign: "center", fontSize: 14, fontWeight: "600", color: CORES.textoSuave, marginTop: -6 },
    opcoes: { gap: 8 },
    opcao: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      borderWidth: 1,
      borderColor: CORES.borda,
      borderRadius: 12,
      paddingHorizontal: 12,
      minHeight: 46,
    },
    opcaoMarcada: { borderColor: CORES.destaque, backgroundColor: CORES.destaqueSuave },
    opcaoTexto: { flex: 1, fontSize: 15, color: CORES.texto },
    chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    chip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      borderWidth: 1,
      borderColor: CORES.borda,
      borderRadius: 18,
      paddingHorizontal: 12,
      height: 36,
    },
    chipMarcado: { backgroundColor: CORES.primaria, borderColor: CORES.primaria },
    chipTexto: { fontSize: 13, fontWeight: "600", color: CORES.texto },
    chipTextoMarcado: { color: CORES.sobrePrimaria },
    escala: { gap: 8 },
    escalaLinha: { flexDirection: "row", gap: 8 },
    escalaVazio: { flex: 1 },
    escalaItem: {
      flex: 1,
      height: 44,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: CORES.borda,
      alignItems: "center",
      justifyContent: "center",
    },
    escalaItemAtivo: { backgroundColor: CORES.primaria, borderColor: CORES.primaria },
    escalaTexto: { fontSize: 15, fontWeight: "700", color: CORES.texto },
    escalaTextoAtivo: { color: CORES.sobrePrimaria },
    escalaLegenda: { flexDirection: "row", justifyContent: "space-between", marginTop: -6 },
    legendaPequena: { fontSize: 12, color: CORES.textoSuave },
    comentario: {
      minHeight: 110,
      borderWidth: 1,
      borderColor: CORES.borda,
      borderRadius: 12,
      padding: 12,
      fontSize: 15,
      color: CORES.texto,
      backgroundColor: CORES.superficie,
    },
    contador: { fontSize: 12, color: CORES.textoSuave, textAlign: "right", marginTop: -8 },
    erro: { color: CORES.erro, fontSize: 14, marginTop: 12, textAlign: "center" },
    botao: {
      height: 52,
      borderRadius: 12,
      backgroundColor: CORES.primaria,
      alignItems: "center",
      justifyContent: "center",
      marginTop: 20,
      paddingHorizontal: 24,
    },
    // Desativado com fundo neutro, não com a cor da marca desbotada.
    botaoDesativado: { backgroundColor: CORES.superficie },
    botaoTexto: { color: CORES.sobrePrimaria, fontSize: 16, fontWeight: "700" },
    botaoTextoDesativado: { color: CORES.textoSuave },
    falta: { fontSize: 13, color: CORES.textoSuave, textAlign: "center", marginTop: 8 },
    obrigado: { flex: 1, alignItems: "center", justifyContent: "center", padding: 32, gap: 12 },
    obrigadoIcone: {
      width: 84,
      height: 84,
      borderRadius: 42,
      backgroundColor: CORES.destaqueSuave,
      alignItems: "center",
      justifyContent: "center",
    },
    obrigadoTitulo: { fontSize: 24, fontWeight: "800", color: CORES.texto },
    obrigadoTexto: { fontSize: 15, color: CORES.textoSuave, textAlign: "center", lineHeight: 22, maxWidth: 360 },
  });
