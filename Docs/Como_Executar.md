# Como executar o Mech: Assistência veicular

Este guia prepara o MySQL, inicia a API e conecta o aplicativo à API local.

## Pré-requisitos

- Node.js e npm instalados.
- MySQL instalado e em execução.
- Acesso à rede entre o dispositivo que executará o app e a máquina que executará a API.

## 1. Configurar e iniciar o servidor

1. Copie `Server/.env.example` para `Server/.env`.
2. Preencha em `Server/.env` os dados de conexão do MySQL e, se for testar pagamentos, a chave secreta do Stripe. Não compartilhe esse arquivo.
3. Inicie o terminal na pasta `Server` e execute:

   ```bash
   npm install
   npm run db:import
   npm run dev
   ```

`npm run db:import` cria o banco e as tabelas iniciais. Use-o na primeira configuração de um banco vazio. Para um banco já existente, não importe o esquema novamente: confira as migrações pendentes em `Server/database/migrations/`.

O servidor usa o valor de `PORT` em `Server/.env`. O arquivo de exemplo define a porta `3000`; sem `PORT`, o padrão do código é `3001`. A API fica em `/api`. Confira se servidor e banco estão acessíveis em `http://<HOST>:<PORT>/api/status`.

## 2. Configurar e iniciar o aplicativo

1. Copie `Front-end/.env.example` para `Front-end/.env`.
2. Configure `EXPO_PUBLIC_API_URL` para apontar à API, usando a mesma porta definida no servidor. Exemplo:

   ```env
   EXPO_PUBLIC_API_URL=http://192.168.1.50:3000/api
   ```

   Troque `192.168.1.50` pelo IPv4 da máquina que está executando a API. Em um celular físico, não use `localhost`: esse endereço apontaria para o próprio celular. O computador e o celular precisam estar na mesma rede ou ter conexão entre si.

3. Em outro terminal, inicie a pasta `Front-end` e execute:

   ```bash
   npm install
   npx expo start
   ```

4. Abra o projeto pelo QR code no Expo Go ou escolha um emulador/navegador pelas opções exibidas no terminal.

## Problemas comuns

- **O app não conecta à API:** confira o endereço, a porta e se `EXPO_PUBLIC_API_URL` termina em `/api`.
- **O servidor não conecta ao MySQL:** confira se o MySQL está em execução e se `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` e `DB_PORT` estão corretos.
- **A API responde que não encontrou uma tabela:** confirme que o banco foi preparado e que as migrações necessárias foram aplicadas.
- **O Expo tenta instalar outra versão:** execute os comandos dentro de `Front-end`, onde está o `package.json` do app com Expo SDK 54.
