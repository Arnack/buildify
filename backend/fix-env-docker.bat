@echo off
echo Updating .env file for Docker...

powershell -Command "(Get-Content .env) -replace 'DB_HOST=.*', 'DB_HOST=postgres' | Set-Content .env"
powershell -Command "(Get-Content .env) -replace 'DB_PORT=.*', 'DB_PORT=5432' | Set-Content .env"
powershell -Command "(Get-Content .env) -replace 'DB_DATABASE=.*', 'DB_DATABASE=buildlify_new' | Set-Content .env"
powershell -Command "(Get-Content .env) -replace 'DB_USERNAME=.*', 'DB_USERNAME=buildlify' | Set-Content .env"
powershell -Command "(Get-Content .env) -replace 'DB_PASSWORD=.*', 'DB_PASSWORD=buildlify123' | Set-Content .env"

echo Done! Now restart containers:
echo docker compose down
echo docker compose up -d

pause

