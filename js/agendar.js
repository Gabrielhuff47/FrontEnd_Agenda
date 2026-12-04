// agendar.js - tela "Agendar horário": profissional -> serviço -> data/hora

const estado = {
  profissional: null, // { id, nome }
  servico: null, // { id, descricao, valor, duracao }
  data: null, // 'yyyy-MM-dd'
  hora: null, // 'HH:mm'
  disponibilidade: null, // { 'yyyy-MM-dd': ['09:00', ...] } do mês exibido (null = ainda não carregada)
  mes: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
};

const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const DIAS_SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

const form = document.querySelector('#form-agendamento');
const blocoProfissional = document.querySelector('#bloco-profissional');
const blocoServico = document.querySelector('#bloco-servico');
const calendario = document.querySelector('#calendario');
const tituloMes = document.querySelector('#mes-atual');
const botaoMesAnterior = document.querySelector('#mes-anterior');
const botaoMesProximo = document.querySelector('#mes-proximo');
const blocoHorarios = document.querySelector('#bloco-horarios');
const listaHorarios = document.querySelector('#horarios');
const campoNome = document.querySelector('#nome-cliente');
const campoTelefone = document.querySelector('#telefone-cliente');
const mensagem = document.querySelector('#mensagem');
const botaoConfirmar = document.querySelector('#botao-confirmar');

const avisoCalendario = document.querySelector('#aviso-calendario');

let contadorBuscaHorarios = 0; // evita que uma resposta antiga sobrescreva a nova
let contadorBuscaMes = 0;

// ---------- Auxiliares de tela ----------
function mostrarAviso(container, texto) {
  container.querySelectorAll('.vazio').forEach((p) => p.remove());
  container.append(criarElemento('p', 'vazio', texto));
}

function limparItens(container, seletor) {
  container.querySelectorAll(seletor).forEach((el) => el.remove());
}

function atualizarResumo() {
  document.querySelector('#resumo-profissional').textContent = estado.profissional ? estado.profissional.nome : '—';
  document.querySelector('#resumo-servico').textContent = estado.servico ? estado.servico.descricao : '—';
  document.querySelector('#resumo-data').textContent = estado.data ? formatarDataBR(estado.data) : '—';
  document.querySelector('#resumo-horario').textContent = estado.hora || '—';
  document.querySelector('#resumo-total').textContent = estado.servico ? formatarMoeda(estado.servico.valor) : 'R$ 0,00';
}

// ---------- Passo 1: profissionais ----------
async function carregarProfissionais() {
  try {
    const profissionais = await listarProfissionais();
    limparItens(blocoProfissional, '.vazio');

    if (profissionais.length === 0) {
      mostrarAviso(blocoProfissional, 'Nenhum profissional cadastrado.');
      return;
    }

    profissionais.forEach((p) => {
      const radio = criarElemento('input');
      radio.type = 'radio';
      radio.name = 'profissional';
      radio.id = 'prof-' + p.idProfissional;
      radio.value = p.idProfissional;

      const rotulo = criarElemento('label', 'profissional');
      rotulo.htmlFor = radio.id;
      rotulo.append(
        criarElemento('span', 'avatar', p.nome.charAt(0).toUpperCase()),
        criarElemento('strong', '', p.nome.split(' ')[0]),
        criarElemento('small', '', 'Profissional')
      );
      rotulo.dataset.nome = p.nome;

      blocoProfissional.append(radio, rotulo);
    });
  } catch (erro) {
    limparItens(blocoProfissional, '.vazio');
    mostrarAviso(blocoProfissional, erro.message);
  }
}

// ---------- Passo 2: serviços ----------
async function carregarServicos(idProfissional) {
  limparItens(blocoServico, 'input, label');
  mostrarAviso(blocoServico, 'Carregando serviços...');

  try {
    const servicos = await listarServicos(idProfissional);
    limparItens(blocoServico, '.vazio');

    if (servicos.length === 0) {
      mostrarAviso(blocoServico, 'Este profissional ainda não tem serviços cadastrados.');
      return;
    }

    servicos.forEach((s) => {
      const radio = criarElemento('input');
      radio.type = 'radio';
      radio.name = 'servico';
      radio.id = 'srv-' + s.idServico;
      radio.value = s.idServico;

      const rotulo = criarElemento('label', 'servico');
      rotulo.htmlFor = radio.id;

      const info = criarElemento('span', 'servico-info');
      info.append(
        criarElemento('strong', '', s.descricao),
        criarElemento('small', '', `${formatarMoeda(s.valor)} · ${s.duracaoMinutos} min`)
      );
      rotulo.append(criarElemento('span', 'icone', s.descricao.charAt(0).toUpperCase()), info);

      // guarda os dados no próprio elemento para usar quando for selecionado
      radio.dataset.descricao = s.descricao;
      radio.dataset.valor = s.valor;
      radio.dataset.duracao = s.duracaoMinutos;

      blocoServico.append(radio, rotulo);
    });
  } catch (erro) {
    limparItens(blocoServico, '.vazio');
    mostrarAviso(blocoServico, erro.message);
  }
}

// ---------- Passo 3: calendário ----------
function renderizarCalendario() {
  calendario.replaceChildren();
  tituloMes.textContent = `${MESES[estado.mes.getMonth()]} ${estado.mes.getFullYear()}`;

  DIAS_SEMANA.forEach((nome) => calendario.append(criarElemento('span', 'semana', nome)));

  const primeiroDiaSemana = estado.mes.getDay();
  for (let i = 0; i < primeiroDiaSemana; i++) calendario.append(criarElemento('span', 'dia-vazio'));

  const hoje = dataParaISO(new Date());
  const totalDias = new Date(estado.mes.getFullYear(), estado.mes.getMonth() + 1, 0).getDate();

  for (let dia = 1; dia <= totalDias; dia++) {
    const iso = dataParaISO(new Date(estado.mes.getFullYear(), estado.mes.getMonth(), dia));

    const radio = criarElemento('input');
    radio.type = 'radio';
    radio.name = 'dia';
    radio.id = 'dia-' + iso;
    radio.value = iso;
    // só habilita o dia se a API retornou ao menos um horário livre nele
    const temHorarios = estado.disponibilidade !== null && (estado.disponibilidade[iso] || []).length > 0;
    radio.disabled = iso < hoje || !temHorarios;
    radio.checked = iso === estado.data;

    const rotulo = criarElemento('label', 'dia', String(dia));
    rotulo.htmlFor = radio.id;

    calendario.append(radio, rotulo);
  }

  const mesAtualReal = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  botaoMesAnterior.disabled = estado.mes <= mesAtualReal;
}

// ---------- Dias com disponibilidade (mês exibido) ----------
async function carregarDisponibilidadeMes() {
  const busca = ++contadorBuscaMes;
  estado.disponibilidade = null;
  renderizarCalendario();

  if (!estado.profissional || !estado.servico) {
    avisoCalendario.textContent = 'Escolha o profissional e o serviço para ver os dias disponíveis.';
    return;
  }

  avisoCalendario.textContent = 'Verificando dias disponíveis...';

  const hoje = dataParaISO(new Date());
  const totalDias = new Date(estado.mes.getFullYear(), estado.mes.getMonth() + 1, 0).getDate();
  const datas = [];
  for (let dia = 1; dia <= totalDias; dia++) {
    const iso = dataParaISO(new Date(estado.mes.getFullYear(), estado.mes.getMonth(), dia));
    if (iso >= hoje) datas.push(iso);
  }

  // consulta todos os dias do mês ao mesmo tempo
  const respostas = await Promise.allSettled(
    datas.map((iso) => buscarHorarios(estado.profissional.id, estado.servico.id, iso))
  );
  if (busca !== contadorBuscaMes) return; // o usuário já mudou de mês/profissional/serviço

  const disponibilidade = {};
  let primeiroErro = null;
  respostas.forEach((resposta, i) => {
    if (resposta.status === 'fulfilled') disponibilidade[datas[i]] = resposta.value.horarios;
    else if (!primeiroErro) primeiroErro = resposta.reason;
  });

  estado.disponibilidade = disponibilidade;

  // se o dia escolhido deixou de estar disponível, limpa a escolha
  if (estado.data && !(disponibilidade[estado.data] || []).length) {
    estado.data = null;
    carregarHorarios();
  }
  renderizarCalendario();

  const totalDisponiveis = Object.values(disponibilidade).filter((h) => h.length > 0).length;
  if (totalDisponiveis > 0) avisoCalendario.textContent = '';
  else if (primeiroErro && Object.keys(disponibilidade).length === 0) avisoCalendario.textContent = primeiroErro.message;
  else avisoCalendario.textContent = 'Nenhum dia disponível neste mês.';
}

// ---------- Horários disponíveis ----------
async function carregarHorarios() {
  const busca = ++contadorBuscaHorarios;
  estado.hora = null;
  atualizarResumo();
  listaHorarios.replaceChildren();

  // sem dia selecionado, a seção de horários fica oculta
  if (!estado.profissional || !estado.servico || !estado.data) {
    blocoHorarios.hidden = true;
    return;
  }
  blocoHorarios.hidden = false;

  listaHorarios.append(criarElemento('p', 'vazio', 'Buscando horários...'));

  try {
    // reaproveita o que já foi carregado para o mês; se não tiver, consulta a API
    const horarios =
      estado.disponibilidade && estado.disponibilidade[estado.data]
        ? estado.disponibilidade[estado.data]
        : (await buscarHorarios(estado.profissional.id, estado.servico.id, estado.data)).horarios;
    if (busca !== contadorBuscaHorarios) return; // chegou uma resposta mais nova

    listaHorarios.replaceChildren();
    if (horarios.length === 0) {
      listaHorarios.append(criarElemento('p', 'vazio', 'Nenhum horário disponível nessa data.'));
      return;
    }

    horarios.forEach((hora) => {
      const radio = criarElemento('input');
      radio.type = 'radio';
      radio.name = 'hora';
      radio.id = 'h-' + hora.replace(':', '');
      radio.value = hora;

      const rotulo = criarElemento('label', 'horario', hora);
      rotulo.htmlFor = radio.id;

      listaHorarios.append(radio, rotulo);
    });
  } catch (erro) {
    if (busca !== contadorBuscaHorarios) return;
    listaHorarios.replaceChildren(criarElemento('p', 'vazio', erro.message));
  }
}

// ---------- Eventos ----------
// Delegação: um único listener por bloco escuta os radios criados dinamicamente
blocoProfissional.addEventListener('change', (evento) => {
  if (!evento.target.matches('input[name="profissional"]')) return;

  const rotulo = blocoProfissional.querySelector(`label[for="${evento.target.id}"]`);
  estado.profissional = { id: Number(evento.target.value), nome: rotulo.dataset.nome };
  estado.servico = null;
  estado.data = null;
  atualizarResumo();
  carregarServicos(estado.profissional.id);
  carregarDisponibilidadeMes();
  carregarHorarios();
});

blocoServico.addEventListener('change', (evento) => {
  if (!evento.target.matches('input[name="servico"]')) return;

  estado.servico = {
    id: Number(evento.target.value),
    descricao: evento.target.dataset.descricao,
    valor: Number(evento.target.dataset.valor),
    duracao: Number(evento.target.dataset.duracao),
  };
  estado.data = null;
  atualizarResumo();
  carregarDisponibilidadeMes();
  carregarHorarios();
});

calendario.addEventListener('change', (evento) => {
  if (!evento.target.matches('input[name="dia"]')) return;

  estado.data = evento.target.value;
  carregarHorarios();
});

listaHorarios.addEventListener('change', (evento) => {
  if (!evento.target.matches('input[name="hora"]')) return;

  estado.hora = evento.target.value;
  atualizarResumo();
});

botaoMesAnterior.addEventListener('click', () => {
  estado.mes = new Date(estado.mes.getFullYear(), estado.mes.getMonth() - 1, 1);
  carregarDisponibilidadeMes();
});

botaoMesProximo.addEventListener('click', () => {
  estado.mes = new Date(estado.mes.getFullYear(), estado.mes.getMonth() + 1, 1);
  carregarDisponibilidadeMes();
});

campoTelefone.addEventListener('input', () => {
  campoTelefone.value = formatarTelefone(somenteDigitos(campoTelefone.value));
});

// ---------- Envio do formulário ----------
function validarFormulario() {
  if (!estado.profissional) return { texto: 'Escolha o profissional.' };
  if (!estado.servico) return { texto: 'Selecione o serviço.' };
  if (!estado.data) return { texto: 'Escolha a data.' };
  if (!estado.hora) return { texto: 'Escolha um horário disponível.' };

  const nome = campoNome.value.trim();
  if (!nome) return { texto: 'Preencha o seu nome.', campo: campoNome };

  const telefone = somenteDigitos(campoTelefone.value);
  if (telefone.length < 10 || telefone.length > 11) {
    return { texto: 'Telefone inválido. Informe DDD + número.', campo: campoTelefone };
  }
  return null;
}

form.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  esconderMensagem(mensagem);

  const erro = validarFormulario();
  if (erro) {
    mostrarMensagem(mensagem, erro.texto, 'erro');
    if (erro.campo) erro.campo.focus();
    return;
  }

  const sessao = obterSessao();
  botaoConfirmar.disabled = true;
  botaoConfirmar.textContent = 'Enviando...';

  try {
    const dados = {
      idProfissional: estado.profissional.id,
      idServico: estado.servico.id,
      nomeCliente: campoNome.value.trim(),
      telefoneCliente: somenteDigitos(campoTelefone.value),
      data: estado.data,
      horaInicio: estado.hora + ':00',
      usuarioAtualizacao: 'site',
    };

    if (sessao && sessao.idCliente) dados.idCliente = sessao.idCliente;

    const agendamento = await criarAgendamento(dados);

    mostrarMensagem(
      mensagem,
      `Agendamento confirmado! Seu número é ${agendamento.idAgendamento}. Guarde-o para consultar na aba "Consultar Agenda".`,
      'sucesso'
    );
    carregarDisponibilidadeMes(); // atualiza os dias (o dia pode ter ficado sem horários)
    carregarHorarios(); // o horário reservado sai da lista
  } catch (erroApi) {
    mostrarMensagem(mensagem, erroApi.message, 'erro');
  } finally {
    botaoConfirmar.disabled = false;
    botaoConfirmar.textContent = 'Confirmar agendamento';
  }
});

// ---------- Início ----------
carregarDisponibilidadeMes();
atualizarResumo();
carregarHorarios();
carregarProfissionais();
