@echo off
echo ========================================
echo   Laravel Performance Optimization
echo ========================================
echo.

echo [1/5] Clearing old caches...
docker exec buildify-php php artisan cache:clear
docker exec buildify-php php artisan config:clear
docker exec buildify-php php artisan route:clear
docker exec buildify-php php artisan view:clear

echo.
echo [2/5] Optimizing configuration...
docker exec buildify-php php artisan config:cache

echo.
echo [3/5] Optimizing routes...
docker exec buildify-php php artisan route:cache

echo.
echo [4/5] Optimizing views...
docker exec buildify-php php artisan view:cache

echo.
echo [5/5] Optimizing framework...
docker exec buildify-php php artisan optimize

echo.
echo ========================================
echo   Optimization Complete!
echo ========================================
echo.
echo Performance improvements:
echo - Configuration cached
echo - Routes cached  
echo - Views compiled
echo - Framework optimized
echo.
echo To clear optimization (during development):
echo   docker exec buildify-php php artisan optimize:clear
echo.

pause

