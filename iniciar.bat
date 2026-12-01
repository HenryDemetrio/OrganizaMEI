@echo off
set PORT=8000
cd /d "%~dp0"
node -e "if(Number(process.versions.node.split('.')[0]) < 24) process.exit(1)" >nul 2>&1
if errorlevel 1 (
  echo Instale o Node.js 24 LTS ou mais recente e tente novamente.
  pause
  exit /b 1
)
if not exist node_modules\express (
  call npm ci
  if errorlevel 1 (
    echo Nao foi possivel instalar as dependencias. Confira sua conexao.
    pause
    exit /b 1
  )
)
call npm run demo
if errorlevel 1 (
  echo Nao foi possivel preparar o banco.
  pause
  exit /b 1
)
echo Abra http://127.0.0.1:8000/login.html no navegador. Deixe esta janela aberta.
call npm start
pause
