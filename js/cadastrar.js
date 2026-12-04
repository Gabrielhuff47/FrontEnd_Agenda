// cadastrar.js - tela "Cadastrar serviço": login do profissional + cadastro + lista

const formLogin = document.querySelector('#form-login');
const areaProfissional = document.querySelector('#area-profissional');
const nomeProfissional = document.querySelector('#nome-profissional');
const botaoSair = document.querySelector('#botao-sair');
const formServico = document.querySelector('#form-servico');
const listaServicos = document.querySelector('#lista-servicos');
const mensagem = document.querySelector('#mensagem');
const avisoLogin = document.querySelector('#aviso-login');

const campoLogin = document.querySelector('#login');
const campoSenha = document.querySelector('#senha');
const campoDescricao = document.querySelector('#descricao');
const campoValor = document.querySelector('#valor');
const campoDuracao = document.querySelector('#duracao');
const campoTipo = document.querySelector('#tipo');

let tiposServico = [];

// ---------- Alternar entre login e área do profissional ----------
function mostrarTelaConformeSessao() {
  const sessao = obterSessao();
  const logado = sessao !== null && sessao.perfil === 'PROFISSIONAL';

  formLogin.hidden = logado;
  areaProfissional.hidden = !logado;
  avisoLogin.hidden = logado;

  if (logado) {
    nomeProfissional.textContent = sessao.nome;
    carregarTipos(sessao.idProfissional).then(() => carregarLista(sessao.idProfissional));
  }
}

// ---------- Tipos de serviço (select) ----------
async function carregarTipos(idProfissional) {
  try {
    tiposServico = await listarTiposServico(idProfissional);
  } catch (erro) {
    mostrarMensagem(mensagem, erro.message, 'erro');
    return;
  }

  campoTipo.replaceChildren(new Option('Selecione o tipo', ''));
  tiposServico.forEach((t) => {
    campoTipo.append(new Option(t.nome, String(t.idTipoServico)));
  });
}

function nomeDoTipo(idTipoServico) {
  const tipo = tiposServico.find((t) => t.idTipoServico === idTipoServico);
  return tipo ? tipo.nome : null;
}

// ---------- Lista de serviços do profissional ----------
async function carregarLista(idProfissional) {
  listaServicos.replaceChildren(criarElemento('li', 'vazio', 'Carregando serviços...'));

  try {
    const servicos = await listarServicos(idProfissional);
    listaServicos.replaceChildren();

    if (servicos.length === 0) {
      listaServicos.append(criarElemento('li', 'vazio', 'Nenhum serviço cadastrado ainda.'));
      return;
    }

    servicos.forEach((s) => {
      const item = criarElemento('li', 'item-servico');
      const detalhes = [formatarMoeda(s.valor) + ' · ' + s.duracaoMinutos + ' min'];
      const tipo = nomeDoTipo(s.idTipoServico);
      if (tipo) detalhes.unshift(tipo);

      item.append(
        criarElemento('strong', '', s.descricao),
        criarElemento('span', '', detalhes.join(' · '))
      );
      listaServicos.append(item);
    });
  } catch (erro) {
    listaServicos.replaceChildren(criarElemento('li', 'vazio', erro.message));
  }
}

// ---------- Login ----------
formLogin.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  esconderMensagem(mensagem);

  const login = campoLogin.value.trim();
  const senha = campoSenha.value;

  if (!login || !senha) {
    mostrarMensagem(mensagem, 'Informe o login e a senha.', 'erro');
    (login ? campoSenha : campoLogin).focus();
    return;
  }

  try {
    const resposta = await fazerLogin(login, senha);

    if (resposta.perfil !== 'PROFISSIONAL') {
      mostrarMensagem(mensagem, 'Apenas profissionais podem cadastrar serviços.', 'erro');
      return;
    }

    salvarSessao({
      token: resposta.token,
      expiraEm: resposta.expiraEm,
      perfil: resposta.perfil,
      nome: resposta.nome,
      login,
      idProfissional: resposta.idProfissional,
    });
    campoSenha.value = '';
    mostrarTelaConformeSessao();
  } catch (erro) {
    mostrarMensagem(mensagem, erro.message, 'erro');
  }
});

botaoSair.addEventListener('click', () => {
  limparSessao();
  esconderMensagem(mensagem);
  mostrarTelaConformeSessao();
});

// ---------- Cadastro do serviço ----------
function validarServico() {
  if (!campoDescricao.value.trim()) return { texto: 'Informe a descrição do serviço.', campo: campoDescricao };

  const valor = Number(campoValor.value);
  if (campoValor.value === '' || Number.isNaN(valor) || valor <= 0) {
    return { texto: 'Informe um valor maior que zero.', campo: campoValor };
  }

  const duracao = Number(campoDuracao.value);
  if (!Number.isInteger(duracao) || duracao <= 0) {
    return { texto: 'Informe a duração em minutos (número inteiro maior que zero).', campo: campoDuracao };
  }

  if (campoTipo.value === '') {
    return { texto: 'Selecione o tipo de serviço.', campo: campoTipo };
  }
  return null;
}

formServico.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  esconderMensagem(mensagem);

  const sessao = obterSessao();
  if (!sessao) {
    mostrarTelaConformeSessao();
    mostrarMensagem(mensagem, 'Sua sessão expirou. Entre novamente.', 'erro');
    return;
  }

  const erro = validarServico();
  if (erro) {
    mostrarMensagem(mensagem, erro.texto, 'erro');
    erro.campo.focus();
    return;
  }

  try {
    const criado = await criarServico(
      {
        descricao: campoDescricao.value.trim(),
        valor: Number(campoValor.value),
        duracaoMinutos: Number(campoDuracao.value),
        idProfissional: sessao.idProfissional,
        idTipoServico: Number(campoTipo.value),
        usuarioAtualizacao: sessao.login.slice(0, 20),
      },
      sessao.token
    );

    mostrarMensagem(mensagem, `Serviço "${criado.descricao}" cadastrado com sucesso!`, 'sucesso');
    campoDescricao.value = '';
    campoValor.value = '';
    campoDuracao.value = '';
    campoDescricao.focus();
    carregarLista(sessao.idProfissional);
  } catch (erroApi) {
    if (erroApi.status === 401) {
      limparSessao();
      mostrarTelaConformeSessao();
    }
    mostrarMensagem(mensagem, erroApi.message, 'erro');
  }
});

// ---------- Início ----------
mostrarTelaConformeSessao();
