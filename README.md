Aula 8 - API de chamados

Para iniciar, use Node.js 22.13 ou superior e execute node server.js.
A API roda na porta 3000 e cria o banco chamados.db automaticamente.

POST /chamados cria um chamado.
GET /chamados lista os chamados.
GET /chamados/:id mostra um chamado.
PUT /chamados/:id atualiza um chamado.
DELETE /chamados/:id exclui um chamado.

No POST e no PUT, envie titulo, descricao e prioridade em JSON.
O título deve ter pelo menos 5 caracteres.
A prioridade pode ser baixa, media ou alta.
O status é opcional e pode ser aberto, em_andamento ou concluido.
Um novo chamado começa como aberto se o status for omitido.
