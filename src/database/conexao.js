const { DatabaseSync } = require('node:sqlite');
const { mkdirSync, readFileSync } = require('node:fs');
const path = require('node:path');
const {atualizarBanco}=require('./migracao');

function abrirBanco(arquivo = process.env.DB_PATH || path.join(__dirname, '../../data/organizamei.sqlite')) {
  if (arquivo !== ':memory:') mkdirSync(path.dirname(arquivo), { recursive: true });
  const db = new DatabaseSync(arquivo);
  db.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;');
  try {atualizarBanco(db,arquivo,readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'));}
  catch(erro){db.close();throw erro;}
  return db;
}
module.exports = { abrirBanco };
