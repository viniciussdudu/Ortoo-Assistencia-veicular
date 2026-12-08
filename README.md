# Projeto de Sistemas - 2026.2 | Universidade Federal do Tocantins - Palmas

### Curso: Bacharelado em Ciência da Computação

### Professor: Edeilson Milhomem da Silva

### Time: Vinicius Eduardo De Sousa Silveira, Arthur Pereira Bispo, Klaus Henrique Otaviano Souza, Daniel Vinicius Da Silva, Samara Coelho da Silva, Thiago Soares Ribeiro Nunes De Carvalho

# Mech: Assistência veicular

<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="Front-end/assets/images/marca/mech-completa.png" />
    <img src="Front-end/assets/images/marca/mech-completa-claro.png" alt="Logo Mech" width="280" />
  </picture>
  <p><strong>Mobilidade, segurança e resposta rápida na palma da sua mão.</strong></p>
</div>

> **Mobilidade, segurança e resposta rápida na palma da sua mão.**

O **Mech: Assistência veicular** é uma plataforma de assistência sob demanda que conecta, por meio da geolocalização em tempo real, motoristas em situações de emergência a prestadores de serviços automotivos próximos, sem mensalidades ou contratos engessados.

## Executar o projeto

Consulte o [guia para executar o projeto](Docs/Como_Executar.md).

---

##  O Problema

Imprevistos no trânsito — como pneu furado, falta de combustível (pane seca), bateria descarregada ou falhas mecânicas — geram alto estresse e vulnerabilidade para os condutores. O modelo tradicional de assistência veicular enfrenta sérios gargalos:

* ** Demora no atendimento:** Longos períodos de espera por guinchos ou mecânicos sem estimativa precisa.
* ** Burocracia e Custos Fixos:** Obrigatoriedade de assinaturas mensais ou anuais em seguros e associações, mesmo para quem raramente utiliza o serviço.
* ** Falta de Transparência:** Dificuldade em rastrear a localização do prestador em tempo real e incerteza sobre os prazos de chegada.

O **Mech: Assistência veicular** resolve essa dor ao transformar a assistência em um serviço moderno **sob demanda (*pay-per-use*)**, acionado diretamente pelo smartphone.

---

##  Quem Nós Somos

Somos uma solução tecnológica focada em **mobilidade, segurança e eficiência**. Atuamos como a ponte inteligente entre quem precisa de socorro imediato nas ruas e os profissionais capacitados para resolver o problema, utilizando geolocalização precisa para otimizar o tempo de resposta e reduzir custos operacionais.

---

##  Público-Alvo

Nossa plataforma atende de forma integrada às duas pontas do ecossistema:

###  Usuários & Condutores
* **Condutores sem seguro:** Donos de carros e motos que não possuem apólice tradicional.
* **Motoristas de aplicativo e entregadores:** Profissionais que dependem do veículo e não podem perder tempo de trabalho parados.
* **Viajantes e motoristas casuais:** Pessoas que buscam previsibilidade, segurança e ajuda rápida em viagens ou deslocamentos diários.

###  Prestadores de Serviço
* Guinchos autônomos, chaveiros, mecânicos móveis, borracharias e socorristas de bateria que desejam expandir sua cartela de clientes e rentabilizar horários ociosos.

---

## 👥 Equipe de Desenvolvimento

| Integrante | GitHub |
| :--- | :--- |
| **Vinicius Silveira** | [@viniciussdudu](https://github.com/viniciussdudu) |
| **Arthur Bispo** | [@bispo047](https://github.com/bispo047) |
| **Klaus** | [@Klaus1215](https://github.com/Klaus1215) |
| **Thiago Soares** | [@Soares314](https://github.com/Soares314) |
| **Daniel Vinicius** | [@DrEggman00](https://github.com/DrEggman00) |
| **Samara Coelho** | [@SamaraCdS-UFT](https://github.com/SamaraCdS-UFT) |

---

| Recurso | Onde acessar |
|---|---|
| **Vídeo do pitch Desafio Supernova** | [Assistir ao pitch](https://www.youtube.com/watch?v=LCB_4JCf6Do) |
| **Landing page** | [Página do projeto](https://mechassistenciaveicular.com.br/) |
| **Configuração e execução local** | [Guia de instalação](/Docs/Como_Executar.md) |
| **Apresentação comercial** | [Ver apresentação](/Docs/Apresentação-Mech.pdf) |
| **Apresentação técnica** | [Ver apresentação](https://youtu.be/mdJc_GotMmo) |
| **APK do projeto** | [Mech: Assistência veicular](https://github.com/viniciussdudu/Ortoo-Assistencia-veicular/releases/tag/V1.0.0) |


## Testes automatizados

Os testes unitários do servidor usam o test runner nativo do Node.js e simulam o banco de dados, sem precisar conectar ao MySQL:

```bash
cd Server
npm test
```

Os testes cobrem atualização de perfil, suporte, disponibilidade do prestador e cadastro de serviços.
