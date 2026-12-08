import { Alert, Platform } from "react-native";

// Pergunta de confirmação que funciona no celular e na web
// (na web o Alert.alert com botões não aparece).
export function confirmar(titulo: string, mensagem: string, rotuloOk = "Confirmar"): Promise<boolean> {
  if (Platform.OS === "web") {
    return Promise.resolve(typeof window !== "undefined" && window.confirm(`${titulo}\n\n${mensagem}`));
  }
  return new Promise((resolve) => {
    Alert.alert(titulo, mensagem, [
      { text: "Cancelar", style: "cancel", onPress: () => resolve(false) },
      { text: rotuloOk, style: "destructive", onPress: () => resolve(true) },
    ]);
  });
}

// Aviso simples, também compatível com a web.
export function avisar(titulo: string, mensagem: string) {
  if (Platform.OS === "web") {
    if (typeof window !== "undefined") window.alert(`${titulo}\n\n${mensagem}`);
    return;
  }
  Alert.alert(titulo, mensagem);
}
