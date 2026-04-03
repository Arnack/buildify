<?php

return [
    /*
    |--------------------------------------------------------------------------
    | Notification Language Lines (Arabic)
    |--------------------------------------------------------------------------
    |
    | The following language lines are used for push notifications and
    | in-app notifications that are sent to users.
    |
    */

    // Order Response Notifications
    'order_response' => [
        'title' => 'استجابة جديدة لطلبك!',
        'message' => 'المنفذ :executor_name استجاب للطلب ":order_title"',
    ],
    
    // Mediator Response Notifications
    'mediator_response' => [
        'title' => 'استجاب الوسيط لطلبك!',
        'message' => 'الوسيط :mediator_name استجاب للطلب ":order_title"',
    ],
    
    // Mediator Took Order Notification
    'mediator_took_order' => [
        'title' => 'الوسيط أخذ طلبك!',
        'message' => 'الوسيط :mediator_name أخذ طلبك ":order_title" للمعالجة',
    ],
    
    // Executor Selected by Mediator Notification
    'executor_selected_by_mediator' => [
        'title' => 'تم اختيارك من قبل الوسيط!',
        'message' => 'الوسيط :mediator_name اختارك للطلب ":order_title"',
    ],

    // Executor Selected Notifications
    'executor_selected' => [
        'title' => 'لقد تم اختيارك للطلب!',
        'message' => 'لقد تم تعيينك كمنفذ للطلب ":order_title"',
        'email_subject' => 'لقد تم اختيارك للطلب!',
        'email_message' => 'تهانينا! لقد تم اختيارك لتنفيذ الطلب ":order_title" (#:order_id). يرجى تأكيد القبول في غضون 24 ساعة.',
    ],

    // Order Status Change Notifications
    'order_status' => [
        'search_executor' => [
            'customer_title' => 'تم إنشاء الطلب',
            'customer_message' => 'تم إنشاء طلبك ويبحث عن منفذ',
            'executor_title' => 'طلب جديد',
            'executor_message' => 'طلب جديد متاح للتنفيذ',
        ],
        'selecting_executor' => [
            'customer_title' => 'تم استلام الردود',
            'customer_message' => 'تلقى طلبك ردودًا',
            'executor_title' => 'العميل يختار المنفذ',
            'executor_message' => 'العميل يراجع الردود',
        ],
        'executor_selected' => [
            'customer_title' => 'تم اختيار المنفذ',
            'customer_message' => 'تم اختيار منفذ لطلبك',
            'executor_title' => 'تم اختيارك كمنفذ',
            'executor_message' => 'تم اختيارك كمنفذ لهذا الطلب',
        ],
        'in_work' => [
            'customer_title' => 'الطلب قيد التنفيذ',
            'customer_message' => 'بدأ المنفذ العمل على الطلب',
            'executor_title' => 'تم أخذ الطلب للعمل',
            'executor_message' => 'لقد أخذت الطلب للعمل',
        ],
        'awaiting_confirmation' => [
            'customer_title' => 'تم إكمال العمل',
            'customer_message' => 'أكمل المنفذ العمل، التأكيد مطلوب',
            'executor_title' => 'تم إرسال العمل للمراجعة',
            'executor_message' => 'لقد أكملت العمل، في انتظار تأكيد العميل',
        ],
        'work_completed' => [
            'customer_title' => 'تم إكمال العمل',
            'customer_message' => 'أكمل المنفذ :executor_name العمل على الطلب ":order_title". يرجى مراجعة النتيجة.',
        ],
        'work_accepted' => [
            'executor_title' => 'تم قبول العمل',
            'executor_message' => 'قبل العميل :customer_name عملك على الطلب ":order_title".',
        ],
        'work_rejected' => [
            'executor_title' => 'تم رفض العمل',
            'executor_message' => 'رفض العميل :customer_name عملك على الطلب ":order_title".',
        ],
        'customer_completed_order' => [
            'executor_title' => 'أكمل العميل الطلب',
            'executor_message_completed' => 'أكمل العميل :customer_name الطلب ":order_title". الطلب مكتمل بالكامل!',
            'executor_message_pending' => 'أكمل العميل :customer_name الطلب ":order_title". أكمل الطلب من جانبك للإغلاق الكامل.',
        ],
        'executor_refused' => [
            'customer_title' => 'رفض المنفذ',
            'customer_message' => 'رفض المنفذ :executor_name تنفيذ الطلب ":order_title".',
        ],
        'closed' => [
            'customer_title' => 'تم إغلاق الطلب',
            'customer_message' => 'تم إكمال الطلب ":title" بنجاح من قبل الوسيط :mediator_name',
            'executor_title' => 'تم إكمال الطلب بنجاح',
            'executor_message' => 'تم إكمال الطلب بنجاح وإغلاقه',
        ],
        'rejected' => [
            'customer_title' => 'تم رفض العمل',
            'customer_message' => 'تم رفض العمل، التنقيح مطلوب',
            'executor_title' => 'رفض العميل العمل',
            'executor_message' => 'رفض العميل العمل، التنقيح مطلوب',
        ],
        'cancelled' => [
            'customer_title' => 'تم إلغاء الطلب',
            'customer_message' => 'تم إلغاء الطلب ":title" من قبل الوسيط :mediator_name',
            'executor_title' => 'ألغى العميل الطلب',
            'executor_message' => 'ألغى العميل الطلب',
        ],
    ],

    // Payment Notifications
    'payment' => [
        'success' => [
            'title' => 'نجحت عملية الدفع',
            'message' => 'تمت معالجة دفعتك بنجاح',
        ],
        'failed' => [
            'title' => 'فشلت عملية الدفع',
            'message' => 'فشلت معالجة الدفع. يرجى المحاولة مرة أخرى',
        ],
    ],

    // Verification Notifications
    'verification' => [
        'status_changed' => [
            'approved_title' => 'تمت الموافقة على التحقق',
            'approved_message' => 'تمت الموافقة على التحقق من المنفذ الخاص بك',
            'rejected_title' => 'تم رفض التحقق',
            'rejected_message' => 'تم رفض طلب التحقق الخاص بك',
            'pending_title' => 'تم تحديث حالة التحقق',
            'pending_message' => 'تم تحديث حالة التحقق الخاصة بك',
        ],
        'license_uploaded' => [
            'title' => 'تم تحميل الترخيص',
            'message' => 'تم تحميل ترخيصك بنجاح وهو قيد المراجعة',
        ],
    ],

    // Mediator Notifications
    'mediator' => [
        'assigned' => [
            'title' => 'تم تعيين وسيط',
            'message' => 'تم تعيين وسيط لطلبك',
        ],
    ],

    // Executor Assignment
    'executor' => [
        'assigned' => [
            'title' => 'تم تعيين منفذ',
            'message' => 'تم تعيين منفذ لطلبك',
        ],
    ],

    // Generic Notifications
    'generic' => [
        'info' => [
            'title' => 'إشعار',
            'message' => 'لديك إشعار جديد',
        ],
    ],

    // Subscription
    'subscription_description' => 'اشتراك لمدة :days أيام',

    // Admin Notifications
    'executor_verified' => 'تم التحقق من المنفذ :name بنجاح',
    'executor_verification_rejected' => 'تم رفض التحقق من المنفذ :name',
    'new_license_for_verification' => 'ترخيص جديد للتحقق',
    'executor_uploaded_license' => 'قام المنفذ :name بتحميل ترخيص للتحقق',
    'verification_completed' => 'تم إكمال التحقق',
    'license_approved' => 'تمت الموافقة على الترخيص',
    'license_rejected' => 'تم رفض الترخيص',
    'executor_license_approved' => 'تمت الموافقة على ترخيص المنفذ :name',
    'executor_license_rejected' => 'تم رفض ترخيص المنفذ :name',

    // Order Work Notifications
    'order_started_title' => 'تم بدء الطلب',
    'order_started_message' => 'تم اختيارك كمنفذ للطلب ":title". بدأت العمل تلقائياً.',
    'order_taken_to_work_title' => 'تم أخذ الطلب للعمل',
    'order_taken_to_work_message' => 'تم أخذ الطلب ":title" للعمل من قبل :executor_name',

    // Contact Exchange Notifications
    'contacts_exchanged' => [
        'title' => 'تم تبادل جهات الاتصال',
        'message' => 'تم تبادل جهات الاتصال للطلب ":order_title". يمكنك الآن الاتصال بالعميل.',
    ],

    // Response Rejection Notifications
    'response_rejected' => [
        'title' => 'تم رفض الاستجابة',
        'message' => 'تم رفض استجابتك على الطلب ":order_title" من قبل العميل',
    ],
];

