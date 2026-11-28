const { test } = require("node:test");
const assert = require("node:assert/strict");
const db = require("../src/config/db");
const {
  atualizarDisponibilidade,
  cadastrarServico,
} = require("../src/controllers/prestadorControllers");

function resposta() {
  return {
    statusCode: 200,
    body: undefined,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

test("prestador salva a disponibilidade usando o usuário autenticado", async (t) => {
  const chamadas = [];
  t.mock.method(db, "execute", async (sql, params) => {
    chamadas.push({ sql, params });
    return sql.startsWith("SELECT") ? [[{ id: 8 }], undefined] : [{ affectedRows: 0 }, undefined];
  });

  const res = resposta();
  await atualizarDisponibilidade({ userId: 42, body: { disponivel: false } }, res, assert.fail);

  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body, { sucesso: true, disponivel: false });
  assert.deepEqual(chamadas[1].params, [false, 42]);
  assert.match(chamadas[1].sql, /WHERE usuario_id = \?/);
});

test("disponibilidade exige valor booleano e perfil existente", async (t) => {
  let consultas = 0;
  t.mock.method(db, "execute", async () => {
    consultas += 1;
    return [[], undefined];
  });

  const resInvalida = resposta();
  await atualizarDisponibilidade({ userId: 42, body: { disponivel: "false" } }, resInvalida, assert.fail);
  assert.equal(resInvalida.statusCode, 400);
  assert.equal(consultas, 0);

  const resSemPerfil = resposta();
  await atualizarDisponibilidade({ userId: 42, body: { disponivel: true } }, resSemPerfil, assert.fail);
  assert.equal(resSemPerfil.statusCode, 404);
  assert.equal(consultas, 1);
});

test("prestador cadastra serviço personalizado e cria categoria compartilhada", async (t) => {
  const chamadas = [];
  t.mock.method(db, "execute", async (sql, params) => {
    chamadas.push({ sql, params });
    if (sql.includes("FROM perfis_prestadores")) return [[{ id: 8 }], undefined];
    if (sql.includes("FROM categorias_servico")) return [[], undefined];
    if (sql.startsWith("INSERT INTO categorias_servico")) return [{ insertId: 31 }, undefined];
    if (sql.includes("FROM servicos_prestador")) return [[], undefined];
    if (sql.startsWith("INSERT INTO servicos_prestador")) return [{ insertId: 55 }, undefined];
    throw new Error(`Consulta inesperada: ${sql}`);
  });

  const res = resposta();
  await cadastrarServico(
    { userId: 42, body: { categoria_nome: "  Troca de correia  ", preco_base: 150 } },
    res,
    assert.fail,
  );

  assert.equal(res.statusCode, 201);
  assert.deepEqual(res.body, {
    id: 55,
    prestador_id: 8,
    categoria_id: 31,
    categoria_nome: "Troca de correia",
    preco_base: 150,
  });
  assert.deepEqual(chamadas[1].params, ["Troca de correia"]);
  assert.deepEqual(chamadas[2].params, ["Troca de correia", "Serviço cadastrado por prestador"]);
  assert.deepEqual(chamadas[4].params, [8, 31, 150]);
});

test("serviço duplicado na mesma categoria retorna conflito", async (t) => {
  const chamadas = [];
  t.mock.method(db, "execute", async (sql, params) => {
    chamadas.push({ sql, params });
    if (sql.includes("FROM perfis_prestadores")) return [[{ id: 8 }], undefined];
    if (sql.includes("FROM categorias_servico")) return [[{ id: 12, nome: "Pneu" }], undefined];
    if (sql.includes("FROM servicos_prestador")) return [[{ id: 90 }], undefined];
    throw new Error(`Consulta inesperada: ${sql}`);
  });

  const res = resposta();
  await cadastrarServico({ userId: 42, body: { categoria_id: 12, preco_base: 80 } }, res, assert.fail);

  assert.equal(res.statusCode, 409);
  assert.equal(chamadas.some((chamada) => chamada.sql.startsWith("INSERT")), false);
});

test("cadastro rejeita preço inválido antes de acessar o banco", async (t) => {
  let consultas = 0;
  t.mock.method(db, "execute", async () => {
    consultas += 1;
    return [[], undefined];
  });

  const res = resposta();
  await cadastrarServico({ userId: 42, body: { categoria_id: 12, preco_base: 0 } }, res, assert.fail);

  assert.equal(res.statusCode, 400);
  assert.equal(consultas, 0);
});
