PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS usuarios (
  id INTEGER PRIMARY KEY,
  nome TEXT NOT NULL CHECK(length(trim(nome)) BETWEEN 2 AND 80),
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  senha_hash TEXT NOT NULL,
  criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS clientes (
  id INTEGER PRIMARY KEY,
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  nome TEXT NOT NULL CHECK(length(trim(nome)) BETWEEN 1 AND 80),
  telefone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  endereco TEXT NOT NULL DEFAULT '',
  criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(id, usuario_id)
);

CREATE TABLE IF NOT EXISTS servicos (
  id INTEGER PRIMARY KEY,
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  cliente_id INTEGER NOT NULL,
  descricao TEXT NOT NULL CHECK(length(trim(descricao)) BETWEEN 1 AND 1000),
  endereco_servico TEXT NOT NULL DEFAULT '',
  tipo_servico TEXT NOT NULL DEFAULT '',
  material TEXT NOT NULL DEFAULT '',
  quantidade REAL CHECK(quantidade > 0 AND quantidade <= 1000000),
  unidade TEXT NOT NULL DEFAULT 'un',
  valor_unitario_centavos INTEGER CHECK(valor_unitario_centavos >= 0),
  prazo TEXT NOT NULL,
  valor_centavos INTEGER NOT NULL CHECK(valor_centavos >= 0),
  status TEXT NOT NULL DEFAULT 'Pendente' CHECK(status IN ('Pendente','Em andamento','Concluído')),
  pago INTEGER NOT NULL DEFAULT 0 CHECK(pago IN (0,1)),
  criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(cliente_id, usuario_id) REFERENCES clientes(id, usuario_id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS sessoes (
  token_hash TEXT PRIMARY KEY,
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  expira_em INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_clientes_usuario ON clientes(usuario_id);
CREATE INDEX IF NOT EXISTS idx_servicos_usuario ON servicos(usuario_id, status);
CREATE INDEX IF NOT EXISTS idx_servicos_cliente ON servicos(cliente_id, usuario_id);
CREATE INDEX IF NOT EXISTS idx_sessoes_expiracao ON sessoes(expira_em);
