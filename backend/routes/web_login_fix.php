<?php

// Quick fix: Add to routes/web.php after line 38

// Login route redirect (required by Laravel auth)
Route::get('/login', function() {
    return redirect('/admin/login');
})->name('login');












