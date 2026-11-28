const express = require("express");
const db = require("../config/db");
const { requireAuth } = require("../middlewares/auth");

const prestadorController = require("../controllers/prestadorControllers");
const authController = require("../controllers/authController");
const userController = require("../controllers/userController");
const { pastaFotos, salvarFoto } = require("../controllers/fotoPerfilController");
const solicitacaoController = require("../controllers/solicitacaoController");
const paymentController = require("../controllers/paymentController");
const veiculoController = require("../controllers/veiculoController");
const chatController = require("../controllers/chatController");
const suporteController = require("../controllers/suporteController");

const router = express.Router();

// Rota de Status da API
router.get("/status", async (req, res) => {
  try {
    await db.execute("SELECT 1");
    return res.json({ status: "API Online", bancoConectado: true });
  } catch (error) {
    return res.status(500).json({ 
      status: "API Online", 
      bancoConectado: false, 
      erro: error.message 
    });
  }
});

// Rotas de Autenticação
router.post("/auth/cadastro", authController.register);
router.post("/auth/login", authController.login);
router.post("/auth/logout", authController.logout);
router.post("/auth/recuperar-senha", authController.recuperarSenha);

// Conversa vinculada ao atendimento: somente cliente e prestador participantes.
router.get("/solicitacoes/:id/chat", requireAuth, chatController.listarMensagens);
router.post("/solicitacoes/:id/chat", requireAuth, chatController.enviarMensagem);

// Rotas de Usuário / Perfil
router.get("/usuario/perfil", requireAuth, userController.getProfile);
router.put("/usuario/perfil", requireAuth, userController.updateProfile);
router.put("/usuario/perfil/foto", requireAuth, express.text({ limit: "7mb" }), salvarFoto);
router.use("/usuario/fotos", express.static(pastaFotos, {
  index: false,
  redirect: false,
  setHeaders(res) { res.setHeader("X-Content-Type-Options", "nosniff"); },
}));

// Rotas de Solicitações e Categorias
router.get("/categorias", solicitacaoController.listarCategorias);
router.post("/solicitacoes", requireAuth, solicitacaoController.criarSolicitacao);
router.get("/solicitacoes", requireAuth, solicitacaoController.listarSolicitacoesCliente);
router.patch("/solicitacoes/:id/cancelar", solicitacaoController.cancelarSolicitacao);

// Rotas de acompanhamento de solicitações
router.get("/solicitacoes/pendentes", requireAuth, solicitacaoController.listarPendentes);
router.get("/solicitacoes/:id", solicitacaoController.buscarPorId);
router.patch("/solicitacoes/:id/status", solicitacaoController.atualizarStatus);

// Rota para cancelar solicitações pendentes por cliente_id via POST
router.post("/solicitacoes/cancelar", async (req, res) => {
  const { cliente_id } = req.body;

  try {
    const query = `
      UPDATE solicitacoes 
      SET status = 'CANCELADO' 
      WHERE cliente_id = ? AND status IN ('PENDENTE', 'EM_ANDAMENTO');
    `;
    await db.query(query, [cliente_id]);
    
    return res.json({ mensagem: "Solicitação cancelada com sucesso." });
  } catch (error) {
    console.error("Erro ao cancelar solicitação:", error);
    return res.status(500).json({ erro: "Erro ao cancelar solicitação." });
  }
});

// Rotas de Prestadores
router.get("/prestadores", prestadorController.listarPrestadores);
router.put("/prestadores/localizacao", requireAuth, prestadorController.atualizarLocalizacao);
router.put("/prestadores/disponibilidade", requireAuth, prestadorController.atualizarDisponibilidade);
router.post("/servicos", requireAuth, prestadorController.cadastrarServico);

// Rota para listar prestadores por categoria de serviço
router.get("/prestadores/categoria/:categoria_id", async (req, res) => {
  const { categoria_id } = req.params;

  try {
    const query = `
      SELECT 
        p.id AS prestador_id,
        u.nome,
        u.telefone,
        p.nome_fantasia,
        p.latitude_atual,
        p.longitude_atual,
        sp.preco_base
      FROM servicos_prestador sp
      INNER JOIN perfis_prestadores p ON sp.prestador_id = p.id
      INNER JOIN usuarios u ON p.usuario_id = u.id
      WHERE sp.categoria_id = ? 
        AND p.disponivel = TRUE;
    `;

    const [prestadores] = await db.query(query, [categoria_id]);
    return res.json(prestadores);
  } catch (error) {
    console.error("Erro ao buscar prestadores:", error);
    return res.status(500).json({ erro: "Erro interno ao buscar prestadores." });
  }
});

// Rotas de Pagamento e Cartões
router.post("/pagamento/novo-cartao", paymentController.criarSetupIntent);
router.post("/pagamento/salvar-cartao", paymentController.salvarCartao);

// Permite buscar cartões tanto por query string (?usuario_id=1) quanto por route param (/1/cartoes)
router.get("/pagamento/:usuario_id/cartoes", paymentController.listarCartoes);
router.get("/pagamento/cartoes", paymentController.listarCartoes);

// Criar e cobrar transação
router.post("/pagamento/solicitar-transacao", paymentController.criarTransacao);
router.post("/pagamento/transacoes", paymentController.criarTransacao); // Alias para suportar ambas as chamadas
router.post("/pagamento/cobrar", paymentController.cobrarCartao);

//cadastro de veiculo
router.get("/veiculos", veiculoController.listarVeiculos);
router.post("/veiculos", veiculoController.criarVeiculo);
router.get("/veiculos/:id", veiculoController.obterVeiculo);
router.patch("/veiculos/:id/quilometragem", veiculoController.atualizarQuilometragem);
router.post("/veiculos/:id/manutencoes", veiculoController.registrarManutencao);

// Rotas de Suporte Geral ao Cliente/Prestador
router.get("/suporte/mensagens", requireAuth, suporteController.listarMensagens);
router.post("/suporte/mensagens", requireAuth, suporteController.enviarMensagem);

module.exports = router;
