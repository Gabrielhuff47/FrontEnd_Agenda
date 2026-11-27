const CONFIG = {
  apiBaseUrl: "http://localhost:5192",
  usarMock: true,
  idClienteAnonimo: 1,
  usuarioAtualizacao: "web",
  situacoes: {
    1: "Agendado",
    2: "Confirmado",
    3: "Finalizado",
    4: "Remarcado",
    5: "Cancelado"
  },
  situacaoCancelado: 5
};

const estado = {
  token: null,
  usuario: null,
  servicos: [],
  servicoSelecionado: null,
  horarioSelecionado: null
};

(function lerParametrosDaUrl() {
  const parametro = new URLSearchParams(window.location.search).get("mock");
  if (parametro === "0") CONFIG.usarMock = false;
  if (parametro === "1") CONFIG.usarMock = true;
})();
