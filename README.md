# Front-end de agendamento

Front-end do TCC de agendamento para microempreendedoras da beleza. Feito só com HTML, CSS e JavaScript (sem frameworks) e consome a API do próprio projeto (ASP.NET Core).

Trabalho da disciplina de Desenvolvimento Front-end III.

## Telas

| Arquivo | O que faz |
|---|---|
| `index.html` | **Agendar horário:** escolhe profissional, serviço, data e horário (de 30 em 30 min) e informa nome e telefone. Não precisa de login. |
| `consultar.html` | **Consultar agendamento:** busca pelo número, permite cancelar e remarcar. |
| `cadastrar.html` | **Cadastrar serviço:** o profissional entra com login e senha, escolhe a categoria do serviço e vê a lista dos seus serviços. |

## Estrutura

```
Front/
├── index.html
├── consultar.html
├── cadastrar.html
├── css/style.css
└── js/
    ├── api.js         requisições (fetch) e sessão do profissional
    ├── util.js        funções de apoio (DOM, formatação)
    ├── agendar.js     tela de agendar
    ├── consultar.js   tela de consultar
    └── cadastrar.js   tela de cadastrar serviço
```

## Como rodar

1. Suba o backend (`dotnet run` na pasta do projeto da API). Ele deve responder em `http://localhost:5192`. Se usar outra porta, altere `API_URL` em `js/api.js`.
2. Abra o `index.html` no navegador (ou use a extensão Live Server do VS Code).

O backend já libera CORS para o front.

## Endpoints usados

| Método | Rota | Uso |
|---|---|---|
| GET | `/profissional` | lista de profissionais |
| GET | `/servicos?idProfissional=` | serviços do profissional |
| GET | `/tipos-servicos?idProfissional=` | categorias de serviço do profissional |
| GET | `/agendamento?idProfissional=&idServico=&data=` | horários disponíveis |
| POST | `/agendamento` | cria agendamento (sem login; `idCliente` é opcional) |
| GET | `/agendamento/{id}` | consulta agendamento |
| PATCH | `/agendamento/{id}/situacao` | cancela |
| PUT | `/agendamento/{id}` | remarca |
| POST | `/auth/login` | login do profissional |
| POST | `/servicos` | cadastra serviço (precisa do token) |

## Regras principais

- Agendar não exige login. O cliente é identificado pelo telefone e o `idCliente` é gerado pelo backend. Só é enviado quando o cliente tem usuário.
- Cadastrar serviço exige login de profissional (token JWT guardado no `localStorage`).
- Cada profissional só vê as categorias de serviço ligadas a ele.

## Conceitos de JavaScript usados

- **Objetos:** estado da tela e dados vindos da API.
- **DOM:** elementos criados com `createElement` e `textContent`.
- **Eventos:** `submit`, `click` e `change` nos formulários, botões e select.
- **Requisições:** `fetch` com `async/await` e `try/catch` para tratar erros.
