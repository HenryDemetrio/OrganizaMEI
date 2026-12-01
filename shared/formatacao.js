(function(root,factory){
  const util=factory();
  if(typeof module==='object' && module.exports) module.exports=util;
  else root.Formatacao=util;
})(typeof globalThis==='object'?globalThis:this,function(){
  function centavos(valor) {
    if(typeof valor==='number') {
      if(!Number.isFinite(valor) || valor<0 || valor>99999999.99 || Math.abs(valor*100-Math.round(valor*100))>0.00001) throw new Error('Informe um valor válido, com até duas casas decimais. Ex.: 1.200,50.');
      return Math.round(valor*100);
    }
    if(typeof valor!=='string') throw new Error('Informe o valor em reais.');
    let s=valor.trim().replace(/^R\$\s*/, '');
    if(/^\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?$/.test(s)) s=s.replace(/\./g,'').replace(',','.');
    else if(/^\d+(?:,\d{1,2})?$/.test(s)) s=s.replace(',','.');
    else if(!/^\d+(?:\.\d{1,2})?$/.test(s)) throw new Error('Informe um valor válido, com até duas casas decimais. Ex.: 1.200,50.');
    return centavos(Number(s));
  }
  function quantidade(valor) {
    if(valor===undefined || valor===null || valor==='') return null;
    const s=String(valor).trim();
    if(!/^\d+(?:[,.]\d{1,3})?$/.test(s)) throw new Error('Informe a quantidade com até três casas decimais. Ex.: 12,5.');
    const n=Number(s.replace(',','.'));
    if(!Number.isFinite(n) || n<=0 || n>1000000) throw new Error('A quantidade deve ser maior que zero e no máximo 1.000.000.');
    return n;
  }
  const moeda=valor=>Number(valor).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
  const valorCampo=valor=>Number(valor).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
  const numero=valor=>Number(valor).toLocaleString('pt-BR',{maximumFractionDigits:3});
  function hoje(data=new Date()) {
    const partes=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(data);
    const get=tipo=>partes.find(p=>p.type===tipo).value;
    return get('year')+'-'+get('month')+'-'+get('day');
  }
  function atraso(servico,data=hoje()) {
    if(servico.status==='Concluído' || servico.prazo>=data)return 0;
    return Math.round((Date.parse(data+'T12:00:00Z')-Date.parse(servico.prazo+'T12:00:00Z'))/86400000);
  }
  return {centavos,quantidade,moeda,valorCampo,numero,hoje,atraso};
});
