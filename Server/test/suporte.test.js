const { test } = require("node:test");
const assert = require("node:assert/strict");
const db = require("../src/config/db");
const { enviarMensagem, listarMensagens } = require("../src/controllers/suporteController");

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

test("suporte salva a mensagem e envia resposta automática para tema conhecido", async (t) => {
  const chamadas = [];
  t.mock.method(db, "query", async (sql, params) => {
    chamadas.push({ sql, params });
    return [{ insertId: chamadas.length }, undefined];
  });

  const res = resposta();
  await enviarMensagem(
    { userId: 23, body: { conteudo: "  Preciso de ajuda com pagamentos  " } },
    res,
    assert.fail,
  );

  assert.equal(res.statusCode, 201);
  assert.equal(res.body.conteudo, "Preciso de ajuda com pagamentos");
  assert.equal(chamadas.length, 2);
  assert.match(chamadas[0].sql, /VALUES \(\?, 'USUARIO', \?\)/);
  assert.deepEqual(chamadas[0].params, [23, "Preciso de ajuda com pagamentos"]);
  assert.match(chamadas[1].sql, /VALUES \(\?, 'SUPORTE', \?\)/);
});

test("suporte rejeita mensagem vazia, corpo ausente ou conteúdo que não seja texto", async (t) => {
  let consultas = 0;
  t.mock.method(db, "query", async () => {
    consultas += 1;
    return [[], undefined];
  });

  for (const body of [undefined, {}, { conteudo: "   " }, { conteudo: 123 }]) {
    const res = resposta();
    await enviarMensagem({ userId: 23, body }, res, assert.fail);
    assert.equal(res.statusCode, 400);
  }

  assert.equal(consultas, 0);
});

test("suporte rejeita mensagens acima do limite do app", async (t) => {
  let consultas = 0;
  t.mock.method(db, "query", async () => {
    consultas += 1;
    return [[], undefined];
  });

  const res = resposta();
  await enviarMensagem({ userId: 23, body: { conteudo: "a".repeat(501) } }, res, assert.fail);

  assert.equal(res.statusCode, 400);
  assert.equal(consultas, 0);
});

test("histórico do suporte consulta apenas o usuário autenticado", async (t) => {
  const linhas = [{ id: 4, usuario_id: 23, remetente_tipo: "USUARIO", conteudo: "Oi" }];
  let chamada;
  t.mock.method(db, "query", async (sql, params) => {
    chamada = { sql, params };
    return [linhas, undefined];
  });

  const res = resposta();
  await listarMensagens({ userId: 23 }, res, assert.fail);

  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body, linhas);
  assert.deepEqual(chamada.params, [23]);
  assert.match(chamada.sql, /WHERE usuario_id = \?/);
});
