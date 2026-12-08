import AbasMech from "../../components/AbasMech";

// Barra de navegação do cliente. O grupo "(cliente)" não muda as URLs:
// "/home", "/busca" e "/veiculo" continuam funcionando em qualquer push.
export default function LayoutCliente() {
  return (
    <AbasMech
      abas={[
        {
          nome: "home",
          titulo: "Assistência",
          descricao: "Pedir assistência",
          icone: "lifebuoy",
          iconeAtivo: "lifebuoy",
        },
        {
          nome: "busca",
          titulo: "Buscar",
          descricao: "Buscar oficinas e mecânicos",
          icone: "magnify",
          iconeAtivo: "store-search",
        },
        {
          nome: "veiculo",
          titulo: "Meu veículo",
          descricao: "Acompanhamento do veículo",
          icone: "car-outline",
          iconeAtivo: "car",
        },
      ]}
    />
  );
}
