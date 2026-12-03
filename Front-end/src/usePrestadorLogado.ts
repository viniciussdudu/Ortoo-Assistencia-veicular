import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";

import { ApiError, getUserProfile, listarPrestadores, Prestador, UserProfile } from "./services/api";

// Carrega o usuário logado e o perfil de prestador dele. Recarrega sempre
// que a aba volta ao foco (ex.: depois de cadastrar um serviço).
// Se a sessão expirou (401), volta para o login.
export function usePrestadorLogado() {
  const router = useRouter();
  const [usuario, setUsuario] = useState<UserProfile | null>(null);
  const [prestador, setPrestador] = useState<Prestador | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    try {
      setErro(null);
      const perfil = await getUserProfile();
      setUsuario(perfil);
      const lista = await listarPrestadores();
      setPrestador(lista.find((p) => p.usuario_id === perfil.id) ?? null);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        router.replace("/");
        return;
      }
      setErro(e instanceof ApiError ? e.message : "Verifique sua conexão e tente novamente.");
    }
  }, [router]);

  useFocusEffect(
    useCallback(() => {
      let ativo = true;
      carregar().finally(() => {
        if (ativo) setCarregando(false);
      });
      return () => {
        ativo = false;
      };
    }, [carregar]),
  );

  const nomeExibido = prestador?.nome_fantasia || usuario?.nome || "";

  return { usuario, setUsuario, prestador, setPrestador, carregando, erro, carregar, nomeExibido };
}

export const ROTULO_TIPO_PRESTADOR = {
  CLIENTE: "Cliente",
  PRESTADOR_AUTONOMO: "Mecânico autônomo",
  EMPRESA: "Oficina / Empresa",
} as const;
