const {abrirBanco}=require('../src/database/conexao');
const {gerarHash}=require('../src/controllers/authController');
const db=abrirBanco();
const email='grupo@organizamei.local';
if (!db.prepare('SELECT id FROM usuarios WHERE email=?').get(email)) {
  db.exec('BEGIN');
  try {
    const usuario=Number(db.prepare('INSERT INTO usuarios(nome,email,senha_hash) VALUES(?,?,?)').run('Henry e Filipe',email,gerarHash('Organiza2026!')).lastInsertRowid);
    const cliente=db.prepare('INSERT INTO clientes(usuario_id,nome,telefone,email) VALUES(?,?,?,?)');
    const ana=Number(cliente.run(usuario,'Ana Souza','(19) 90000-0001','ana@example.com').lastInsertRowid);
    const bruno=Number(cliente.run(usuario,'Bruno Lima','(19) 90000-0002','bruno@example.com').lastInsertRowid);
    const carla=Number(cliente.run(usuario,'Carla Alves','(19) 90000-0003','carla@example.com').lastInsertRowid);
    const servico=db.prepare('INSERT INTO servicos(usuario_id,cliente_id,descricao,prazo,valor_centavos,status,pago) VALUES(?,?,?,?,?,?,?)');
    servico.run(usuario,ana,'Manutenção elétrica','2026-10-28',30000,'Em andamento',0);
    servico.run(usuario,bruno,'Instalação de luminárias','2026-10-29',18000,'Pendente',0);
    servico.run(usuario,carla,'Revisão de tomadas','2026-10-25',45000,'Concluído',1);
    db.exec('COMMIT');console.log('Conta de demonstração criada com três clientes e três serviços.');
  }catch(erro){db.exec('ROLLBACK');throw erro;}
}else console.log('A conta de demonstração já existe. Os registros foram mantidos.');
db.close();
console.log('Login: grupo@organizamei.local | Senha: Organiza2026!');
