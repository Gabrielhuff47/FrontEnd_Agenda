function hojeIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

async function carregarServicos(evento) {
  evento?.preventDefault();
  if (!validarCampos("#id-profissional")) {
    mostrarMensagem("#msg-servicos", "erro", "Informe o código do profissional.");
    return;
  }

  estado.servicoSelecionado = null;
  estado.horarioSelecionado = null;
  renderizarHorarios([]);
  limparMensagem("#msg-horarios");
  atualizarResumoEscolha();

  mostrarMensagem("#msg-servicos", "carregando", "Carregando serviços...");
  renderizarServicos([]);

  try {
    const dados = await api().listarServicos(Number($("#id-profissional").value));
    estado.servicos = dados.map((d) => new Servico(d));

    if (estado.servicos.length === 0) {
      mostrarMensagem("#msg-servicos", "vazio", "Este profissional ainda não tem serviços cadastrados.");
      return;
    }
    limparMensagem("#msg-servicos");
    renderizarServicos(estado.servicos);
  } catch (erro) {
    mostrarMensagem("#msg-servicos", "erro", erro.message);
  }
}

function selecionarServico(evento) {
  const botao = evento.target.closest(".card");
  if (!botao) return;

  const id = Number(botao.dataset.idServico);
  estado.servicoSelecionado = estado.servicos.find((s) => s.idServico === id) ?? null;
  estado.horarioSelecionado = null;

  marcarServicoSelecionado(id);
  renderizarHorarios([]);
  limparMensagem("#msg-horarios");
  atualizarResumoEscolha();
}

async function consultarHorarios(evento) {
  evento.preventDefault();

  if (!estado.servicoSelecionado) {
    mostrarMensagem("#msg-horarios", "erro", "Escolha um serviço primeiro.");
    return;
  }
  if (!validarCampos("#data-agendamento")) {
    mostrarMensagem("#msg-horarios", "erro", "Escolha uma data.");
    return;
  }

  const data = $("#data-agendamento").value;
  estado.horarioSelecionado = null;
  atualizarResumoEscolha();
  renderizarHorarios([]);
  mostrarMensagem("#msg-horarios", "carregando", "Consultando horários disponíveis...");
  bloquear("#btn-ver-horarios", true, "Consultando...");

  try {
    const resposta = await api().consultarDisponibilidade(
      estado.servicoSelecionado.idProfissional,
      estado.servicoSelecionado.idServico,
      data
    );

    if (resposta.horarios.length === 0) {
      mostrarMensagem("#msg-horarios", "vazio", "Nenhum horário disponível nesta data. Tente outro dia.");
      return;
    }
    mostrarMensagem("#msg-horarios", "sucesso", `${resposta.horarios.length} horário(s) disponível(is).`);
    renderizarHorarios(resposta.horarios);
  } catch (erro) {
    mostrarMensagem("#msg-horarios", "erro", erro.message);
  } finally {
    bloquear("#btn-ver-horarios", false);
  }
}

function selecionarHorario(evento) {
  const botao = evento.target.closest(".slot");
  if (!botao) return;
  estado.horarioSelecionado = botao.dataset.horario;
  marcarHorarioSelecionado(estado.horarioSelecionado);
  atualizarResumoEscolha();
}

async function confirmarAgendamento(evento) {
  evento.preventDefault();
  limparMensagem("#msg-agendamento");

  if (!estado.servicoSelecionado || !estado.horarioSelecionado) {
    mostrarMensagem("#msg-agendamento", "erro", "Escolha o serviço, a data e o horário antes de confirmar.");
    return;
  }
  if (!validarCampos("#nome-cliente", "#telefone-cliente")) {
    mostrarMensagem("#msg-agendamento", "erro", "Preencha seu nome e telefone.");
    return;
  }

  const pedido = {
    idProfissional: estado.servicoSelecionado.idProfissional,
    idServico: estado.servicoSelecionado.idServico,
    idCliente: CONFIG.idClienteAnonimo,
    nomeCliente: $("#nome-cliente").value.trim(),
    telefoneCliente: $("#telefone-cliente").value.trim(),
    data: $("#data-agendamento").value,
    horaInicio: `${estado.horarioSelecionado}:00`,
    usuarioAtualizacao: CONFIG.usuarioAtualizacao
  };

  mostrarMensagem("#msg-agendamento", "carregando", "Confirmando agendamento...");
  bloquear("#btn-confirmar", true, "Confirmando...");

  try {
    const criado = new Agendamento(await api().criarAgendamento(pedido));
    mostrarMensagem(
      "#msg-agendamento",
      "sucesso",
      `Agendamento #${criado.idAgendamento} confirmado para ${criado.dataFormatada()}, ${criado.periodo()}. Guarde este número para consultar depois.`
    );

    estado.horarioSelecionado = null;
    atualizarResumoEscolha();
    $("#id-agendamento").value = criado.idAgendamento;
    $("#form-disponibilidade").requestSubmit();
  } catch (erro) {
    mostrarMensagem("#msg-agendamento", "erro", erro.message);
  } finally {
    bloquear("#btn-confirmar", false);
  }
}

async function consultarAgendamento(evento) {
  evento.preventDefault();
  limparAgendamento();

  if (!validarCampos("#id-agendamento")) {
    mostrarMensagem("#msg-consulta", "erro", "Informe o número do agendamento.");
    return;
  }

  mostrarMensagem("#msg-consulta", "carregando", "Buscando agendamento...");
  try {
    const agendamento = new Agendamento(await api().obterAgendamento($("#id-agendamento").value));
    limparMensagem("#msg-consulta");
    renderizarAgendamento(agendamento, cancelarAgendamento);
  } catch (erro) {
    mostrarMensagem("#msg-consulta", erro.status === 404 ? "vazio" : "erro", erro.message);
  }
}

async function cancelarAgendamento(agendamento) {
  if (!window.confirm(`Cancelar o agendamento #${agendamento.idAgendamento}?`)) return;

  mostrarMensagem("#msg-consulta", "carregando", "Cancelando...");
  try {
    const atualizado = new Agendamento(
      await api().alterarSituacao(agendamento.idAgendamento, CONFIG.situacaoCancelado)
    );
    mostrarMensagem("#msg-consulta", "sucesso", "Agendamento cancelado.");
    renderizarAgendamento(atualizado, cancelarAgendamento);
  } catch (erro) {
    mostrarMensagem("#msg-consulta", "erro", erro.message);
  }
}

async function cadastrarServico(evento) {
  evento.preventDefault();
  limparMensagem("#msg-servico");

  if (!estado.usuario) {
    mostrarMensagem("#msg-servico", "erro", "Entre como profissional para cadastrar serviços.");
    $("#dialogo-login").showModal();
    return;
  }
  if (!validarCampos("#servico-descricao", "#servico-valor", "#servico-duracao", "#servico-tipo")) {
    mostrarMensagem("#msg-servico", "erro", "Preencha todos os campos corretamente.");
    return;
  }

  const dados = {
    descricao: $("#servico-descricao").value.trim(),
    valor: Number($("#servico-valor").value),
    duracaoMinutos: Number($("#servico-duracao").value),
    idProfissional: estado.usuario.idProfissional,
    idTipoServico: Number($("#servico-tipo").value),
    usuarioAtualizacao: estado.usuario.nome
  };

  mostrarMensagem("#msg-servico", "carregando", "Salvando serviço...");
  try {
    const salvo = new Servico(await api().criarServico(dados));
    mostrarMensagem("#msg-servico", "sucesso", `Serviço “${salvo.descricao}” cadastrado (${salvo.valorFormatado()}, ${salvo.duracaoTexto()}).`);
    $("#form-servico").reset();
    $("#servico-tipo").value = 1;
  } catch (erro) {
    mostrarMensagem("#msg-servico", "erro", erro.message);
  }
}

async function entrar(evento) {
  evento.preventDefault();
  if (!validarCampos("#login-usuario", "#login-senha")) {
    mostrarMensagem("#msg-login", "erro", "Informe usuário e senha.");
    return;
  }

  mostrarMensagem("#msg-login", "carregando", "Entrando...");
  try {
    const resposta = await api().login($("#login-usuario").value.trim(), $("#login-senha").value);
    estado.token = resposta.token;
    estado.usuario = {
      nome: resposta.nome,
      perfil: resposta.perfil,
      idProfissional: resposta.idProfissional
    };
    $("#form-login").reset();
    limparMensagem("#msg-login");
    $("#dialogo-login").close();
    atualizarCabecalho();
  } catch (erro) {
    mostrarMensagem("#msg-login", "erro", erro.message);
  }
}

function sair() {
  estado.token = null;
  estado.usuario = null;
  atualizarCabecalho();
}

function iniciar() {
  const hoje = hojeIso();
  $("#data-agendamento").min = hoje;
  $("#data-agendamento").value = hoje;
  atualizarCabecalho();

  document.querySelectorAll(".aba").forEach((aba) =>
    aba.addEventListener("click", () => ativarAba(aba.dataset.alvo))
  );

  $("#form-profissional").addEventListener("submit", carregarServicos);
  $("#id-profissional").addEventListener("change", carregarServicos);
  $("#lista-servicos").addEventListener("click", selecionarServico);
  $("#form-disponibilidade").addEventListener("submit", consultarHorarios);
  $("#lista-horarios").addEventListener("click", selecionarHorario);
  $("#form-agendamento").addEventListener("submit", confirmarAgendamento);
  $("#form-consulta").addEventListener("submit", consultarAgendamento);
  $("#form-servico").addEventListener("submit", cadastrarServico);

  $("#btn-abrir-login").addEventListener("click", () => $("#dialogo-login").showModal());
  $("#btn-cancelar-login").addEventListener("click", () => $("#dialogo-login").close());
  $("#form-login").addEventListener("submit", entrar);
  $("#btn-sair").addEventListener("click", sair);

  document.addEventListener("input", (e) => e.target.classList?.remove("invalido"));

  carregarServicos();
}

document.addEventListener("DOMContentLoaded", iniciar);
