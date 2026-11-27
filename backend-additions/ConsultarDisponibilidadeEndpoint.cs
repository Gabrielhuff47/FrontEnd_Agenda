using AutomacaoAgendamentos.Domain.Shared.Enums;
using AutomacaoAgendamentos.Infrastructure.DataContext;
using FastEndpoints;
using Microsoft.EntityFrameworkCore;

// Copiar para: Backend/AutomacaoAgendamentosApi/Controllers/ConsultarDisponibilidadeEndpoint.cs
namespace AutomacaoAgendamentosApi.Controllers;

public class DisponibilidadeRequest
{
    public int IdProfissional { get; set; }
    public int IdServico { get; set; }
    public string Data { get; set; } = string.Empty; // yyyy-MM-dd
}

public class DisponibilidadeResponse
{
    public string Data { get; set; } = string.Empty;
    public List<string> Horarios { get; set; } = [];
}

/// <summary>
/// Devolve os horários de início livres de um profissional em uma data, para um serviço.
/// Usa as mesmas regras de AgendamentoService.ValidarHorarioDisponivel:
/// cabe no expediente, não conflita com agendamento ativo e não está no passado.
/// </summary>
public class ConsultarDisponibilidadeEndpoint(AgendaDbContext context)
    : Endpoint<DisponibilidadeRequest, DisponibilidadeResponse>
{
    private static readonly TimeSpan Passo = TimeSpan.FromMinutes(30);

    public override void Configure()
    {
        Get("/disponibilidade");
        AllowAnonymous();
        Tags("Agenda");
    }

    public override async Task HandleAsync(DisponibilidadeRequest request, CancellationToken ct)
    {
        if (!DateOnly.TryParseExact(request.Data, "yyyy-MM-dd", out var data))
        {
            await Send.ResponseAsync(new { mensagem = "Data inválida. Use o formato yyyy-MM-dd." }, 400, ct);
            return;
        }

        var servico = await context.SERVICO
            .AsNoTracking()
            .FirstOrDefaultAsync(s => s.IdServico == request.IdServico, ct);

        if (servico is null || servico.IdProfissional != request.IdProfissional)
        {
            await Send.ResponseAsync(new { mensagem = "Serviço não encontrado para este profissional." }, 404, ct);
            return;
        }

        var expedientes = await context.AGENDA
            .AsNoTracking()
            .Where(a => a.IdProfissional == request.IdProfissional && a.DiaSemana == data.DayOfWeek)
            .OrderBy(a => a.HoraInicio)
            .ToListAsync(ct);

        var ocupados = await context.AGENDAMENTO
            .AsNoTracking()
            .Where(a => a.IdProfissional == request.IdProfissional
                        && a.Data == data
                        && a.IdSituacao != (int)TipoSituacao.CANCELADO
                        && a.IdSituacao != (int)TipoSituacao.REMARCADO)
            .ToListAsync(ct);

        var agora = DateTime.Now;
        var horarios = new List<string>();

        foreach (var expediente in expedientes)
        {
            for (var inicio = expediente.HoraInicio; inicio + servico.Duracao <= expediente.HoraFim; inicio += Passo)
            {
                var fim = inicio + servico.Duracao;

                if (data.ToDateTime(TimeOnly.FromTimeSpan(inicio)) < agora)
                    continue;

                var conflita = ocupados.Any(o => o.HoraInicio < fim && o.HoraFim > inicio);
                if (!conflita)
                    horarios.Add(inicio.ToString(@"hh\:mm"));
            }
        }

        await Send.OkAsync(new DisponibilidadeResponse
        {
            Data = request.Data,
            Horarios = horarios.Distinct().ToList()
        }, ct);
    }
}
