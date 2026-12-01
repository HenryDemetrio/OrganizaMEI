const {DatabaseSync} = require('node:sqlite');
const {existsSync,mkdirSync} = require('node:fs');
const {randomBytes} = require('node:crypto');
const path = require('node:path');

function criarBackup({arquivo=process.env.DB_PATH || path.join(__dirname,'../data/organizamei.sqlite'), destino}={}) {
  arquivo=path.resolve(arquivo);
  if (!existsSync(arquivo)) throw new Error('Banco não encontrado. Inicie o OrganizaMEI antes de gerar o backup.');
  const marca=new Date().toISOString().replace(/:/g,'-');
  destino=path.resolve(destino || path.join(__dirname,'../backups',`organizamei-${marca}-${randomBytes(3).toString('hex')}.sqlite`));
  if (existsSync(destino)) throw new Error('O arquivo de destino já existe. Escolha outro nome para preservar a cópia anterior.');
  mkdirSync(path.dirname(destino),{recursive:true});
  const db=new DatabaseSync(arquivo,{readOnly:true});
  try {
    db.exec('PRAGMA busy_timeout=5000');
    db.exec("VACUUM INTO '"+destino.replace(/'/g,"''")+"'");
  } finally {db.close();}
  const copia=new DatabaseSync(destino,{readOnly:true});
  try {
    if (Object.values(copia.prepare('PRAGMA integrity_check').get())[0]!=='ok') throw new Error('A verificação de integridade do backup falhou.');
    if (copia.prepare('PRAGMA foreign_key_check').all().length) throw new Error('O backup apresenta relacionamentos inconsistentes.');
  } finally {copia.close();}
  return destino;
}
if (require.main===module) {
  try {console.log('Backup criado: '+criarBackup());}
  catch (erro) {console.error(erro.message);process.exitCode=1;}
}
module.exports={criarBackup};
