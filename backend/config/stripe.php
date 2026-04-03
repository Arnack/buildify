<?php

return [
    /*
     * Stripe Secret Key
     * Используйте sk_test_ для тестирования, sk_live_ для production
     */
    'secret' => env('STRIPE_SECRET'),

    /*
     * Stripe Publishable Key
     * Используйте pk_test_ для тестирования, pk_live_ для production
     */
    'key' => env('STRIPE_KEY'),

    /*
     * Stripe Webhook Secret
     * Получите в Stripe Dashboard → Developers → Webhooks
     */
    'webhook_secret' => env('STRIPE_WEBHOOK_SECRET'),

    /*
     * Модель для Stripe Customer
     */
    'model' => env('STRIPE_MODEL', App\Models\User::class),

    /*
     * Валюта по умолчанию
     */
    'currency' => env('CASHIER_CURRENCY', 'aed'),
];
