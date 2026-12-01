const {criarApp}=require('./app');
const porta=Number(process.env.PORT || 8000);
const servidor=criarApp().listen(porta,'127.0.0.1',()=>console.log(`OrganizaMEI em http://127.0.0.1:${porta}/login.html`));
servidor.on('error',erro=>{
  console.error(erro.code==='EADDRINUSE' ? `A porta ${porta} já está em uso. Confira se o OrganizaMEI já está aberto em outro terminal.` : erro.message);
  process.exitCode=1;
});
process.on('SIGINT',()=>servidor.close(()=>process.exit(0)));
