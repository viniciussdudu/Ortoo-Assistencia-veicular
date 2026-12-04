import AsyncStorage from "@react-native-async-storage/async-storage";

// Dados da conta que ainda não têm tabela na API e ficam no aparelho
// (AsyncStorage; na web usa o localStorage). Tudo é separado por usuário,
// para duas contas no mesmo celular não misturarem endereço, histórico etc.
// Quando houver rotas na API para isso, basta trocar estas funções.

const chave = (usuarioId: number, nome: string) => `mech:${usuarioId}:${nome}`;

async function ler<T>(usuarioId: number, nome: string, padrao: T): Promise<T> {
  try {
    const bruto = await AsyncStorage.getItem(chave(usuarioId, nome));
    return bruto ? { ...padrao, ...JSON.parse(bruto) } : padrao;
  } catch {
    return padrao;
  }
}

async function lerLista<T>(usuarioId: number, nome: string): Promise<T[]> {
  try {
    const bruto = await AsyncStorage.getItem(chave(usuarioId, nome));
    const valor = bruto ? JSON.parse(bruto) : [];
    return Array.isArray(valor) ? valor : [];
  } catch {
    return [];
  }
}

async function gravar(usuarioId: number, nome: string, valor: unknown) {
  await AsyncStorage.setItem(chave(usuarioId, nome), JSON.stringify(valor));
}

// ---------------------------------------------------------------- Endereço

export type Endereco = {
  cep: string;
  rua: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  uf: string;
  referencia: string;
};

export const ENDERECO_VAZIO: Endereco = {
  cep: "",
  rua: "",
  numero: "",
  complemento: "",
  bairro: "",
  cidade: "",
  uf: "",
  referencia: "",
};

export const lerEndereco = (id: number) => ler(id, "endereco", ENDERECO_VAZIO);
export const salvarEndereco = (id: number, e: Endereco) => gravar(id, "endereco", e);

export function resumoEndereco(e: Endereco) {
  if (!e.rua) return "";
  const linha1 = [e.rua, e.numero].filter(Boolean).join(", ");
  const linha2 = [e.bairro, [e.cidade, e.uf].filter(Boolean).join("/")].filter(Boolean).join(" · ");
  return [linha1, linha2].filter(Boolean).join(" — ");
}

// ------------------------------------------- Preferências de notificação

export type PreferenciasNotificacao = {
  atendimentos: boolean; // status do pedido: aceito, a caminho, concluído
  mensagens: boolean; // mensagens do chat com o mecânico/cliente
  novidades: boolean; // melhorias e novidades do app
  dicas: boolean; // dicas de manutenção e lembretes
};

export const PREFERENCIAS_PADRAO: PreferenciasNotificacao = {
  atendimentos: true,
  mensagens: true,
  novidades: true,
  dicas: false,
};

export const lerPreferenciasNotificacao = (id: number) =>
  ler(id, "notificacoes", PREFERENCIAS_PADRAO);
export const salvarPreferenciasNotificacao = (id: number, p: PreferenciasNotificacao) =>
  gravar(id, "notificacoes", p);

// --------------------------------------------- Notificações já lidas

export const lerNotificacoesLidas = (id: number) => lerLista<string>(id, "notificacoes-lidas");
export const salvarNotificacoesLidas = (id: number, ids: string[]) =>
  gravar(id, "notificacoes-lidas", ids.slice(-300));

// ------------------------------------------------------ Privacidade

export type Privacidade = {
  salvarHistoricoBusca: boolean;
  exigirCodigoConfirmacao: boolean;
};

export const PRIVACIDADE_PADRAO: Privacidade = {
  salvarHistoricoBusca: true,
  exigirCodigoConfirmacao: true,
};

export const lerPrivacidade = (id: number) => ler(id, "privacidade", PRIVACIDADE_PADRAO);
export const salvarPrivacidade = (id: number, p: Privacidade) => gravar(id, "privacidade", p);

// ---------------------------------------------------- Histórico de busca

const LIMITE_HISTORICO = 8;

export const lerHistoricoBusca = (id: number) => lerLista<string>(id, "historico-busca");

export async function registrarBusca(id: number, termo: string) {
  const limpo = termo.trim();
  if (limpo.length < 2) return;
  const { salvarHistoricoBusca } = await lerPrivacidade(id);
  if (!salvarHistoricoBusca) return;
  const atual = await lerHistoricoBusca(id);
  const semRepetir = atual.filter((t) => t.toLowerCase() !== limpo.toLowerCase());
  await gravar(id, "historico-busca", [limpo, ...semRepetir].slice(0, LIMITE_HISTORICO));
}

export const limparHistoricoBusca = (id: number) => gravar(id, "historico-busca", []);

// ----------------------------------------------------- Pesquisa do app

export type RespostaPesquisa = { respondidaEm: string } | null;

export async function lerPesquisa(id: number): Promise<RespostaPesquisa> {
  const r = await ler<{ respondidaEm: string | null }>(id, "pesquisa", { respondidaEm: null });
  return r.respondidaEm ? { respondidaEm: r.respondidaEm } : null;
}

export const marcarPesquisaRespondida = (id: number) =>
  gravar(id, "pesquisa", { respondidaEm: new Date().toISOString() });

// ---------------------------------------------- Código de confirmação (PIN)

// PIN de 4 dígitos que o cliente informa ao mecânico quando ele chega,
// para confirmar que é a pessoa certa (como no Uber).
//
// Sem tabela na API, o PIN é calculado a partir do id do cliente: o app do
// cliente mostra e o app do mecânico confere com a mesma conta. Serve para a
// demonstração; em produção o PIN deve ser gerado e conferido no servidor.
export function codigoConfirmacao(clienteId: number) {
  const texto = `mech-pin-${clienteId}`;
  let hash = 2166136261;
  for (let i = 0; i < texto.length; i++) {
    hash ^= texto.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return String(1000 + (Math.abs(hash) % 9000));
}
