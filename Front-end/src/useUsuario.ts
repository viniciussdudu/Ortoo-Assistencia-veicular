import { useRouter } from "expo-router";
import { useEffect, useState } from "react";

import { ApiError, getUserProfile, UserProfile } from "./services/api";

// Usuário logado para as telas de conta/configurações.
// Se a sessão expirou (ou a página foi recarregada na web), volta ao login.
export function useUsuario() {
  const router = useRouter();
  const [usuario, setUsuario] = useState<UserProfile | null>(null);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    let ativo = true;
    getUserProfile()
      .then((u) => ativo && setUsuario(u))
      .catch((e) => {
        if (e instanceof ApiError && e.status === 401) router.replace("/");
      })
      .finally(() => ativo && setCarregando(false));
    return () => {
      ativo = false;
    };
  }, [router]);

  return { usuario, carregando };
}
