# Ajustes necessários no backend do TCC

O front chama três coisas que o backend ainda não tem. Esta pasta **não faz parte do trabalho
de Front-end III**: são arquivos para você copiar para o repositório do TCC quando quiser
rodar com `usarMock: false`. Não foram compilados (não há .NET no ambiente em que foram escritos),
então rode `dotnet build` depois de copiar.

## 1. CORS (Program.cs)

Sem isso o navegador bloqueia o `fetch()` vindo de outra origem.

```csharp
// antes de builder.Build():
builder.Services.AddCors(o => o.AddPolicy("Front", p => p
    .AllowAnyOrigin()
    .AllowAnyHeader()
    .AllowAnyMethod()));

// depois de builder.Build(), ANTES de UseAuthentication():
app.UseCors("Front");
```

`AllowAnyOrigin` serve para desenvolvimento. Em produção, troque por `WithOrigins("https://seu-dominio")`.

## 2. Novas rotas

Copie para `Backend/AutomacaoAgendamentosApi/Controllers/`:

| Arquivo | Rota | Uso no front |
|---|---|---|
| `ListarServicosEndpoint.cs` | `GET /servicos?idProfissional=1` | lista de serviços na tela de agendar |
| `ConsultarDisponibilidadeEndpoint.cs` | `GET /disponibilidade?idProfissional=1&idServico=2&data=2026-12-01` | horários livres |

Ambas são anônimas, como `POST /agendamento`.

## 3. HTTPS

O `Program.cs` tem `UseHttpsRedirection()`. Pelo perfil `http` (porta 5192) o navegador recebe um
redirecionamento no preflight do CORS e falha. Use uma destas saídas:

- rodar o perfil `https` e trocar `apiBaseUrl` em `js/config.js` para `https://localhost:7081`
  (confie no certificado com `dotnet dev-certs https --trust`); ou
- envolver `app.UseHttpsRedirection();` em `if (!app.Environment.IsDevelopment())`.

## 4. Dados para testar

O agendamento exige um serviço, uma agenda (expediente) e um cliente existentes no banco:

1. `POST /profissional` e `POST /auth/login` (pelo Swagger);
2. `POST /agenda` com o dia da semana e o expediente;
3. `POST /serviço` (ou pela tela "Cadastrar serviço" do front);
4. confirme que existe um registro na tabela `CLIENTE` e coloque o código em `CONFIG.idClienteAnonimo`
   (`js/config.js`). Se `IdCliente` aceitar nulo no banco, o ideal é ajustar o backend em vez disso.
