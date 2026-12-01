const {mkdirSync}=require('node:fs');
const {randomBytes}=require('node:crypto');
const path=require('node:path');
function colunas(db,tabela){return db.prepare('PRAGMA table_info('+tabela+')').all().map(c=>c.name);}
function atualizarBanco(db,arquivo,schema) {
  const clientes=colunas(db,'clientes'),servicos=colunas(db,'servicos');
  const clienteAntigo=clientes.length>0 && !clientes.includes('endereco');
  const servicoAntigo=servicos.length>0 && !servicos.includes('tipo_servico');
  if(!clienteAntigo && !servicoAntigo){db.exec(schema);return;}
  if(arquivo!==':memory:') {
    const pasta=path.join(path.dirname(arquivo),'migracoes');mkdirSync(pasta,{recursive:true});
    const destino=path.join(pasta,'antes-atualizacao-'+new Date().toISOString().replace(/:/g,'-')+'-'+randomBytes(3).toString('hex')+'.sqlite');
    db.exec("VACUUM INTO '"+destino.replace(/'/g,"''")+"'");
  }
  db.exec('BEGIN IMMEDIATE');
  try {
    if(clienteAntigo)db.exec("ALTER TABLE clientes ADD COLUMN endereco TEXT NOT NULL DEFAULT ''");
    if(servicoAntigo) {
      const criar=schema.match(/CREATE TABLE IF NOT EXISTS servicos \([\s\S]*?\n\);/)[0].replace('IF NOT EXISTS servicos','servicos_atualizados');
      db.exec(criar);
      db.exec(`INSERT INTO servicos_atualizados(id,usuario_id,cliente_id,descricao,prazo,valor_centavos,status,pago,criado_em)
        SELECT id,usuario_id,cliente_id,descricao,prazo,valor_centavos,status,pago,criado_em FROM servicos;
        DROP TABLE servicos; ALTER TABLE servicos_atualizados RENAME TO servicos;`);
    }
    db.exec(schema);
    if(db.prepare('PRAGMA foreign_key_check').all().length) throw new Error('Relacionamento inválido durante a atualização do banco.');
    db.exec('PRAGMA user_version=2; COMMIT');
  }catch(erro){db.exec('ROLLBACK');throw erro;}
}
module.exports={atualizarBanco};
