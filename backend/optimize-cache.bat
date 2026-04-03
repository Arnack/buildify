@echo off
echo ========================================
echo   Optimizing Cache Configuration
echo ========================================
echo.

echo Updating .env file to use Redis for cache...
powershell -Command "(Get-Content .env) -replace 'CACHE_DRIVER=.*', 'CACHE_DRIVER=redis' | Set-Content .env"
powershell -Command "(Get-Content .env) -replace 'SESSION_DRIVER=.*', 'SESSION_DRIVER=redis' | Set-Content .env"
powershell -Command "(Get-Content .env) -replace 'QUEUE_CONNECTION=.*', 'QUEUE_CONNECTION=redis' | Set-Content .env"

echo.
echo Restarting PHP container to apply changes...
docker compose restart php

echo.
echo Waiting for container to start...
timeout /t 10 /nobreak

echo.
echo Clearing and recaching...
docker exec buildify-php php artisan cache:clear
docker exec buildify-php php artisan config:cache
docker exec buildify-php php artisan optimize

echo.
echo ========================================
echo   Cache Optimization Complete!
echo ========================================
echo.
echo Changes made:
echo - CACHE_DRIVER changed to redis
echo - SESSION_DRIVER changed to redis  
echo - QUEUE_CONNECTION changed to redis
echo.
echo This will significantly improve performance!
echo.

pause

