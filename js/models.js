class Servico {
  constructor({ idServico, descricao, valor, duracaoMinutos, idProfissional, idTipoServico }) {
    this.idServico = idServico;
    this.descricao = descricao;
    this.valor = Number(valor);
    this.duracaoMinutos = Number(duracaoMinutos);
    this.idProfissional = idProfissional;
    this.idTipoServico = idTipoServico;
  }

  valorFormatado() {
    return this.valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }

  duracaoTexto() {
    const horas = Math.floor(this.duracaoMinutos / 60);
    const minutos = this.duracaoMinutos % 60;
    if (horas === 0) return `${minutos} min`;
    return minutos === 0 ? `${horas}h` : `${horas}h${String(minutos).padStart(2, "0")}`;
  }
}

class Agendamento {
  constructor(dados) {
    this.idAgendamento = dados.idAgendamento;
    this.idProfissional = dados.idProfissional;
    this.idServico = dados.idServico;
    this.nomeCliente = dados.nomeCliente;
    this.telefoneCliente = dados.telefoneCliente;
    this.data = dados.data;
    this.horaInicio = dados.horaInicio;
    this.horaFim = dados.horaFim;
    this.idSituacao = dados.idSituacao;
  }

  dataFormatada() {
    const [ano, mes, dia] = this.data.split("-");
    return `${dia}/${mes}/${ano}`;
  }

  periodo() {
    return `${this.horaInicio.slice(0, 5)} às ${this.horaFim.slice(0, 5)}`;
  }

  situacaoTexto() {
    return CONFIG.situacoes[this.idSituacao] ?? "Desconhecida";
  }

  podeCancelar() {
    return this.idSituacao === 1 || this.idSituacao === 2;
  }
}
