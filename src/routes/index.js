const {Router}=require('express');
const {autenticar}=require('../middleware/autenticacao');
module.exports=db=>{
  const router=Router();
  const auth=require('../controllers/authController').controllers(db);
  router.post('/auth/cadastro',auth.cadastrar);
  router.post('/auth/login',auth.entrar);
  router.use(autenticar(db));
  router.get('/auth/me',auth.atual);router.post('/auth/logout',auth.sair);
  const clientes=require('../controllers/clientesController')(db);
  router.get('/clientes',clientes.listar);router.post('/clientes',clientes.cadastrar);
  router.put('/clientes/:id',clientes.editar);router.delete('/clientes/:id',clientes.excluir);
  const servicos=require('../controllers/servicosController')(db);
  router.get('/servicos',servicos.listar);router.post('/servicos',servicos.cadastrar);
  router.put('/servicos/:id',servicos.editar);router.patch('/servicos/:id',servicos.atualizar);router.delete('/servicos/:id',servicos.excluir);
  router.get('/resumo',require('../controllers/resumoController')(db));
  return router;
};
