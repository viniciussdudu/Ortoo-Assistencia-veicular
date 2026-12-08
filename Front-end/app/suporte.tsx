import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Stack, useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
    ActivityIndicator,
    FlatList,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
    ApiError,
    enviarMensagemSuporte,
    listarMensagensSuporte,
    MensagemSuporte,
} from "../src/services/api";
import { Cores, useEstilos, useTema } from "../src/tema";

const OPCOES_TRIAGEM = [
    { id: "1", icone: "credit-card-outline", rotulo: "Problemas com Pagamento", textoEnvio: "Preciso de ajuda com pagamentos ou cartões" },
{ id: "2", icone: "wrench-clock", rotulo: "Atraso do Mecânico", textoEnvio: "Meu mecânico solicitado está atrasado" },
{ id: "3", icone: "cancel", rotulo: "Cancelar Chamado", textoEnvio: "Como faço para cancelar um chamado?" },
{ id: "4", icone: "help-circle-outline", rotulo: "Dúvidas sobre o App", textoEnvio: "Tenho dúvidas de como funciona o app" },
];

export default function SuporteScreen() {
    const router = useRouter();
    const { cores } = useTema();
    const styles = useEstilos(criarEstilos);

    const [mensagens, setMensagens] = useState<MensagemSuporte[]>([]);
    const [carregando, setCarregando] = useState(true);
    const [enviando, setEnviando] = useState(false);
    const [texto, setTexto] = useState("");
    const flatListRef = useRef<FlatList<MensagemSuporte>>(null);

    const carregarMensagens = async (silencioso = false) => {
        try {
            if (!silencioso) setCarregando(true);
            const data = await listarMensagensSuporte();
            setMensagens(data);
        } catch {
            // Ignora falhas em polling de segundo plano
        } finally {
            if (!silencioso) setCarregando(false);
        }
    };

    useEffect(() => {
        carregarMensagens();
        const intervalo = setInterval(() => {
            carregarMensagens(true);
        }, 4000);
        return () => clearInterval(intervalo);
    }, []);

    const dispararEnvio = async (mensagemTexto: string) => {
        const conteudo = mensagemTexto.trim();
        if (!conteudo || enviando) return;

        try {
            setEnviando(true);
            setTexto("");
            const novaMensagem = await enviarMensagemSuporte(conteudo);
            setMensagens((prev) => [...prev, novaMensagem]);

            setTimeout(() => {
                carregarMensagens(true);
            }, 700);
        } catch (err) {
            if (err instanceof ApiError) {
                alert(err.message);
            } else {
                alert("Não foi possível enviar a mensagem.");
            }
        } finally {
            setEnviando(false);
        }
    };

    const handleEnviar = () => {
        dispararEnvio(texto);
    };

    const handleOpcaoRapida = (textoOpcao: string) => {
        dispararEnvio(textoOpcao);
    };

    const renderItem = ({ item }: { item: MensagemSuporte }) => {
        const isMinha = item.remetente_tipo === "USUARIO";
        const hora = new Date(item.criado_em).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
        });

        return (
            <View
            style={[
                styles.balaoLinha,
                isMinha ? styles.balaoLinhaDireita : styles.balaoLinhaEsquerda,
            ]}
            >
            {!isMinha && (
                <View style={styles.iconeSuporte}>
                <MaterialCommunityIcons name="face-agent" size={18} color={cores.destaque} />
                </View>
            )}
            <View
            style={[
                styles.balao,
                isMinha ? styles.balaoUsuario : styles.balaoSuporte,
            ]}
            >
            <Text style={[styles.mensagemTexto, isMinha && styles.mensagemTextoUsuario]}>
              {item.conteudo}
            </Text>
            <Text
            style={[
                styles.horaTexto,
                isMinha ? styles.horaUsuario : styles.horaSuporte,
            ]}
            >
            {hora}
            </Text>
            </View>
            </View>
        );
    };

    return (
        <SafeAreaView style={styles.container}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
        <Stack.Screen options={{ headerShown: false }} />

        {/* Cabeçalho */}
        <View style={styles.header}>
        <TouchableOpacity
        style={styles.botaoVoltar}
        onPress={() => router.back()}
        >
        <MaterialCommunityIcons name="arrow-left" size={24} color={cores.texto} />
        </TouchableOpacity>
        <View style={styles.headerInfo}>
        <Text style={styles.tituloHeader}>Suporte Mech</Text>
        <View style={styles.onlineBadge}>
        <View style={styles.bolinhaVerde} />
        <Text style={styles.subtituloHeader}>Triagem e atendimento online</Text>
        </View>
        </View>
        </View>

        {/* Lista de Mensagens */}
        {carregando ? (
            <View style={styles.center}>
            <ActivityIndicator size="large" color={cores.destaque} />
            </View>
        ) : (
            <FlatList
            ref={flatListRef}
            data={mensagens}
            keyExtractor={(item) => String(item.id)}
            renderItem={renderItem}
            contentContainerStyle={styles.listaMensagens}
            onContentSizeChange={() =>
                flatListRef.current?.scrollToEnd({ animated: true })
            }
            ListEmptyComponent={
                <View style={styles.vazioContainer}>
                <MaterialCommunityIcons
                name="chat-processing-outline"
                size={48}
                color={cores.textoSuave}
                />
                <Text style={styles.vazioTexto}>
                Selecione um tópico abaixo ou envie uma mensagem para iniciar o atendimento.
                </Text>
                </View>
            }
            />
        )}

        {/* Barra de Opções Rápidas (Chips) */}
        <View style={styles.containerOpcoes}>
        <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollOpcoes}
        >
        {OPCOES_TRIAGEM.map((opcao) => (
            <TouchableOpacity
            key={opcao.id}
            style={styles.chipOpcao}
            onPress={() => handleOpcaoRapida(opcao.textoEnvio)}
            disabled={enviando}
            activeOpacity={0.7}
            >
            <MaterialCommunityIcons
            name={opcao.icone as any}
            size={16}
            color={cores.destaque}
            />
            <Text style={styles.chipTexto}>{opcao.rotulo}</Text>
            </TouchableOpacity>
        ))}
        </ScrollView>
        </View>

        {/* Campo de Entrada e Botão Enviar */}
        <View style={styles.inputContainer}>
        <TextInput
        style={styles.input}
        placeholder="Digite sua dúvida ou mensagem..."
        placeholderTextColor={cores.textoSuave}
        value={texto}
        onChangeText={setTexto}
        multiline
        maxLength={500}
        blurOnSubmit={false}
        onSubmitEditing={handleEnviar}
        {...(Platform.OS === "web"
            ? {
                onKeyDown: (e: any) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        handleEnviar();
                    }
                },
            }
            : {})}
            />
            <TouchableOpacity
            style={[
                styles.botaoEnviar,
                (!texto.trim() || enviando) && styles.botaoEnviarDesabilitado,
            ]}
            onPress={handleEnviar}
            disabled={!texto.trim() || enviando}
            >
            {enviando ? (
                <ActivityIndicator size="small" color={cores.sobrePrimaria} />
            ) : (
                <MaterialCommunityIcons
                    name="send"
                    size={20}
                    color={texto.trim() ? cores.sobrePrimaria : cores.textoSuave}
                />
            )}
            </TouchableOpacity>
            </View>
            </KeyboardAvoidingView>
            </SafeAreaView>
    );
}

const criarEstilos = (cores: Cores) =>
  StyleSheet.create({
    container: {
        flex: 1,
    },
    center: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
    },
    header: {
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 16,
        paddingVertical: 14,
        borderBottomWidth: 1,
        borderBottomColor: cores.borda,
        backgroundColor: cores.cartao,
    },
    botaoVoltar: {
        marginRight: 14,
        padding: 4,
    },
    headerInfo: {
        flex: 1,
    },
    tituloHeader: {
        fontSize: 18,
        fontWeight: "700",
        color: cores.texto,
    },
    onlineBadge: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        marginTop: 2,
    },
    bolinhaVerde: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: cores.sucesso,
    },
    subtituloHeader: {
        fontSize: 12,
        color: cores.textoSuave,
    },
    listaMensagens: {
        paddingHorizontal: 16,
        paddingVertical: 16,
        gap: 12,
    },
    balaoLinha: {
        flexDirection: "row",
        alignItems: "flex-end",
        marginVertical: 4,
    },
    balaoLinhaDireita: {
        justifyContent: "flex-end",
    },
    balaoLinhaEsquerda: {
        justifyContent: "flex-start",
    },
    iconeSuporte: {
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: cores.destaqueSuave,
        alignItems: "center",
        justifyContent: "center",
        marginRight: 8,
        marginBottom: 4,
    },
    balao: {
        maxWidth: "78%",
        borderRadius: 16,
        paddingHorizontal: 14,
        paddingVertical: 10,
    },
    balaoUsuario: {
        backgroundColor: cores.primaria,
        borderBottomRightRadius: 4,
    },
    balaoSuporte: {
        backgroundColor: cores.cartao,
        borderWidth: 1,
        borderColor: cores.borda,
        borderBottomLeftRadius: 4,
    },
    mensagemTexto: {
        color: cores.texto,
        fontSize: 15,
        lineHeight: 20,
    },
    mensagemTextoUsuario: {
        color: cores.sobrePrimaria,
    },
    horaTexto: {
        fontSize: 11,
        marginTop: 4,
        alignSelf: "flex-end",
    },
    horaUsuario: {
        color: "rgba(255, 255, 255, 0.85)",
    },
    horaSuporte: {
        color: cores.textoSuave,
    },
    vazioContainer: {
        alignItems: "center",
        justifyContent: "center",
        marginTop: 60,
        paddingHorizontal: 32,
        gap: 12,
    },
    vazioTexto: {
        color: cores.textoSuave,
        fontSize: 14,
        textAlign: "center",
        lineHeight: 20,
    },
    containerOpcoes: {
        paddingVertical: 8,
        backgroundColor: cores.fundo,
        borderTopWidth: 1,
        borderTopColor: cores.borda,
    },
    scrollOpcoes: {
        paddingHorizontal: 14,
        gap: 8,
    },
    chipOpcao: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        backgroundColor: cores.cartao,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: cores.borda,
    },
    chipTexto: {
        color: cores.texto,
        fontSize: 13,
        fontWeight: "600",
    },
    inputContainer: {
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 12,
        paddingVertical: 10,
        backgroundColor: cores.cartao,
        borderTopWidth: 1,
        borderTopColor: cores.borda,
        gap: 10,
    },
    input: {
        flex: 1,
        backgroundColor: cores.superficie,
        color: cores.texto,
        borderRadius: 20,
        paddingHorizontal: 16,
        paddingVertical: 10,
        fontSize: 15,
        maxHeight: 100,
    },
    botaoEnviar: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: cores.primaria,
        alignItems: "center",
        justifyContent: "center",
    },
    botaoEnviarDesabilitado: {
        backgroundColor: cores.superficie,
    },
});
