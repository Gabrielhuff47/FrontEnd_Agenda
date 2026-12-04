// api.js - comunicação com o backend (fetch + async/await) e sessão do profissional

const API_URL = 'http://localhost:5192'; // perfil "http" do launchSettings.json do backend

const CHAVE_SESSAO = 'unna_sessao';

// ---------- Sessão (token JWT guardado no localStorage) ----------
function salvarSessao(sessao) {
  try {
    localStorage.setItem(CHAVE_SESSAO, JSON.stringify(sessao));
  } catch (erro) {
    // sem localStorage: a sessão só dura enquanto a página estiver aberta
  }
}

function obterSessao() {
  try {
    const sessao = JSON.parse(localStorage.getItem(CHAVE_SESSAO));
    if (sessao && new Date(sessao.expiraEm) > new Date()) return sessao;
    limparSessao();
  } catch (erro) {
    // JSON inválido ou localStorage indisponível
  }
  return null;
}

function limparSessao() {
  try {
    localStorage.removeItem(CHAVE_SESSAO);
  } catch (erro) {
    // ignora
  }
}

// ---------- Requisição base ----------
function extrairMensagemErro(dados, status) {
  if (dados && dados.mensagem) return dados.mensagem; // erros de regra de negócio
  if (dados && dados.errors) {
    // erros de validação (FastEndpoints): { errors: { campo: ["msg"] } }
    const mensagens = Object.values(dados.errors).flat();
    if (mensagens.length) return mensagens.join(' ');
  }
  if (dados && dados.message) return dados.message;
  if (status === 401) return 'Sessão expirada ou usuário não autenticado. Entre novamente.';
  if (status === 403) return 'Você não tem permissão para essa ação.';
  return `Erro inesperado (código ${status}).`;
}

async function requisicao(caminho, opcoes = {}) {
  let resposta;
  try {
    resposta = await fetch(API_URL + caminho, opcoes);
  } catch (erro) {
    throw new Error('Não foi possível conectar à API. Verifique se o backend está rodando.');
  }

  let dados = null;
  const texto = await resposta.text();
  if (texto) {
    try {
      dados = JSON.parse(texto);
    } catch (erro) {
      dados = null;
    }
  }

  if (!resposta.ok) {
    const erro = new Error(extrairMensagemErro(dados, resposta.status));
    erro.status = resposta.status;
    throw erro;
  }
  return dados;
}

function enviarJson(metodo, corpo, token) {
  const cabecalhos = { 'Content-Type': 'application/json' };
  if (token) cabecalhos.Authorization = 'Bearer ' + token;
  return { method: metodo, headers: cabecalhos, body: JSON.stringify(corpo) };
}

// ---------- Endpoints ----------
// GET /profissional -> [{ idProfissional, nome, telefone, idEstabelecimento }]
function listarProfissionais() {
  return requisicao('/profissional');
}

// GET /servicos?IdProfissional=1 -> [{ idServico, descricao, valor, duracaoMinutos, ... }]
function listarServicos(idProfissional) {
  return requisicao(`/servicos?IdProfissional=${encodeURIComponent(idProfissional)}`);
}

// GET /agendamento?IdProfissional=1&IdServico=2&Data=2026-12-10 -> { data, horarios: ["09:00", ...] }
function buscarHorarios(idProfissional, idServico, data) {
  const parametros = new URLSearchParams({
    IdProfissional: idProfissional,
    IdServico: idServico,
    Data: data,
  });
  return requisicao('/agendamento?' + parametros.toString());
}

// POST /agendamento
function criarAgendamento(dados) {
  return requisicao('/agendamento', enviarJson('POST', dados));
}

// GET /agendamento/{id}
function obterAgendamento(idAgendamento) {
  return requisicao(`/agendamento/${encodeURIComponent(idAgendamento)}`);
}

// PATCH /agendamento/{id}/situacao
function alterarSituacao(idAgendamento, idSituacao, usuario) {
  return requisicao(
    `/agendamento/${encodeURIComponent(idAgendamento)}/situacao`,
    enviarJson('PATCH', { idSituacao, usuarioAtualizacao: usuario })
  );
}

// PUT /agendamento/{id} (remarcar)
function remarcarAgendamento(idAgendamento, data, horaInicio, usuario) {
  return requisicao(
    `/agendamento/${encodeURIComponent(idAgendamento)}`,
    enviarJson('PUT', { data, horaInicio, usuarioAtualizacao: usuario })
  );
}

// POST /auth/login
function fazerLogin(login, senha) {
  return requisicao('/auth/login', enviarJson('POST', { login, senha }));
}

// GET /tipos-servicos?IdProfissional=2 -> [{ idTipoServico, nome }]
function listarTiposServico(idProfissional) {
  return requisicao(`/tipos-servicos?IdProfissional=${encodeURIComponent(idProfissional)}`);
}

// POST /servicos (precisa do token de um profissional)
function criarServico(dados, token) {
  return requisicao('/servicos', enviarJson('POST', dados, token));
}
