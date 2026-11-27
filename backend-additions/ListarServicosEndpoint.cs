using AutomacaoAgendamentos.Infrastructure.DataContext;
using AutomacaoAgendamentosApi.Mapper;
using DefaultNamespace;
using FastEndpoints;
using Microsoft.EntityFrameworkCore;

// Copiar para: Backend/AutomacaoAgendamentosApi/Controllers/ListarServicosEndpoint.cs
namespace AutomacaoAgendamentosApi.Controllers;

public class ListarServicosRequest
{
    // Vem da query string: GET /servicos?idProfissional=1
    public int IdProfissional { get; set; }
}

/// <summary>
/// Lista os serviços de um profissional. Anônimo, porque o cliente precisa ver
/// os serviços antes de agendar (mesmo critério do POST /agendamento).
/// </summary>
public class ListarServicosEndpoint(AgendaDbContext context)
    : Endpoint<ListarServicosRequest, List<ServicoResponse>>
{
    public override void Configure()
    {
        Get("/servicos");
        AllowAnonymous();
        Tags("Serviço");
    }

    public override async Task HandleAsync(ListarServicosRequest request, CancellationToken ct)
    {
        var servicos = await context.SERVICO
            .AsNoTracking()
            .Where(s => s.IdProfissional == request.IdProfissional)
            .OrderBy(s => s.Descricao)
            .ToListAsync(ct);

        await Send.OkAsync(servicos.Select(s => s.ToResponse()).ToList(), ct);
    }
}
