# Agenda Automatizada – Front-end de agendamento

**Disciplina:** Desenvolvimento Front-end III – Prof.ª Maria Eduarda Carvalho
**Integrante:** Gabriel Quintana Huf

## Objetivo

Interface web simples (HTML, CSS e JavaScript puros, sem frameworks) para o sistema de agendamento
do meu TCC, *Automação de agendamentos para pequenos empreendedores*. O cliente escolhe um serviço,
consulta os horários disponíveis e agenda sem precisar instalar app nem criar conta. Também é possível
consultar/cancelar um agendamento e, para profissionais autenticados, cadastrar serviços.

## API utilizada

API REST do próprio TCC (ASP.NET Core + FastEndpoints + SQL Server), consumida com `fetch()`.

| Rota | Uso na tela |
|---|---|
| `GET /servicos?idProfissional=` | lista de serviços |
| `GET /disponibilidade?idProfissional=&idServico=&data=` | horários livres |
| `POST /agendamento` | confirmar agendamento |
| `GET /agendamento/{id}` | consultar agendamento |
| `PATCH /agendamento/{id}/situacao` | cancelar agendamento |
| `POST /auth/login` | login do profissional |
| `POST /serviço` | cadastrar serviço (exige token JWT) |

> Como a API do TCC roda localmente, o projeto traz um **modo simulado (mock)**, ligado por padrão,
> com o mesmo contrato das rotas acima. Assim ele pode ser executado em qualquer computador, sem banco de dados.
> O cabeçalho mostra a origem dos dados: “Dados simulados” ou “API do TCC”.

## Como executar

**Modo simulado (padrão)** – não precisa de nada além do navegador:

1. Abra a pasta no VS Code e use a extensão *Live Server* em `index.html`, **ou** rode `python -m http.server 8000` na pasta e acesse `http://localhost:8000`. (Abrir o arquivo com duplo clique também funciona.)
2. Para testar o login: usuário `admin`, senha `123`.
3. O profissional de exemplo tem o código `1`, com expediente de segunda a sábado (09h–12h e 13h–18h).

**Modo API real:**

1. Aplique no backend os ajustes descritos em `backend-additions/LEIA-ME.md` (CORS e as rotas `GET /servicos` e `GET /disponibilidade`).
2. Suba o backend (`dotnet run`, porta 5192).
3. Em `js/config.js` troque `usarMock` para `false` (ou abra `index.html?mock=0`).

## Onde está cada requisito

| # | Requisito | Onde |
|---|---|---|
| 1 | HTML semântico e responsivo | `index.html` (`header`, `nav`, `main`, `section`, `form`, `dialog`, `footer`); `css/styles.css` (grid, flex e `@media (max-width: 560px)`) |
| 2 | Objetos literais | `js/config.js`: `CONFIG` (configurações) e `estado` (estado da aplicação); também `banco` em `js/api.js` |
| 3 | Orientação a objetos | `js/models.js`: classes `Servico` e `Agendamento`; métodos `valorFormatado()`, `duracaoTexto()`, `dataFormatada()`, `periodo()`, `podeCancelar()`. Uso em `js/ui.js` (`renderizarServicos`, `renderizarAgendamento`) |
| 4 | DOM | `js/ui.js`: `querySelector`, `createElement`, `append`, `replaceChildren`, `classList.toggle`, `textContent` |
| 5 | Eventos | `js/main.js`, função `iniciar()`: `submit` dos formulários, `click` em serviços/horários/abas, `input` |
| 6 | API pública com `fetch()` | `js/api.js`, função `requisitar()` e objeto `ApiReal` |
| 7 | `async/await` | `js/api.js` e todas as funções `async` de `js/main.js` |
| 8 | `try/catch` e mensagens | `js/api.js` (falha de rede e respostas de erro) e `js/main.js` (mensagens de carregamento, erro e “sem resultados” via `mostrarMensagem`) |
| 9 | Organização | `index.html`, `css/styles.css`, `js/` (`config`, `models`, `api`, `ui`, `main`) |
| 10 | README | este arquivo |

## Estrutura

```
index.html
css/styles.css
js/config.js    objetos literais (CONFIG, estado)
js/models.js    classes Servico e Agendamento
js/api.js       fetch, tratamento de erros, API real e simulada
js/ui.js        manipulação do DOM
js/main.js      eventos e fluxo
backend-additions/   ajustes para o backend do TCC (não fazem parte da entrega)
```
