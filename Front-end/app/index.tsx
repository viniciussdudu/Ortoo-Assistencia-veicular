import { Stack, useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ShowAlert } from "../components/alert";
import { ApiError, login } from "../src/services/api";
import { Cores, useEstilos, useTema } from "../src/tema";

export default function Index() {
  const { cores: CORES, escuro } = useTema();
  const styles = useEstilos(criarEstilos);
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // O botão só estará habilitado se ambos os campos tiverem conteúdo
  const isFormValid = email.trim() !== "" && password.trim() !== "";

  const handleLogin = async () => {
    setSubmitting(true);

    try {
      // 1. Recebe o objeto do usuário logado do MySQL
      const usuario = await login({ email, password });

      // 2. Redireciona conforme o tipo de usuário cadastrado no banco
      if (usuario.tipo_usuario === "CLIENTE") {
        router.replace("/home");
      } else {
        router.replace("/mecanico");
      }
    } catch (error) {
      ShowAlert(
        "Não foi possível entrar",
        error instanceof ApiError ? error.message : "Tente novamente."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      <KeyboardAvoidingView
        behavior="padding"
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContainer}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.formCard}>
            {/* Header da Marca */}
            <View style={styles.header}>
              <Image
                source={
                escuro
                  ? require("../assets/images/marca/mech-completa.png")
                  : require("../assets/images/marca/mech-completa-claro.png")
              }
                style={styles.logoMarca}
                resizeMode="contain"
                accessible
                accessibilityLabel="Mech: Assistência veicular"
              />
              <Text style={styles.subtitle}>
                Assistência rápida e em tempo real.
              </Text>
            </View>

            {/* Formulário */}
            <View style={styles.inputContainer}>
              <Text style={styles.label}>E-mail</Text>
              <TextInput
                style={styles.input}
                placeholder="seu.email@exemplo.com"
                placeholderTextColor={CORES.textoSuave}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.label}>Senha</Text>
              <TextInput
                style={styles.input}
                placeholder="••••••••"
                placeholderTextColor={CORES.textoSuave}
                value={password}
                onChangeText={setPassword}
                secureTextEntry
              />
            </View>

            

            {/* Botão de Entrar */}
            <TouchableOpacity
              style={[
                styles.button,
                (!isFormValid || submitting) && styles.buttonDisabled,
              ]}
              onPress={handleLogin}
              disabled={!isFormValid || submitting}
              activeOpacity={0.8}
            >
              {submitting ? (
                <ActivityIndicator color={CORES.sobrePrimaria} size="small" />
              ) : (
                <Text style={styles.buttonText}>Entrar</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.esqueciSenhaBtn}
              onPress={() => router.push("/recuperar-senha")}
            >
              <Text style={styles.esqueciSenhaTexto}>Esqueceu a senha?</Text>
            </TouchableOpacity>

            {/* Rodapé / Link Criar Conta */}
            <View style={styles.footer}>
              <Text style={styles.footerText}>Não tem uma conta?</Text>
              <TouchableOpacity onPress={() => router.push("/cadastro")}>
                <Text style={styles.linkTexto}> Criar conta</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const criarEstilos = (CORES: Cores) =>
  StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "transparent",
  },
  keyboardView: {
    flex: 1,
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingVertical: 32,
  },
  formCard: {
    width: "100%",
    maxWidth: 400,
  },
  header: {
    alignItems: "center",
    marginBottom: 36,
  },
  logoMarca: {
    width: 220,
    height: 166,
    alignSelf: "center",
  },
  subtitle: {
    fontSize: 14,
    color: CORES.textoSuave,
    textAlign: "center",
    marginTop: 16,
  },
  inputContainer: {
    marginBottom: 16,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    color: CORES.textoSuave,
    marginBottom: 6,
  },
  input: {
    height: 52,
    backgroundColor: CORES.cartao,
    borderColor: CORES.borda,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    color: CORES.texto,
    fontSize: 15,
  },
  esqueciSenhaBtn: {
    alignSelf: "flex-end",
    marginBottom: 24,
  },
  esqueciSenhaTexto: {
    color: CORES.destaque,
    fontSize: 13,
    fontWeight: "500",
  },
  button: {
    height: 52,
    backgroundColor: CORES.primaria,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: CORES.primaria,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  buttonDisabled: {
    backgroundColor: CORES.primaria,
    opacity: 0.5,
    shadowOpacity: 0,
    elevation: 0,
  },
  buttonText: {
    color: CORES.sobrePrimaria,
    fontSize: 16,
    fontWeight: "700",
  },
  footer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 28,
  },
  footerText: {
    color: CORES.textoSuave,
    fontSize: 14,
  },
  linkTexto: {
    color: CORES.destaque,
    fontSize: 14,
    fontWeight: "700",
  },
});
