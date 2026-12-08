import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

import {
  lerNotificacoesLidas,
  lerPreferenciasNotificacao,
  PreferenciasNotificacao,
  PREFERENCIAS_PADRAO,
  salvarNotificacoesLidas,
} from "./dados-locais";
import {
  listarMensagensChat,
  listarMensagensSuporte,
  listarMinhasSolicitacoes,
  listarPrestadores,
  listarSolicitacoesPendentes,
  MensagemChat,
  Solicitacao,
  SolicitacaoStatus,
  UserProfile,
} from "./services/api";

type NomeIcone = keyof typeof MaterialCommunityIcons.glyphMap;

// Central do perfil: monta o histórico de conversas e as notificações
// a partir do que a API já tem (atendimentos, chats e suporte), mais as
// novidades do app. Não há push de verdade ainda: as notificações aparecem
// quando o app é aberto.

// ------------------------------------------------------------ Tipos

export type Conversa = {
  chave: string;
  tipo: "atendimento" | "suporte";
  titulo: string;
  subtitulo: string;
  ultimaMensagem: string | null;
  quando: string | null;
  // A última mensagem veio da outra pessoa (aguardando sua resposta).
  aguardandoVoce: boolean;
  solicitacaoId?: number;
  status?: SolicitacaoStatus;
  contato?: string;
};

export type Notificacao = {
  id: string;
  tipo: keyof PreferenciasNotificacao;
  titulo: string;
  texto: string;
  quando: string;
  icone: NomeIcone;
  destino?: { pathname: string; params?: Record<string, string> };
};

// ----------------------------------------------- Novidades e dicas do app

type Novidade = { id: string; quando: string; titulo: string; texto: string; icone: NomeIcone; para?: "cliente" | "prestador" };

// Atualize esta lista a cada versão: é o "o que mudou" que aparece nas notificações.
export const NOVIDADES: Novidade[] = [
  {
    id: "nov-perfil-2026-12",
    quando: "2026-12-04T12:00:00-03:00",
    titulo: "Perfil novo",
    texto: "Agora o perfil tem histórico de conversas, notificações, endereço, configurações e uma pesquisa para você ajudar a melhorar o Mech.",
    icone: "account-cog-outline",
  },
  {
    id: "nov-busca-2026-12",
    quando: "2026-12-03T18:00:00-03:00",
    titulo: "Busque oficinas e mecânicos",
    texto: "Na aba Buscar você compara serviços, preços e distância e já pede ajuda direto para quem escolheu.",
    icone: "store-search-outline",
    para: "cliente",
  },
  {
    id: "nov-painel-2026-12",
    quando: "2026-12-03T18:00:00-03:00",
    titulo: "Painel do parceiro com abas",
    texto: "Chamados, Serviços e Perfil separados, com a disponibilidade em destaque e os chamados atualizando sozinhos.",
    icone: "view-dashboard-outline",
    para: "prestador",
  },
  {
    id: "nov-marca-2026-12",
    quando: "2026-12-03T12:00:00-03:00",
    titulo: "Somos o Mech",
    texto: "O Örtöö agora se chama Mech: marca nova, tema escuro e uma cara mais fácil de usar.",
    icone: "star-four-points-outline",
  },
];

const DICAS: Novidade[] = [
  {
    id: "dica-pneu",
    quando: "2026-12-02T09:00:00-03:00",
    titulo: "Calibragem dos pneus",
    texto: "Confira a pressão a cada 15 dias, com os pneus frios. Pneu murcho gasta mais combustível e fura com mais facilidade.",
    icone: "car-tire-alert",
  },
  {
    id: "dica-bateria",
    quando: "2026-11-28T09:00:00-03:00",
    titulo: "Bateria com sinais de cansaço",
    texto: "Partida lenta e luzes fracas costumam avisar antes de a bateria parar. Vale testar num eletricista.",
    icone: "car-battery",
  },
];

// ------------------------------------------------------ Textos de status

const STATUS_CLIENTE: Record<SolicitacaoStatus, { titulo: string; texto: string; icone: NomeIcone }> = {
  PENDENTE: { titulo: "Pedido enviado", texto: "Estamos esperando um prestador aceitar o seu pedido de {cat}.", icone: "timer-sand" },
  ACEITO: { titulo: "Pedido aceito", texto: "{prest} aceitou o seu pedido de {cat}.", icone: "check-circle-outline" },
  A_CAMINHO: { titulo: "Prestador a caminho", texto: "{prest} está indo até você. Tenha o código de confirmação em mãos.", icone: "tow-truck" },
  EM_ANDAMENTO: { titulo: "Atendimento em andamento", texto: "{prest} está cuidando do seu {cat}.", icone: "wrench-clock" },
  CONCLUIDO: { titulo: "Atendimento concluído", texto: "Seu pedido de {cat} foi concluído. Obrigado por usar o Mech!", icone: "flag-checkered" },
  CANCELADO: { titulo: "Pedido cancelado", texto: "O pedido de {cat} foi cancelado.", icone: "close-circle-outline" },
};

const STATUS_PRESTADOR: Record<SolicitacaoStatus, { titulo: string; texto: string; icone: NomeIcone }> = {
  PENDENTE: { titulo: "Novo chamado", texto: "{cli} pediu ajuda com {cat}. Veja na aba Chamados.", icone: "bell-ring-outline" },
  ACEITO: { titulo: "Chamado aceito", texto: "Você aceitou o chamado de {cli} ({cat}).", icone: "check-circle-outline" },
  A_CAMINHO: { titulo: "A caminho do cliente", texto: "Peça o código de confirmação a {cli} quando chegar.", icone: "tow-truck" },
  EM_ANDAMENTO: { titulo: "Atendimento em andamento", texto: "Atendimento de {cat} para {cli}.", icone: "wrench-clock" },
  CONCLUIDO: { titulo: "Atendimento concluído", texto: "Você concluiu o atendimento de {cli}.", icone: "flag-checkered" },
  CANCELADO: { titulo: "Chamado cancelado", texto: "O chamado de {cli} foi cancelado.", icone: "close-circle-outline" },
};

const ATIVOS: SolicitacaoStatus[] = ["PENDENTE", "ACEITO", "A_CAMINHO", "EM_ANDAMENTO"];

// --------------------------------------------------------- Carregamento

const ehPrestador = (u: UserProfile) => u.tipo_usuario !== "CLIENTE";

async function atendimentosDoUsuario(usuario: UserProfile): Promise<Solicitacao[]> {
  if (!ehPrestador(usuario)) return listarMinhasSolicitacoes(usuario.id);
  const [lista, prestadores] = await Promise.all([listarSolicitacoesPendentes(), listarPrestadores()]);
  const meu = prestadores.find((p) => p.usuario_id === usuario.id);
  // Novos chamados ainda sem prestador definido também interessam.
  return lista.filter((s) => !s.prestador_id || s.prestador_id === meu?.id);
}

function ultima(mensagens: MensagemChat[]) {
  return mensagens.length ? mensagens[mensagens.length - 1] : null;
}

export async function carregarCentral(usuario: UserProfile) {
  const solicitacoes = (await atendimentosDoUsuario(usuario).catch(() => [] as Solicitacao[]))
    .sort((a, b) => (b.criado_em ?? "").localeCompare(a.criado_em ?? ""))
    .slice(0, 12);

  const chats = await Promise.all(
    solicitacoes.map((s) =>
      listarMensagensChat(s.id)
        .then((c) => c.mensagens ?? [])
        .catch(() => [] as MensagemChat[]),
    ),
  );
  const suporte = await listarMensagensSuporte().catch(() => []);

  const conversas: Conversa[] = [];
  const ultimaSuporte = suporte.length ? suporte[suporte.length - 1] : null;
  conversas.push({
    chave: "suporte",
    tipo: "suporte",
    titulo: "Suporte Mech",
    subtitulo: "Central de ajuda",
    ultimaMensagem: ultimaSuporte?.conteudo ?? null,
    quando: ultimaSuporte?.criado_em ?? null,
    aguardandoVoce: !!ultimaSuporte && ultimaSuporte.remetente_tipo !== "USUARIO",
  });

  solicitacoes.forEach((s, i) => {
    const msgs = chats[i];
    const ult = ultima(msgs);
    // Só entra no histórico se teve conversa ou se o atendimento está ativo.
    if (!ult && !ATIVOS.includes(s.status)) return;
    const contato = ehPrestador(usuario) ? s.cliente_nome ?? "Cliente" : s.prestador_nome ?? "Prestador";
    conversas.push({
      chave: `sol-${s.id}`,
      tipo: "atendimento",
      titulo: contato,
      subtitulo: `${s.categoria_nome ?? "Atendimento"} · #${s.id}`,
      ultimaMensagem: ult?.conteudo ?? null,
      quando: ult?.criado_em ?? s.criado_em,
      aguardandoVoce: !!ult && ult.remetente_id !== usuario.id,
      solicitacaoId: s.id,
      status: s.status,
      contato,
    });
  });

  const suporteFixo = conversas[0];
  const resto = conversas
    .slice(1)
    .sort((a, b) => (b.quando ?? "").localeCompare(a.quando ?? ""));

  return { solicitacoes, conversas: [suporteFixo, ...resto] };
}

export function montarNotificacoes(
  usuario: UserProfile,
  solicitacoes: Solicitacao[],
  conversas: Conversa[],
  prefs: PreferenciasNotificacao,
): Notificacao[] {
  const prestador = ehPrestador(usuario);
  const textos = prestador ? STATUS_PRESTADOR : STATUS_CLIENTE;
  const itens: Notificacao[] = [];

  if (prefs.atendimentos) {
    solicitacoes.forEach((s) => {
      const t = textos[s.status];
      const trocar = (x: string) =>
        x
          .replace("{cat}", (s.categoria_nome ?? "assistência").toLowerCase())
          .replace("{prest}", s.prestador_nome ?? "O prestador")
          .replace("{cli}", s.cliente_nome ?? "o cliente");
      itens.push({
        id: `sol-${s.id}-${s.status}`,
        tipo: "atendimentos",
        titulo: t.titulo,
        texto: trocar(t.texto),
        quando: s.criado_em,
        icone: t.icone,
        destino: ATIVOS.includes(s.status)
          ? {
              pathname: "/status-atendimento",
              params: prestador
                ? { solicitacaoId: String(s.id), modo: "mecanico" }
                : { solicitacaoId: String(s.id) },
            }
          : prestador
            ? undefined
            : { pathname: "/atendimentos" },
      });
    });
  }

  if (prefs.mensagens) {
    conversas
      .filter((c) => c.aguardandoVoce && c.ultimaMensagem && c.quando)
      .forEach((c) => {
        itens.push({
          id: `msg-${c.chave}-${c.quando}`,
          tipo: "mensagens",
          titulo: c.tipo === "suporte" ? "Resposta do suporte" : `Mensagem de ${c.titulo}`,
          texto: c.ultimaMensagem!,
          quando: c.quando!,
          icone: c.tipo === "suporte" ? "face-agent" : "message-text-outline",
          destino:
            c.tipo === "suporte"
              ? { pathname: "/suporte" }
              : {
                  pathname: "/chat-vendedor",
                  params: { solicitacaoId: String(c.solicitacaoId), vendedor: c.contato ?? "" },
                },
        });
      });
  }

  const publico = prestador ? "prestador" : "cliente";
  if (prefs.novidades) {
    NOVIDADES.filter((n) => !n.para || n.para === publico).forEach((n) =>
      itens.push({ id: n.id, tipo: "novidades", titulo: n.titulo, texto: n.texto, quando: n.quando, icone: n.icone }),
    );
  }
  if (prefs.dicas && !prestador) {
    DICAS.forEach((n) =>
      itens.push({ id: n.id, tipo: "dicas", titulo: n.titulo, texto: n.texto, quando: n.quando, icone: n.icone }),
    );
  }

  return itens.sort((a, b) => new Date(b.quando).getTime() - new Date(a.quando).getTime());
}

// ------------------------------------------------------------------ Hook

export function useCentral(usuario: UserProfile | null) {
  const [conversas, setConversas] = useState<Conversa[]>([]);
  const [notificacoes, setNotificacoes] = useState<Notificacao[]>([]);
  const [lidas, setLidas] = useState<string[]>([]);
  const [prefs, setPrefs] = useState<PreferenciasNotificacao>(PREFERENCIAS_PADRAO);
  const [carregando, setCarregando] = useState(true);

  const recarregar = useCallback(async () => {
    if (!usuario) return;
    setCarregando(true);
    try {
      const [central, preferencias, jaLidas] = await Promise.all([
        carregarCentral(usuario),
        lerPreferenciasNotificacao(usuario.id),
        lerNotificacoesLidas(usuario.id),
      ]);
      setConversas(central.conversas);
      setPrefs(preferencias);
      setLidas(jaLidas);
      setNotificacoes(montarNotificacoes(usuario, central.solicitacoes, central.conversas, preferencias));
    } finally {
      setCarregando(false);
    }
  }, [usuario]);

  useFocusEffect(
    useCallback(() => {
      recarregar();
    }, [recarregar]),
  );

  const marcarLidas = useCallback(
    async (ids: string[]) => {
      if (!usuario) return;
      const novas = Array.from(new Set([...lidas, ...ids]));
      setLidas(novas);
      await salvarNotificacoesLidas(usuario.id, novas);
    },
    [usuario, lidas],
  );

  const naoLidas = notificacoes.filter((n) => !lidas.includes(n.id)).length;
  const conversasAguardando = conversas.filter((c) => c.aguardandoVoce).length;

  return {
    conversas,
    notificacoes,
    lidas,
    prefs,
    naoLidas,
    conversasAguardando,
    carregando,
    recarregar,
    marcarLidas,
  };
}
