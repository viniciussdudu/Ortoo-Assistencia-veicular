import AbasMech from "../../components/AbasMech";

// Barra de navegação do prestador (mecânico autônomo e oficina).
// O grupo "(prestador)" não muda as URLs: "/mecanico" continua sendo
// a tela inicial depois do login, como antes.
export default function LayoutPrestador() {
  return (
    <AbasMech
      abas={[
        {
          nome: "mecanico",
          titulo: "Chamados",
          descricao: "Chamados e disponibilidade",
          icone: "bell-outline",
          iconeAtivo: "bell-ring",
        },
        {
          nome: "servicos",
          titulo: "Serviços",
          descricao: "Meus serviços e preços",
          icone: "wrench-outline",
          iconeAtivo: "wrench",
        },
        {
          nome: "conta",
          titulo: "Perfil",
          descricao: "Perfil e configurações",
          icone: "account-circle-outline",
          iconeAtivo: "account-circle",
        },
      ]}
    />
  );
}
