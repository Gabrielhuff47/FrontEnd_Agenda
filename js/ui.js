const $ = (seletor) => document.querySelector(seletor);

function mostrarMensagem(seletor, tipo, texto) {
  const area = $(seletor);
  area.className = `msg msg--${tipo}`;
  area.textContent = texto;
  area.hidden = false;
}

function limparMensagem(seletor) {
  const area = $(seletor);
  area.hidden = true;
  area.textContent = "";
}

function bloquear(seletor, bloqueado, textoOcupado) {
  const botao = $(seletor);
  if (bloqueado) {
    botao.dataset.textoOriginal = botao.textContent;
    if (textoOcupado) botao.textContent = textoOcupado;
  } else if (botao.dataset.textoOriginal) {
    botao.textContent = botao.dataset.textoOriginal;
  }
  botao.disabled = bloqueado;
}

function criar(tag, classe, texto) {
  const el = document.createElement(tag);
  if (classe) el.className = classe;
  if (texto !== undefined) el.textContent = texto;
  return el;
}

function renderizarServicos(servicos) {
  const lista = $("#lista-servicos");
  lista.replaceChildren();

  servicos.forEach((servico) => {
    const item = criar("li");
    const botao = criar("button", "card");
    botao.type = "button";
    botao.dataset.idServico = servico.idServico;
    botao.setAttribute("aria-pressed", "false");
    botao.append(
      criar("span", "card__titulo", servico.descricao),
      criar("span", "card__detalhe", `${servico.valorFormatado()} · ${servico.duracaoTexto()}`)
    );
    item.append(botao);
    lista.append(item);
  });
}

function marcarServicoSelecionado(idServico) {
  document.querySelectorAll("#lista-servicos .card").forEach((botao) => {
    const ativo = Number(botao.dataset.idServico) === idServico;
    botao.classList.toggle("card--selecionado", ativo);
    botao.setAttribute("aria-pressed", String(ativo));
  });
}

function renderizarHorarios(horarios) {
  const lista = $("#lista-horarios");
  lista.replaceChildren();

  horarios.forEach((hhmm) => {
    const item = criar("li");
    const botao = criar("button", "slot", hhmm);
    botao.type = "button";
    botao.dataset.horario = hhmm;
    botao.setAttribute("aria-pressed", "false");
    item.append(botao);
    lista.append(item);
  });
}

function marcarHorarioSelecionado(hhmm) {
  document.querySelectorAll("#lista-horarios .slot").forEach((botao) => {
    const ativo = botao.dataset.horario === hhmm;
    botao.classList.toggle("slot--selecionado", ativo);
    botao.setAttribute("aria-pressed", String(ativo));
  });
}

function atualizarResumoEscolha() {
  const resumo = $("#resumo-escolha");
  const servico = estado.servicoSelecionado;
  const data = $("#data-agendamento").value;

  if (!servico || !estado.horarioSelecionado || !data) {
    resumo.hidden = true;
    return;
  }
  const [ano, mes, dia] = data.split("-");
  resumo.textContent =
    `${servico.descricao} (${servico.valorFormatado()}) em ${dia}/${mes}/${ano} às ${estado.horarioSelecionado}`;
  resumo.hidden = false;
}

function renderizarAgendamento(agendamento, aoCancelar) {
  const area = $("#resultado-consulta");
  area.replaceChildren();

  const caixa = criar("article", "detalhe");
  const lista = criar("dl");
  const linhas = [
    ["Número", `#${agendamento.idAgendamento}`],
    ["Cliente", agendamento.nomeCliente],
    ["Telefone", agendamento.telefoneCliente],
    ["Data", agendamento.dataFormatada()],
    ["Horário", agendamento.periodo()]
  ];
  linhas.forEach(([rotulo, valor]) => lista.append(criar("dt", "", rotulo), criar("dd", "", valor)));

  const situacao = criar("span", `situacao situacao--${agendamento.idSituacao}`, agendamento.situacaoTexto());
  const ddSituacao = criar("dd");
  ddSituacao.append(situacao);
  lista.append(criar("dt", "", "Situação"), ddSituacao);
  caixa.append(lista);

  if (agendamento.podeCancelar()) {
    const botao = criar("button", "btn btn--perigo", "Cancelar agendamento");
    botao.type = "button";
    botao.addEventListener("click", () => aoCancelar(agendamento));
    caixa.append(botao);
  }
  area.append(caixa);
}

function limparAgendamento() {
  $("#resultado-consulta").replaceChildren();
}

function ativarAba(idSecao) {
  document.querySelectorAll(".aba").forEach((aba) => {
    aba.classList.toggle("aba--ativa", aba.dataset.alvo === idSecao);
  });
  document.querySelectorAll("main > .painel").forEach((painel) => {
    painel.hidden = painel.id !== idSecao;
  });
}

function atualizarCabecalho() {
  const badge = $("#badge-modo");
  if (badge) {
    badge.textContent = CONFIG.usarMock ? "Dados simulados" : "API do TCC";
    badge.className = `badge ${CONFIG.usarMock ? "badge--mock" : "badge--api"}`;
  }

  const logado = Boolean(estado.usuario);
  $("#usuario-logado").hidden = !logado;
  $("#usuario-logado").textContent = logado ? `Olá, ${estado.usuario.nome}` : "";
  $("#btn-abrir-login").hidden = logado;
  $("#btn-sair").hidden = !logado;
}

function validarCampos(...seletores) {
  let valido = true;
  seletores.forEach((seletor) => {
    const campo = $(seletor);
    const ok = campo.value.trim() !== "" && campo.checkValidity();
    campo.classList.toggle("invalido", !ok);
    if (!ok) valido = false;
  });
  return valido;
}
