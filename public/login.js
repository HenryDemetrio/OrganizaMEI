const porId = id => document.getElementById(id);
let cadastro = false;
porId('alternarCadastro').addEventListener('click', () => {
  cadastro = !cadastro;
  porId('campoNome').hidden = !cadastro;
  porId('tituloLogin').textContent = cadastro ? 'Criar conta' : 'Entrar';
  porId('entrar').textContent = cadastro ? 'Cadastrar' : 'Entrar';
  porId('alternarCadastro').textContent = cadastro ? 'Já tenho uma conta' : 'Criar uma conta';
  porId('senha').autocomplete = cadastro ? 'new-password' : 'current-password';
  porId('mensagemLogin').textContent = '';
});
porId('formLogin').addEventListener('submit', async evento => {
  evento.preventDefault();
  const mensagem = porId('mensagemLogin'); mensagem.textContent = '';
  if (!porId('email').value.trim() || !porId('senha').value.trim() || (cadastro && !porId('nome').value.trim())) {
    mensagem.textContent = 'Preencha todos os campos.';return;
  }
  if (!porId('email').checkValidity()) {mensagem.textContent = 'Informe um e-mail válido.';return;}
  porId('entrar').disabled = true;
  try {
    await api(cadastro ? '/auth/cadastro' : '/auth/login', {method:'POST',body:JSON.stringify({nome:porId('nome').value,email:porId('email').value,senha:porId('senha').value})});
    location.replace('index.html');
  } catch (erro) {mensagem.textContent = erro.message;}
  finally {porId('entrar').disabled = false;}
});
if (new URLSearchParams(location.search).get('saiu') === '1') porId('mensagemLogin').textContent = 'Você saiu da sua conta.';
