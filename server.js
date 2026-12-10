const http = require('node:http')
const { DatabaseSync } = require('node:sqlite')
const { join } = require('node:path')

const db = new DatabaseSync(join(__dirname, 'chamados.db'))
const prioridades = ['baixa', 'media', 'alta']
const statusValidos = ['aberto', 'em_andamento', 'concluido']
db.exec(`
  CREATE TABLE IF NOT EXISTS chamados (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    titulo TEXT NOT NULL CHECK (length(trim(titulo)) >= 5),
    descricao TEXT NOT NULL,
    prioridade TEXT NOT NULL CHECK (prioridade IN ('baixa', 'media', 'alta')),
    status TEXT NOT NULL DEFAULT 'aberto' CHECK (status IN ('aberto', 'em_andamento', 'concluido')),
    criado_em DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`)
const buscar = db.prepare('SELECT * FROM chamados WHERE id = ?')

function responder(res, codigo, dados) {
  if (codigo === 204) return res.writeHead(codigo).end()
  res.writeHead(codigo, { 'Content-Type': 'application/json; charset=utf-8' })
  res.end(JSON.stringify(dados))
}

async function lerDados(req) {
  const partes = []
  let tamanho = 0
  for await (const parte of req) {
    tamanho += parte.length
    if (tamanho <= 1024 * 1024) partes.push(parte)
  }
  if (tamanho > 1024 * 1024) throw new Error('Corpo muito grande')
  return JSON.parse(Buffer.concat(partes).toString())
}

function validar(dados) {
  if (!dados || typeof dados !== 'object' || Array.isArray(dados)) {
    return 'Envie um objeto JSON.'
  }
  if (typeof dados.titulo !== 'string' || [...dados.titulo.trim()].length < 5) {
    return 'Informe um título com pelo menos 5 caracteres.'
  }
  if (typeof dados.descricao !== 'string' || !dados.descricao.trim()) {
    return 'Informe uma descrição.'
  }
  if (!prioridades.includes(dados.prioridade)) {
    return 'Informe uma prioridade válida: baixa, media ou alta.'
  }
  if ('status' in dados && !statusValidos.includes(dados.status)) {
    return 'Informe um status válido: aberto, em_andamento ou concluido.'
  }
}

http.createServer(async (req, res) => {
  try {
    const caminho = req.url.split('?')[0].replace(/\/$/, '')
    const rota = /^\/chamados\/([^/]+)$/.exec(caminho)
    const lista = caminho === '/chamados'
    const metodo = req.method
    if (!lista && !rota) return responder(res, 404, { erro: 'Rota não encontrada.' })

    const permitidos = lista ? ['GET', 'POST'] : ['GET', 'PUT', 'DELETE']
    if (!permitidos.includes(metodo)) {
      res.setHeader('Allow', permitidos.join(', '))
      return responder(res, 405, { erro: 'Método não permitido.' })
    }
    if (lista && metodo === 'GET') {
      return responder(res, 200, db.prepare('SELECT * FROM chamados ORDER BY id').all())
    }

    const id = rota ? Number(rota[1]) : 0
    if (rota && (!/^\d+$/.test(rota[1]) || !Number.isSafeInteger(id) || id < 1)) {
      return responder(res, 404, { erro: 'Chamado não encontrado.' })
    }
    if (metodo === 'GET') {
      const chamado = buscar.get(id)
      return chamado ? responder(res, 200, chamado) : responder(res, 404, { erro: 'Chamado não encontrado.' })
    }
    if (metodo === 'DELETE') {
      const resultado = db.prepare('DELETE FROM chamados WHERE id = ?').run(id)
      return resultado.changes ? responder(res, 204) : responder(res, 404, { erro: 'Chamado não encontrado.' })
    }

    let dados
    try {
      dados = await lerDados(req)
    } catch {
      return responder(res, 400, { erro: 'Envie um corpo JSON válido de até 1 MB.' })
    }
    if (metodo === 'PUT' && !buscar.get(id)) {
      return responder(res, 404, { erro: 'Chamado não encontrado.' })
    }
    const erro = validar(dados)
    if (erro) return responder(res, 400, { erro })

    const { titulo, descricao, prioridade, status } = dados
    if (metodo === 'POST') {
      const resultado = db.prepare(`
        INSERT INTO chamados (titulo, descricao, prioridade, status)
        VALUES (?, ?, ?, COALESCE(?, 'aberto'))
      `).run(titulo.trim(), descricao.trim(), prioridade, status ?? null)
      res.setHeader('Location', '/chamados/' + resultado.lastInsertRowid)
      return responder(res, 201, buscar.get(resultado.lastInsertRowid))
    }
    db.prepare(`
      UPDATE chamados SET titulo = ?, descricao = ?, prioridade = ?, status = COALESCE(?, status)
      WHERE id = ?
    `).run(titulo.trim(), descricao.trim(), prioridade, status ?? null, id)
    responder(res, 200, buscar.get(id))
  } catch {
    responder(res, 500, { erro: 'Erro interno do servidor.' })
  }
}).listen(process.env.PORT || 3000)
