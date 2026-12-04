// util.js - funções de apoio usadas por todas as páginas (DOM e formatação)

const SITUACOES = {
  1: 'Agendado',
  2: 'Confirmado',
  3: 'Finalizado',
  4: 'Remarcado',
  5: 'Cancelado',
};

// Cria um elemento com classe e texto (textContent, nunca innerHTML)
function criarElemento(tag, classe, texto) {
  const elemento = document.createElement(tag);
  if (classe) elemento.className = classe;
  if (texto !== undefined) elemento.textContent = texto;
  return elemento;
}

function mostrarMensagem(elemento, texto, tipo) {
  elemento.textContent = texto;
  elemento.className = 'mensagem ' + tipo; // 'erro' ou 'sucesso'
  elemento.hidden = false;
}

function esconderMensagem(elemento) {
  elemento.textContent = '';
  elemento.hidden = true;
}

// Date -> 'yyyy-MM-dd' (data local, sem fuso)
function dataParaISO(data) {
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const dia = String(data.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

// 'yyyy-MM-dd' -> 'dd/MM/yyyy'
function formatarDataBR(iso) {
  const [ano, mes, dia] = iso.split('-');
  return `${dia}/${mes}/${ano}`;
}

function formatarMoeda(valor) {
  return Number(valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function somenteDigitos(texto) {
  return texto.replace(/\D/g, '');
}

// 11999998888 -> (11) 99999-8888
function formatarTelefone(digitos) {
  const d = digitos.slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

function textoSituacao(id) {
  return SITUACOES[id] || 'Desconhecida';
}
