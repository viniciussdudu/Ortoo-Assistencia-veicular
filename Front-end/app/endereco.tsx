import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { CabecalhoTela } from "../components/MenuMech";
import { confirmar } from "../src/confirmar";
import { Endereco, ENDERECO_VAZIO, lerEndereco, salvarEndereco } from "../src/dados-locais";
import { Cores, useEstilos, useTema } from "../src/tema";
import { useUsuario } from "../src/useUsuario";

const so = (texto: string) => texto.replace(/\D/g, "");
const formatarCep = (texto: string) => {
  const d = so(texto).slice(0, 8);
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
};

export default function TelaEndereco() {
  const { cores: CORES } = useTema();
  const styles = useEstilos(criarEstilos);
  const router = useRouter();
  const { usuario } = useUsuario();
  const prestador = usuario ? usuario.tipo_usuario !== "CLIENTE" : false;

  const [form, setForm] = useState<Endereco>(ENDERECO_VAZIO);
  const [carregado, setCarregado] = useState(false);
  const [buscandoCep, setBuscandoCep] = useState(false);
  const [avisoCep, setAvisoCep] = useState("");
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (!usuario) return;
    lerEndereco(usuario.id).then((e) => {
      setForm(e);
      setCarregado(true);
    });
  }, [usuario]);

  const mudar = (campo: keyof Endereco) => (valor: string) => setForm((f) => ({ ...f, [campo]: valor }));

  // Preenche rua, bairro, cidade e UF pelo CEP (ViaCEP, gratuito e sem chave).
  async function buscarCep(cep: string) {
    const digitos = so(cep);
    if (digitos.length !== 8) return;
    setBuscandoCep(true);
    setAvisoCep("");
    try {
      const resposta = await fetch(`https://viacep.com.br/ws/${digitos}/json/`);
      const dados = await resposta.json();
      if (dados.erro) {
        setAvisoCep("CEP não encontrado. Preencha o endereço manualmente.");
        return;
      }
      setForm((f) => ({
        ...f,
        rua: dados.logradouro || f.rua,
        bairro: dados.bairro || f.bairro,
        cidade: dados.localidade || f.cidade,
        uf: dados.uf || f.uf,
      }));
      setAvisoCep("Endereço encontrado. Confira e informe o número.");
    } catch {
      setAvisoCep("Não deu para consultar o CEP agora. Preencha manualmente.");
    } finally {
      setBuscandoCep(false);
    }
  }

  async function salvar() {
    if (!usuario) return;
    if (!form.rua.trim() || !form.cidade.trim()) {
      setErro("Informe pelo menos a rua e a cidade.");
      return;
    }
    setErro("");
    setSalvando(true);
    await salvarEndereco(usuario.id, {
      ...form,
      uf: form.uf.trim().toUpperCase(),
    });
    setSalvando(false);
    router.back();
  }

  async function remover() {
    if (!usuario) return;
    const ok = await confirmar("Remover endereço?", "O endereço salvo neste aparelho será apagado.", "Remover");
    if (!ok) return;
    await salvarEndereco(usuario.id, ENDERECO_VAZIO);
    router.back();
  }

  const temEndereco = !!form.rua;

  return (
    <SafeAreaView style={styles.tela}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.conteudo}>
            <CabecalhoTela
              titulo={prestador ? "Endereço da oficina" : "Endereço"}
              subtitulo={
                prestador
                  ? "Onde fica a sua oficina ou de onde você costuma sair para os atendimentos."
                  : "Seu endereço principal, para agilizar pedidos feitos de casa ou do trabalho."
              }
            />

            {!carregado ? (
              <ActivityIndicator size="large" color={CORES.destaque} style={{ marginTop: 32 }} />
            ) : (
              <View style={styles.form}>
                <Campo
                  rotulo="CEP"
                  value={form.cep}
                  onChangeText={(t) => {
                    const cep = formatarCep(t);
                    mudar("cep")(cep);
                    if (so(cep).length === 8) buscarCep(cep);
                  }}
                  keyboardType="number-pad"
                  placeholder="00000-000"
                  maxLength={9}
                  direita={buscandoCep ? <ActivityIndicator size="small" color={CORES.destaque} /> : null}
                  styles={styles}
                  cores={CORES}
                />
                {avisoCep ? <Text style={styles.aviso}>{avisoCep}</Text> : null}

                <Campo rotulo="Rua / Avenida" value={form.rua} onChangeText={mudar("rua")} placeholder="Ex.: Quadra 104 Norte, Rua NE 5" styles={styles} cores={CORES} />
                <View style={styles.linha}>
                  <View style={{ flex: 1 }}>
                    <Campo rotulo="Número" value={form.numero} onChangeText={mudar("numero")} keyboardType="default" placeholder="Ex.: 12" styles={styles} cores={CORES} />
                  </View>
                  <View style={{ flex: 2 }}>
                    <Campo rotulo="Complemento" value={form.complemento} onChangeText={mudar("complemento")} placeholder="Apto, lote, bloco…" styles={styles} cores={CORES} />
                  </View>
                </View>
                <Campo rotulo="Bairro" value={form.bairro} onChangeText={mudar("bairro")} styles={styles} cores={CORES} />
                <View style={styles.linha}>
                  <View style={{ flex: 3 }}>
                    <Campo rotulo="Cidade" value={form.cidade} onChangeText={mudar("cidade")} styles={styles} cores={CORES} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Campo rotulo="UF" value={form.uf} onChangeText={(t) => mudar("uf")(t.toUpperCase())} maxLength={2} autoCapitalize="characters" styles={styles} cores={CORES} />
                  </View>
                </View>
                <Campo
                  rotulo="Ponto de referência"
                  value={form.referencia}
                  onChangeText={mudar("referencia")}
                  placeholder="Ex.: em frente ao posto"
                  styles={styles}
                  cores={CORES}
                />

                {erro ? (
                  <View style={styles.erro}>
                    <MaterialCommunityIcons name="alert-circle-outline" size={18} color={CORES.erro} />
                    <Text style={styles.erroTexto}>{erro}</Text>
                  </View>
                ) : null}

                <Pressable
                  style={({ pressed }) => [styles.botao, pressed && { opacity: 0.85 }]}
                  onPress={salvar}
                  disabled={salvando}
                  accessibilityRole="button"
                >
                  {salvando ? (
                    <ActivityIndicator color={CORES.sobrePrimaria} />
                  ) : (
                    <Text style={styles.botaoTexto}>Salvar endereço</Text>
                  )}
                </Pressable>
                {temEndereco ? (
                  <Pressable style={styles.botaoSecundario} onPress={remover} accessibilityRole="button">
                    <Text style={styles.botaoSecundarioTexto}>Remover endereço</Text>
                  </Pressable>
                ) : null}

                <Text style={styles.rodape}>
                  <MaterialCommunityIcons name="cellphone-lock" size={13} color={CORES.textoSuave} /> O endereço fica
                  salvo só neste aparelho.
                </Text>
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Campo({
  rotulo,
  direita,
  styles,
  cores,
  ...props
}: TextInputProps & {
  rotulo: string;
  direita?: React.ReactNode;
  styles: ReturnType<typeof criarEstilos>;
  cores: Cores;
}) {
  return (
    <View style={styles.campo}>
      <Text style={styles.rotulo}>{rotulo}</Text>
      <View style={styles.caixa}>
        <TextInput
          style={styles.input}
          placeholderTextColor={cores.textoSuave}
          accessibilityLabel={rotulo}
          {...props}
        />
        {direita}
      </View>
    </View>
  );
}

const criarEstilos = (CORES: Cores) =>
  StyleSheet.create({
    tela: { flex: 1, backgroundColor: "transparent" },
    scroll: { alignItems: "center", paddingVertical: 16 },
    conteudo: { width: "100%", maxWidth: 520, paddingHorizontal: 20 },
    form: { marginTop: 16 },
    linha: { flexDirection: "row", gap: 10 },
    campo: { marginBottom: 14 },
    rotulo: { fontSize: 13, fontWeight: "600", color: CORES.textoSuave, marginBottom: 6 },
    caixa: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: CORES.cartao,
      borderWidth: 1,
      borderColor: CORES.borda,
      borderRadius: 12,
      paddingHorizontal: 14,
      height: 50,
    },
    input: { flex: 1, fontSize: 15, color: CORES.texto, height: "100%" },
    aviso: { fontSize: 13, color: CORES.textoSuave, marginTop: -6, marginBottom: 12 },
    erro: {
      flexDirection: "row",
      gap: 8,
      alignItems: "center",
      backgroundColor: CORES.erroSuave,
      borderRadius: 10,
      padding: 12,
      marginBottom: 12,
    },
    erroTexto: { flex: 1, color: CORES.erro, fontSize: 14 },
    botao: {
      height: 52,
      borderRadius: 12,
      backgroundColor: CORES.primaria,
      alignItems: "center",
      justifyContent: "center",
      marginTop: 4,
    },
    botaoTexto: { color: CORES.sobrePrimaria, fontSize: 16, fontWeight: "700" },
    botaoSecundario: { height: 48, alignItems: "center", justifyContent: "center", marginTop: 6 },
    botaoSecundarioTexto: { color: CORES.erro, fontSize: 15, fontWeight: "700" },
    rodape: { fontSize: 12, color: CORES.textoSuave, textAlign: "center", marginTop: 12 },
  });
