// As telas usam a mesma API; a sessão é enviada pelo navegador no cookie.
async function api(caminho, opcoes = {}) {
  const resposta = await fetch('/api' + caminho, {
    credentials: 'same-origin', ...opcoes,
    headers: {'Content-Type': 'application/json', ...opcoes.headers}
  });
  if (resposta.status === 204) return null;
  const dados = await resposta.json();
  if (!resposta.ok) {
    if (resposta.status === 401 && !location.pathname.endsWith('login.html')) location.replace('login.html');
    throw new Error(dados.erro || 'Não foi possível concluir a operação.');
  }
  return dados;
}
