import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { ReactNode } from "react";
import { Pressable, StyleSheet, Switch, Text, View } from "react-native";

import { Cores, useEstilos, useTema } from "../src/tema";

type NomeIcone = keyof typeof MaterialCommunityIcons.glyphMap;

// Peças de interface das telas de perfil e configurações:
// cabeçalho com voltar, seção com título, item de menu e item com chave.

export function CabecalhoTela({
  titulo,
  subtitulo,
  aoVoltar,
}: {
  titulo: string;
  subtitulo?: string;
  aoVoltar?: () => void;
}) {
  const { cores } = useTema();
  const styles = useEstilos(criarEstilos);
  const router = useRouter();
  const voltar = aoVoltar ?? (() => (router.canGoBack() ? router.back() : router.replace("/")));
  return (
    <View style={styles.cabecalho}>
      <Pressable
        onPress={voltar}
        style={styles.voltar}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel="Voltar"
      >
        <MaterialCommunityIcons name="arrow-left" size={22} color={cores.texto} />
        <Text style={styles.voltarTexto}>Voltar</Text>
      </Pressable>
      <Text style={styles.titulo}>{titulo}</Text>
      {subtitulo ? <Text style={styles.subtitulo}>{subtitulo}</Text> : null}
    </View>
  );
}

export function Secao({ titulo, children, rodape }: { titulo?: string; children: ReactNode; rodape?: string }) {
  const styles = useEstilos(criarEstilos);
  return (
    <View style={styles.secao}>
      {titulo ? <Text style={styles.secaoTitulo}>{titulo}</Text> : null}
      <View style={styles.secaoCaixa}>{children}</View>
      {rodape ? <Text style={styles.secaoRodape}>{rodape}</Text> : null}
    </View>
  );
}

export function ItemMenu({
  icone,
  titulo,
  descricao,
  valor,
  contador,
  onPress,
  perigo,
  ultimo,
}: {
  icone: NomeIcone;
  titulo: string;
  descricao?: string;
  valor?: string;
  contador?: number;
  onPress?: () => void;
  perigo?: boolean;
  ultimo?: boolean;
}) {
  const { cores } = useTema();
  const styles = useEstilos(criarEstilos);
  const corIcone = perigo ? cores.erro : cores.destaque;
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [styles.item, !ultimo && styles.itemDivisor, pressed && styles.itemPressionado]}
      accessibilityRole="button"
      accessibilityLabel={[titulo, descricao, contador ? `${contador} novas` : ""].filter(Boolean).join(", ")}
    >
      <View style={[styles.itemIcone, perigo && { backgroundColor: cores.erroSuave }]}>
        <MaterialCommunityIcons name={icone} size={20} color={corIcone} />
      </View>
      <View style={styles.itemTextos}>
        <Text style={[styles.itemTitulo, perigo && { color: cores.erro }]}>{titulo}</Text>
        {descricao ? (
          <Text style={styles.itemDescricao} numberOfLines={2}>
            {descricao}
          </Text>
        ) : null}
      </View>
      {valor ? <Text style={styles.itemValor}>{valor}</Text> : null}
      {contador ? (
        <View style={styles.contador}>
          <Text style={styles.contadorTexto}>{contador > 99 ? "99+" : contador}</Text>
        </View>
      ) : null}
      {onPress && !perigo ? (
        <MaterialCommunityIcons name="chevron-right" size={20} color={cores.textoSuave} />
      ) : null}
    </Pressable>
  );
}

export function ItemChave({
  icone,
  titulo,
  descricao,
  valor,
  aoMudar,
  ultimo,
}: {
  icone: NomeIcone;
  titulo: string;
  descricao?: string;
  valor: boolean;
  aoMudar: (v: boolean) => void;
  ultimo?: boolean;
}) {
  const { cores, escuro } = useTema();
  const styles = useEstilos(criarEstilos);
  const trilhoDesligado = escuro ? "#4A535E" : "#C3CBD4";
  return (
    <View style={[styles.item, !ultimo && styles.itemDivisor]}>
      <View style={styles.itemIcone}>
        <MaterialCommunityIcons name={icone} size={20} color={cores.destaque} />
      </View>
      <View style={styles.itemTextos}>
        <Text style={styles.itemTitulo}>{titulo}</Text>
        {descricao ? <Text style={styles.itemDescricao}>{descricao}</Text> : null}
      </View>
      <Switch
        value={valor}
        onValueChange={aoMudar}
        accessibilityLabel={titulo}
        trackColor={{ false: trilhoDesligado, true: cores.sucesso }}
        thumbColor="#FFFFFF"
        ios_backgroundColor={trilhoDesligado}
      />
    </View>
  );
}

const criarEstilos = (cores: Cores) =>
  StyleSheet.create({
    cabecalho: { marginBottom: 8 },
    voltar: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      alignSelf: "flex-start",
      marginBottom: 16,
    },
    voltarTexto: { color: cores.texto, fontWeight: "600", fontSize: 15 },
    titulo: { fontSize: 28, fontWeight: "800", color: cores.texto, letterSpacing: -0.5 },
    subtitulo: { fontSize: 14, color: cores.textoSuave, lineHeight: 20, marginTop: 6 },

    secao: { marginTop: 20 },
    secaoTitulo: {
      fontSize: 13,
      fontWeight: "700",
      color: cores.textoSuave,
      textTransform: "uppercase",
      letterSpacing: 0.8,
      marginBottom: 10,
      marginLeft: 4,
    },
    secaoCaixa: {
      backgroundColor: cores.cartao,
      borderWidth: 1,
      borderColor: cores.borda,
      borderRadius: 16,
      overflow: "hidden",
    },
    secaoRodape: { fontSize: 12, color: cores.textoSuave, lineHeight: 17, marginTop: 8, marginHorizontal: 4 },

    item: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      paddingHorizontal: 14,
      paddingVertical: 13,
      minHeight: 56,
    },
    itemDivisor: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: cores.borda },
    itemPressionado: { backgroundColor: cores.superficie },
    itemIcone: {
      width: 36,
      height: 36,
      borderRadius: 10,
      backgroundColor: cores.destaqueSuave,
      alignItems: "center",
      justifyContent: "center",
    },
    itemTextos: { flex: 1 },
    itemTitulo: { fontSize: 15, fontWeight: "600", color: cores.texto },
    itemDescricao: { fontSize: 13, color: cores.textoSuave, marginTop: 2, lineHeight: 18 },
    itemValor: { fontSize: 14, color: cores.textoSuave, fontWeight: "600" },
    contador: {
      minWidth: 22,
      height: 22,
      borderRadius: 11,
      paddingHorizontal: 6,
      backgroundColor: cores.primaria,
      alignItems: "center",
      justifyContent: "center",
    },
    contadorTexto: { color: cores.sobrePrimaria, fontSize: 12, fontWeight: "800" },
  });
