class ApiError extends Error {
  constructor(mensagem, status = 0) {
    super(mensagem);
    this.name = "ApiError";
    this.status = status;
  }
}

function mensagemDeErro(corpo, status) {
  if (corpo && typeof corpo === "object") {
    if (corpo.mensagem) return corpo.mensagem;
    if (corpo.errors) {
      const primeira = Object.values(corpo.errors).flat()[0];
      if (primeira) return primeira;
    }
    if (corpo.message) return corpo.message;
  }
  if (status === 401) return "Sessão expirada ou credenciais inválidas.";
  if (status === 403) return "Você não tem permissão para esta ação.";
  if (status === 404) return "Registro não encontrado.";
  return `Erro inesperado (código ${status}).`;
}

async function requisitar(caminho, { metodo = "GET", corpo, autenticado = false } = {}) {
  const cabecalhos = { Accept: "application/json" };
  if (corpo !== undefined) cabecalhos["Content-Type"] = "application/json";
  if (autenticado && estado.token) cabecalhos.Authorization = `Bearer ${estado.token}`;

  let resposta;
  try {
    resposta = await fetch(CONFIG.apiBaseUrl + caminho, {
      method: metodo,
      headers: cabecalhos,
      body: corpo !== undefined ? JSON.stringify(corpo) : undefined
    });
  } catch (erro) {
    throw new ApiError(
      "Não foi possível conectar ao servidor. Verifique se o backend está em execução e se o CORS está liberado."
    );
  }

  const texto = await resposta.text();
  let json = null;
  try { json = texto ? JSON.parse(texto) : null; } catch {  }

  if (!resposta.ok) throw new ApiError(mensagemDeErro(json, resposta.status), resposta.status);
  return json;
}

const ApiReal = {
  login: (login, senha) =>
    requisitar("/auth/login", { metodo: "POST", corpo: { login, senha } }),
  listarServicos: (idProfissional) =>
    requisitar(`/servicos?idProfissional=${encodeURIComponent(idProfissional)}`),
  consultarDisponibilidade: (idProfissional, idServico, data) =>
    requisitar(
      `/disponibilidade?idProfissional=${idProfissional}&idServico=${idServico}&data=${data}`
    ),
  criarAgendamento: (dados) =>
    requisitar("/agendamento", { metodo: "POST", corpo: dados }),
  obterAgendamento: (id) => requisitar(`/agendamento/${encodeURIComponent(id)}`),
  alterarSituacao: (id, idSituacao) =>
    requisitar(`/agendamento/${encodeURIComponent(id)}/situacao`, {
      metodo: "PATCH",
      corpo: { idSituacao, usuarioAtualizacao: CONFIG.usuarioAtualizacao }
    }),
  criarServico: (dados) =>
    requisitar(encodeURI("/serviço"), { metodo: "POST", corpo: dados, autenticado: true })
};

const ApiMock = (() => {
  const espera = (ms = 450) => new Promise((resolver) => setTimeout(resolver, ms));

  const banco = {
    proximoServico: 4,
    proximoAgendamento: 101,
    servicos: [
      { idServico: 1, descricao: "Corte feminino", valor: 80, duracaoMinutos: 60, idProfissional: 1, idTipoServico: 1 },
      { idServico: 2, descricao: "Manicure", valor: 35, duracaoMinutos: 45, idProfissional: 1, idTipoServico: 2 },
      { idServico: 3, descricao: "Design de sobrancelha", valor: 40, duracaoMinutos: 30, idProfissional: 1, idTipoServico: 3 }
    ],
    expediente: [[540, 720], [780, 1080]],
    diasAtendidos: [1, 2, 3, 4, 5, 6],
    agendamentos: []
  };

  const paraMinutos = (hhmm) => { const [h, m] = hhmm.split(":").map(Number); return h * 60 + m; };
  const paraHHmm = (min) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;

  function diaDaSemana(dataIso) {
    const [a, m, d] = dataIso.split("-").map(Number);
    return new Date(a, m - 1, d).getDay();
  }

  function horariosLivres(idProfissional, idServico, data) {
    const servico = banco.servicos.find((s) => s.idServico === Number(idServico));
    if (!servico || servico.idProfissional !== Number(idProfissional)) {
      throw new ApiError("Serviço não encontrado para este profissional.", 404);
    }
    if (!banco.diasAtendidos.includes(diaDaSemana(data))) return [];

    const ocupados = banco.agendamentos.filter(
      (a) => a.idProfissional === Number(idProfissional) && a.data === data && a.idSituacao !== 4 && a.idSituacao !== 5
    );
    const agora = new Date();
    const hoje = `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, "0")}-${String(agora.getDate()).padStart(2, "0")}`;
    const minutosAgora = agora.getHours() * 60 + agora.getMinutes();

    const livres = [];
    for (const [inicio, fim] of banco.expediente) {
      for (let t = inicio; t + servico.duracaoMinutos <= fim; t += 30) {
        if (data < hoje || (data === hoje && t <= minutosAgora)) continue;
        const colide = ocupados.some((o) => paraMinutos(o.horaInicio) < t + servico.duracaoMinutos && paraMinutos(o.horaFim) > t);
        if (!colide) livres.push(paraHHmm(t));
      }
    }
    return livres;
  }

  return {
    async login(login, senha) {
      await espera();
      if (login !== "admin" || senha !== "123") throw new ApiError("Usuário ou senha inválidos.", 401);
      return { token: "token-simulado", perfil: "Profissional", nome: "Profissional Demo", idProfissional: 1, isAdmin: true };
    },
    async listarServicos(idProfissional) {
      await espera();
      return banco.servicos.filter((s) => s.idProfissional === Number(idProfissional)).map((s) => ({ ...s }));
    },
    async consultarDisponibilidade(idProfissional, idServico, data) {
      await espera();
      return { data, horarios: horariosLivres(idProfissional, idServico, data) };
    },
    async criarAgendamento(dados) {
      await espera();
      const disponiveis = horariosLivres(dados.idProfissional, dados.idServico, dados.data);
      const inicio = dados.horaInicio.slice(0, 5);
      if (!disponiveis.includes(inicio)) throw new ApiError("Falha no agendamento, horário indisponível.", 409);

      const servico = banco.servicos.find((s) => s.idServico === Number(dados.idServico));
      const novo = {
        idAgendamento: banco.proximoAgendamento++,
        idProfissional: dados.idProfissional,
        idServico: dados.idServico,
        idCliente: dados.idCliente,
        nomeCliente: dados.nomeCliente,
        telefoneCliente: dados.telefoneCliente,
        data: dados.data,
        horaInicio: `${inicio}:00`,
        horaFim: `${paraHHmm(paraMinutos(inicio) + servico.duracaoMinutos)}:00`,
        idSituacao: 1,
        usuarioAtualizacao: dados.usuarioAtualizacao
      };
      banco.agendamentos.push(novo);
      return { ...novo };
    },
    async obterAgendamento(id) {
      await espera();
      const achado = banco.agendamentos.find((a) => a.idAgendamento === Number(id));
      if (!achado) throw new ApiError("Agendamento não encontrado.", 404);
      return { ...achado };
    },
    async alterarSituacao(id, idSituacao) {
      await espera();
      const achado = banco.agendamentos.find((a) => a.idAgendamento === Number(id));
      if (!achado) throw new ApiError("Agendamento não encontrado.", 404);
      if (achado.idSituacao > 2) throw new ApiError("Agendamento já está cancelado, finalizado ou remarcado.", 422);
      achado.idSituacao = idSituacao;
      return { ...achado };
    },
    async criarServico(dados) {
      await espera();
      if (!estado.token) throw new ApiError("Faça login para cadastrar serviços.", 401);
      const novo = { ...dados, idServico: banco.proximoServico++ };
      banco.servicos.push(novo);
      return { ...novo };
    }
  };
})();

function api() {
  return CONFIG.usarMock ? ApiMock : ApiReal;
}
