# Aula 8 — HelpDesk API

Execute `node server.js` com Node.js 22.13 ou superior. A API usa a porta 3000 por padrão e cria o banco `chamados.db` na primeira inicialização.

| Método | Rota | Sucesso |
| --- | --- | --- |
| POST | /chamados | 201 |
| GET | /chamados | 200 |
| GET | /chamados/:id | 200 |
| PUT | /chamados/:id | 200 |
| DELETE | /chamados/:id | 204 |

Envie `titulo`, `descricao` e `prioridade` em JSON no POST e no PUT. As prioridades são `baixa`, `media` e `alta`. O campo opcional `status` aceita `aberto`, `em_andamento` e `concluido`. O POST usa `aberto` por padrão e o PUT mantém o status atual quando o campo é omitido.
