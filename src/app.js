const express=require('express');
const path=require('node:path');
const {abrirBanco}=require('./database/conexao');

function criarApp(db=abrirBanco()) {
  const app=express();app.disable('x-powered-by');app.locals.db=db;
  app.use((req,res,next)=>{
    res.set({'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'same-origin',
      'Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'self'; form-action 'self'"});
    // O navegador só pode enviar alterações a partir da própria aplicação.
    if (!['GET','HEAD','OPTIONS'].includes(req.method) && req.headers.origin && req.headers.origin!==`${req.protocol}://${req.get('host')}`) return res.status(403).json({erro:'Origem não permitida.'});
    next();
  });
  app.use(express.json({limit:'20kb'}));
  app.use('/api',(req,res,next)=>{
    if (['POST','PUT','PATCH'].includes(req.method) && (!req.body || typeof req.body!=='object' || Array.isArray(req.body))) return res.status(400).json({erro:'Envie os dados como um objeto JSON.'});
    next();
  });
  app.use('/api',(req,res,next)=>{res.set('Cache-Control','no-store');next();});
  app.get('/api/health',(req,res)=>{db.prepare('SELECT 1').get();res.json({status:'ok',banco:'conectado'});});
  app.use('/api',require('./routes')(db));
  app.use('/api',(req,res)=>res.status(404).json({erro:'Rota não encontrada.'}));
  app.use('/shared',express.static(path.join(__dirname,'../shared')));
  app.use(express.static(path.join(__dirname,'../public')));
  app.use((erro,req,res,next)=>{
    if (erro.type==='entity.parse.failed') return res.status(400).json({erro:'Envie um JSON válido.'});
    if (erro.status) return res.status(erro.status).json({erro:erro.message});
    console.error(erro);res.status(500).json({erro:'Não foi possível concluir a operação.'});
  });
  return app;
}
module.exports={criarApp};
