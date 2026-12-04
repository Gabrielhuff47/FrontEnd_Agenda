// consultar.js - tela "Consultar Agenda": buscar, cancelar e remarcar pelo número

const formBusca = document.querySelector('#form-busca');
const campoNumero = document.querySelector('#numero');
const mensagem = document.querySelector('#mensagem');
const resultado = document.querySelector('#resultado');

const USUARIO = 'site';
const SITUACAO_CANCELADO = 5;

// ---------- Montagem do resultado ----------
function criarLinha(dl, rotulo, valor) {
  dl.append(criarElemento('dt', '', rotulo), criarElemento('dd', '', valor));
}

async function descobrirNomes(agendamento) {
  // o agendamento só guarda os IDs; buscamos os nomes para exibir
  let profissional = 'Profissional nº ' + agendamento.idProfissional;
  let servico = 'Serviço nº ' + agendamento.idServico;
  try {
    const profissionais = await listarProfissionais();
    const encontrado = profissionais.find((p) => p.idProfissional === agendamento.idProfissional);
    if (encontrado) profissional = encontrado.nome;

    const servicos = await listarServicos(agendamento.idProfissional);
    const achado = servicos.find((s) => s.idServico === agendamento.idServico);
    if (achado) servico = achado.descricao;
  } catch (erro) {
    // se falhar, mantém os números como texto alternativo
  }
  return { profissional, servico };
}

async function mostrarAgendamento(agendamento) {
  const nomes = await descobrirNomes(agendamento);
  const ativo = agendamento.idSituacao === 1 || agendamento.idSituacao === 2;

  const cartao = criarElemento('article', 'cartao-agendamento');
  cartao.dataset.id = agendamento.idAgendamento;
  cartao.dataset.profissional = agendamento.idProfissional;
  cartao.dataset.servico = agendamento.idServico;

  const cabecalho = criarElemento('header', 'cartao-cabecalho');
  cabecalho.append(
    criarElemento('h3', '', 'Agendamento nº ' + agendamento.idAgendamento),
    criarElemento('span', 'situacao situacao-' + agendamento.idSituacao, textoSituacao(agendamento.idSituacao))
  );

  const dl = criarElemento('dl', 'dados');
  criarLinha(dl, 'Cliente', agendamento.nomeCliente);
  criarLinha(dl, 'Telefone', formatarTelefone(somenteDigitos(agendamento.telefoneCliente)));
  criarLinha(dl, 'Profissional', nomes.profissional);
  criarLinha(dl, 'Serviço', nomes.servico);
  criarLinha(dl, 'Data', formatarDataBR(agendamento.data));
  criarLinha(dl, 'Horário', `${agendamento.horaInicio.slice(0, 5)} às ${agendamento.horaFim.slice(0, 5)}`);

  cartao.append(cabecalho, dl);

  if (ativo) {
    const acoes = criarElemento('div', 'acoes');
    acoes.append(
      criarElemento('button', 'botao-contorno remarcar', 'Remarcar'),
      criarElemento('button', 'botao-contorno cancelar', 'Cancelar agendamento')
    );
    cartao.append(acoes);
  } else {
    cartao.append(criarElemento('p', 'vazio', 'Este agendamento não pode mais ser alterado.'));
  }

  resultado.replaceChildren(cartao);
}

// ---------- Busca ----------
async function buscar(numero) {
  esconderMensagem(mensagem);
  resultado.replaceChildren();

  try {
    const agendamento = await obterAgendamento(numero);
    await mostrarAgendamento(agendamento);
  } catch (erro) {
    mostrarMensagem(mensagem, erro.message, 'erro');
  }
}

formBusca.addEventListener('submit', (evento) => {
  evento.preventDefault();

  const numero = campoNumero.value.trim();
  if (!numero) {
    mostrarMensagem(mensagem, 'Informe o número do agendamento.', 'erro');
    campoNumero.focus();
    return;
  }
  if (!/^\d+$/.test(numero) || Number(numero) <= 0) {
    mostrarMensagem(mensagem, 'O número do agendamento deve conter apenas dígitos.', 'erro');
    campoNumero.focus();
    return;
  }
  buscar(numero);
});

// ---------- Remarcar: formulário criado dinamicamente ----------
function abrirFormularioRemarcar(cartao) {
  if (cartao.querySelector('.form-remarcar')) return;

  const formulario = criarElemento('form', 'form-remarcar');
  formulario.noValidate = true;

  const campoData = criarElemento('div', 'campo');
  const rotuloData = criarElemento('label', '', 'Nova data');
  rotuloData.htmlFor = 'nova-data';
  const inputData = criarElemento('input');
  inputData.type = 'date';
  inputData.id = 'nova-data';
  inputData.min = dataParaISO(new Date());
  campoData.append(rotuloData, inputData);

  const campoHora = criarElemento('div', 'campo');
  const rotuloHora = criarElemento('label', '', 'Novo horário');
  rotuloHora.htmlFor = 'novo-horario';
  const selectHora = criarElemento('select');
  selectHora.id = 'novo-horario';
  selectHora.disabled = true;
  selectHora.append(new Option('Escolha a data primeiro', ''));
  campoHora.append(rotuloHora, selectHora);

  const botao = criarElemento('button', 'botao-dourado', 'Confirmar remarcação');
  botao.type = 'submit';

  formulario.append(campoData, campoHora, botao);
  cartao.append(formulario);

  inputData.addEventListener('change', async () => {
    selectHora.replaceChildren(new Option('Buscando horários...', ''));
    selectHora.disabled = true;
    if (!inputData.value) return;

    try {
      const resposta = await buscarHorarios(cartao.dataset.profissional, cartao.dataset.servico, inputData.value);
      selectHora.replaceChildren();
      if (resposta.horarios.length === 0) {
        selectHora.append(new Option('Nenhum horário disponível', ''));
        return;
      }
      selectHora.append(new Option('Selecione', ''));
      resposta.horarios.forEach((h) => selectHora.append(new Option(h, h)));
      selectHora.disabled = false;
    } catch (erro) {
      selectHora.replaceChildren(new Option('Erro ao buscar horários', ''));
      mostrarMensagem(mensagem, erro.message, 'erro');
    }
  });

  formulario.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    esconderMensagem(mensagem);

    if (!inputData.value || !selectHora.value) {
      mostrarMensagem(mensagem, 'Escolha a nova data e o novo horário.', 'erro');
      return;
    }

    try {
      const novo = await remarcarAgendamento(cartao.dataset.id, inputData.value, selectHora.value + ':00', USUARIO);
      await mostrarAgendamento(novo);
      mostrarMensagem(
        mensagem,
        `Agendamento remarcado! O novo número é ${novo.idAgendamento}. O anterior ficou como "Remarcado".`,
        'sucesso'
      );
    } catch (erro) {
      mostrarMensagem(mensagem, erro.message, 'erro');
    }
  });
}

// ---------- Delegação: botões criados dinamicamente ----------
resultado.addEventListener('click', async (evento) => {
  const cartao = evento.target.closest('.cartao-agendamento');
  if (!cartao) return;

  if (evento.target.matches('button.remarcar')) {
    abrirFormularioRemarcar(cartao);
  }

  if (evento.target.matches('button.cancelar')) {
    if (!window.confirm('Deseja realmente cancelar este agendamento?')) return;
    esconderMensagem(mensagem);

    try {
      const atualizado = await alterarSituacao(cartao.dataset.id, SITUACAO_CANCELADO, USUARIO);
      await mostrarAgendamento(atualizado);
      mostrarMensagem(mensagem, 'Agendamento cancelado com sucesso.', 'sucesso');
    } catch (erro) {
      mostrarMensagem(mensagem, erro.message, 'erro');
    }
  }
});
