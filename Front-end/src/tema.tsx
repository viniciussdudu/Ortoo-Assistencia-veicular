import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { Platform, useColorScheme } from "react-native";

// Paletas do app. Todas as telas leem as cores daqui,
// então para ajustar o visual basta mexer neste arquivo.
//
// Identidade Mech: vermelho do mascote sobre neutros grafite,
// com o creme do logotipo como referência de texto no escuro.
// Todo par texto/fundo passa no WCAG AA (contraste >= 4.5:1):
// - primaria + sobrePrimaria (botões): 5.0:1 nos dois temas
// - destaque (links, ícones) sobre fundo: 4.7:1 no claro, 7.5:1 no escuro
// - textoSuave sobre fundo: 5.7:1 no claro, 6.5:1 no escuro
// "marca" é o vermelho exato da logo (#F22520): só para detalhes
// decorativos, nunca como fundo de texto branco (contraste 4.1:1).
// Como a marca é vermelha, o erro puxa para o carmim e sempre vem
// acompanhado de ícone/texto, para não depender só da cor.
const claro = {
  fundo: "#F6F8FA",
  cartao: "#FFFFFF",
  superficie: "#EFF2F5",
  borda: "#D1D9E0",
  primaria: "#D72420",
  sobrePrimaria: "#FFFFFF",
  destaque: "#D72420",
  destaqueSuave: "#FDECEA",
  marca: "#F22520",
  texto: "#1F2328",
  textoSuave: "#59636E",
  erro: "#B3133F",
  erroSuave: "#FCE8EE",
  sucesso: "#1A7F37",
  sucessoSuave: "#DAFBE1",
  atencao: "#9A6700",
  atencaoSuave: "#FFF8C5",
  sobreposicao: "rgba(31, 35, 40, 0.5)",
};

export type Cores = typeof claro;

// Tema escuro no padrão do GitHub: base grafite-azulada,
// cartões um tom acima e bordas visíveis sem pesar.
const escuro: Cores = {
  fundo: "#0D1117",
  cartao: "#151B23",
  superficie: "#212830",
  borda: "#3D444D",
  primaria: "#D72420",
  sobrePrimaria: "#FFFFFF",
  destaque: "#FF7B72",
  destaqueSuave: "rgba(255, 123, 114, 0.15)",
  marca: "#F22520",
  texto: "#F0F6FC",
  textoSuave: "#9198A1",
  erro: "#FF8CAB",
  erroSuave: "rgba(255, 140, 171, 0.15)",
  sucesso: "#3FB950",
  sucessoSuave: "rgba(63, 185, 80, 0.15)",
  atencao: "#D29922",
  atencaoSuave: "rgba(210, 153, 34, 0.15)",
  sobreposicao: "rgba(1, 4, 9, 0.7)",
};

export const PALETAS = { claro, escuro };

export type PreferenciaTema = "sistema" | "claro" | "escuro";

type ValorTema = {
  cores: Cores;
  escuro: boolean;
  preferencia: PreferenciaTema;
  definirPreferencia: (p: PreferenciaTema) => void;
};

const CHAVE = "ortoo_tema";
// SecureStore não existe na web; lá a escolha fica no localStorage (AsyncStorage).
const usaSecureStore = Platform.OS !== "web";
const lerPreferencia = () =>
  usaSecureStore ? SecureStore.getItemAsync(CHAVE) : AsyncStorage.getItem(CHAVE);
const gravarPreferencia = (p: PreferenciaTema) =>
  usaSecureStore ? SecureStore.setItemAsync(CHAVE, p) : AsyncStorage.setItem(CHAVE, p);

// Primeira abertura (nada salvo ainda): o app já abre no tema escuro.
// A pessoa troca em Perfil > Configurações > Aparência.
const PREFERENCIA_PADRAO: PreferenciaTema = "escuro";

const TemaContexto = createContext<ValorTema | null>(null);

export function TemaProvider({ children }: { children: ReactNode }) {
  const esquemaReal = useColorScheme();
  const [preferencia, setPreferencia] = useState<PreferenciaTema>(PREFERENCIA_PADRAO);

  // Na web a página vem pré-renderizada no tema claro; só depois de hidratar
  // dá para aplicar o esquema do navegador sem quebrar os estilos.
  const [hidratado, setHidratado] = useState(Platform.OS !== "web");
  useEffect(() => setHidratado(true), []);
  const esquemaSistema = hidratado ? esquemaReal : "light";

  useEffect(() => {
    lerPreferencia()
      .then((salvo) => {
        if (salvo === "claro" || salvo === "escuro" || salvo === "sistema") {
          setPreferencia(salvo);
        }
      })
      .catch(() => {});
  }, []);

  const definirPreferencia = useCallback((p: PreferenciaTema) => {
    setPreferencia(p);
    gravarPreferencia(p).catch(() => {});
  }, []);

  const valor = useMemo<ValorTema>(() => {
    const ehEscuro =
      preferencia === "sistema"
        ? esquemaSistema === "dark"
        : preferencia === "escuro";
    return {
      cores: ehEscuro ? escuro : claro,
      escuro: ehEscuro,
      preferencia,
      definirPreferencia,
    };
  }, [preferencia, esquemaSistema, definirPreferencia]);

  return <TemaContexto.Provider value={valor}>{children}</TemaContexto.Provider>;
}

export function useTema() {
  const ctx = useContext(TemaContexto);
  if (!ctx) throw new Error("useTema precisa estar dentro do TemaProvider");
  return ctx;
}

// Monta o StyleSheet da tela com as cores do tema atual.
// Uso: const styles = useEstilos(criarEstilos);
export function useEstilos<T>(fabrica: (cores: Cores) => T): T {
  const { cores } = useTema();
  return useMemo(() => fabrica(cores), [fabrica, cores]);
}
