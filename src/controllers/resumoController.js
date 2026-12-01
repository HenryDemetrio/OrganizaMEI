const {hoje}=require('../../shared/formatacao');
module.exports = db => (req,res) => {
  const clientes=db.prepare('SELECT COUNT(*) AS total FROM clientes WHERE usuario_id=?').get(req.usuario.id).total;
  const r=db.prepare(`SELECT COUNT(*) AS servicos,COALESCE(SUM(status='Em andamento'),0) AS andamento,
    COALESCE(SUM(CASE WHEN pago=0 THEN valor_centavos ELSE 0 END),0) AS pendente
    FROM servicos WHERE usuario_id=?`).get(req.usuario.id);
  const atrasados=db.prepare("SELECT COUNT(*) AS total FROM servicos WHERE usuario_id=? AND status<>'Concluído' AND prazo<?").get(req.usuario.id,hoje()).total;
  res.json({clientes,servicos:r.servicos,andamento:r.andamento,pendente:r.pendente/100,atrasados});
};
