# Guia técnico do Mech: Assistência veicular

Este guia apresenta a estrutura do projeto, o caminho percorrido pelos dados e os passos para executar e testar o aplicativo localmente.

## Visão geral

O Mech: Assistência veicular tem três partes principais:

1. **Aplicativo** — `Front-end/`: React Native com Expo SDK 54 e Expo Router. A pasta `app/` contém as telas; `src/services/api.ts` concentra as chamadas à API.
2. **Servidor** — `Server/`: API HTTP com Express. `src/routes/api.js` registra as rotas, os middlewares validam autenticação e os controladores implementam as regras do sistema.
3. **Banco de dados** — MySQL. O esquema inicial está em `Server/database/ortoo_db.sql`; alterações posteriores podem estar em `Server/database/migrations/`.

```mermaid
flowchart LR
    U[Aplicativo Expo] -->|HTTP/JSON e token| R[Rotas Express]
    R --> A[Autenticação JWT]
    R --> C[Controladores]
    C --> D[(MySQL)]
    C --> P[Stripe]
```

O aplicativo não acessa o banco diretamente. Ele envia pedidos HTTP para o servidor, que valida os dados e executa as operações no MySQL.

## Fluxo de uma requisição

1. Uma tela chama uma função em `Front-end/src/services/api.ts`.
2. O cliente HTTP lê o endereço configurado em `EXPO_PUBLIC_API_URL` e anexa o token salvo na sessão quando a rota exige autenticação.
3. O servidor recebe a chamada em `Server/src/index.js` e encaminha `/api/...` para `Server/src/routes/api.js`.
4. Quando necessário, o middleware `requireAuth` valida o token e define `req.userId`.
5. O controlador consulta ou altera o banco por meio de `Server/src/config/db.js`.
6. O servidor responde em JSON e a tela atualiza o estado apresentado ao usuário.

## Principais fluxos do produto

- **Conta e perfil:** cadastro, login, edição de dados, foto e preferências do usuário.
- **Assistência:** o cliente escolhe uma categoria e um prestador disponível; a solicitação guarda categoria, prestador, localização, descrição e estado do atendimento.
- **Prestador:** o mecânico mantém a lista de serviços e preços, atualiza sua disponibilidade e acompanha solicitações. Um serviço escrito manualmente vira uma categoria compartilhada, que os clientes também podem selecionar.
- **Atendimento:** cliente e prestador acompanham o estado da solicitação e conversam pelo chat vinculado a ela.
- **Veículos e pagamentos:** dados do veículo ficam no servidor; operações de cartão e cobrança usam a integração Stripe.
- **Suporte:** mensagens ficam associadas ao usuário; o servidor pode responder automaticamente a alguns assuntos conhecidos.

## Executar localmente

### 1. Preparar o banco e o servidor

1. Inicie o MySQL.
2. Copie `Server/.env.example` para `Server/.env` e preencha usuário, senha, nome do banco e chaves necessárias. Não compartilhe esse arquivo.
3. Instale as dependências e importe o esquema inicial:

   ```bash
   cd Server
   npm install
   npm run db:import
   npm start
   ```

   O servidor usa a porta definida por `PORT` em `Server/.env`; sem essa variável, usa a porta `3001`. A URL de verificação é `/api/status`.

### 2. Preparar o aplicativo

1. Copie `Front-end/.env.example` para `Front-end/.env`.
2. Defina `EXPO_PUBLIC_API_URL` como `http://<IP-DA-MÁQUINA>:<PORTA>/api`, usando a mesma porta do servidor. Em um celular físico, use o endereço IPv4 da máquina que executa o servidor; `localhost` aponta para o próprio celular.
3. Instale as dependências e inicie o Expo:

   ```bash
   cd Front-end
   npm install
   npm start
   ```

As dependências Expo devem permanecer compatíveis com o SDK 54 definido no `Front-end/package.json` e no `Front-end/package-lock.json`.

## Banco de dados e mudanças de esquema

- `Server/database/ortoo_db.sql` define as tabelas principais. Ele usa `CREATE TABLE IF NOT EXISTS` na maioria delas, mas a tabela `usuarios` não tem essa proteção; por isso, `npm run db:import` deve ser usado na primeira configuração de um banco vazio, não para atualizar um banco já existente.
- `Server/database/migrations/` contém alterações incrementais feitas depois do esquema inicial. Ao preparar um banco já existente, confira e aplique as migrações pendentes na ordem indicada pelos nomes dos arquivos.
- `Server/database/seed_dev.sql` e `Server/database/seed_chat_test.sql` são arquivos de dados de desenvolvimento/teste; confira o conteúdo antes de executá-los em qualquer banco com dados importantes.
- Fotos de perfil são armazenadas em `Server/uploads/perfis`; preserve essa pasta junto com o banco ao mover uma instalação que contenha fotos.

## Testes automatizados

Os testes unitários do servidor usam o `node:test` e substituem as chamadas ao banco por respostas simuladas. Eles não precisam de MySQL nem de credenciais reais.

```bash
cd Server
npm test
```

Os arquivos ficam em `Server/test/`. A cobertura atual inclui atualização de perfil, suporte, disponibilidade do prestador e cadastro de serviços. Ao adicionar uma regra a um controlador, acrescente testes para o caminho válido e para entradas inválidas ou conflitos.

## Onde alterar cada parte

| Objetivo | Local principal |
| --- | --- |
| Criar ou editar uma tela | `Front-end/app/` |
| Adicionar uma chamada HTTP no aplicativo | `Front-end/src/services/api.ts` |
| Registrar uma rota | `Server/src/routes/api.js` |
| Implementar regra de negócio | `Server/src/controllers/` |
| Validar autenticação | `Server/src/middlewares/auth.js` |
| Alterar estrutura do banco | `Server/database/ortoo_db.sql` ou uma migração nova |
| Criar ou atualizar testes de servidor | `Server/test/` |
