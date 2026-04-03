<?php

return [
    /*
    |--------------------------------------------------------------------------
    | Notification Language Lines
    |--------------------------------------------------------------------------
    |
    | The following language lines are used for push notifications and
    | in-app notifications that are sent to users.
    |
    */

    // Order Response Notifications
    'order_response' => [
        'title' => 'New response to your order!',
        'message' => 'Executor :executor_name responded to order ":order_title"',
    ],
    
    // Mediator Response Notifications
    'mediator_response' => [
        'title' => 'Mediator responded to your order!',
        'message' => 'Mediator :mediator_name responded to order ":order_title"',
    ],
    
    // Mediator Took Order Notification
    'mediator_took_order' => [
        'title' => 'Mediator took your order!',
        'message' => 'Mediator :mediator_name has taken your order ":order_title" for processing',
    ],
    
    // Executor Selected by Mediator Notification
    'executor_selected_by_mediator' => [
        'title' => 'You have been selected by mediator!',
        'message' => 'Mediator :mediator_name has selected you for order ":order_title"',
    ],

    // Executor Selected Notifications
    'executor_selected' => [
        'title' => 'You have been selected for an order!',
        'message' => 'You have been assigned as executor for order ":order_title"',
        'email_subject' => 'You have been selected for an order!',
        'email_message' => 'Congratulations! You have been selected to execute order ":order_title" (#:order_id). Please confirm acceptance within 24 hours.',
    ],

    // Order Status Change Notifications
    'order_status' => [
        'search_executor' => [
            'customer_title' => 'Order created',
            'customer_message' => 'Your order has been created and is searching for an executor',
            'executor_title' => 'New order',
            'executor_message' => 'A new order is available for execution',
        ],
        'selecting_executor' => [
            'customer_title' => 'Responses received',
            'customer_message' => 'Your order has received responses',
            'executor_title' => 'Customer is selecting executor',
            'executor_message' => 'The customer is reviewing responses',
        ],
        'executor_selected' => [
            'customer_title' => 'Executor selected',
            'customer_message' => 'An executor has been selected for your order',
            'executor_title' => 'You have been selected as executor',
            'executor_message' => 'You have been selected as the executor for this order',
        ],
        'in_work' => [
            'customer_title' => 'Order in progress',
            'customer_message' => 'The executor has started working on the order',
            'executor_title' => 'Order taken to work',
            'executor_message' => 'You have taken the order to work',
        ],
        'awaiting_confirmation' => [
            'customer_title' => 'Work completed',
            'customer_message' => 'The executor has completed the work, confirmation required',
            'executor_title' => 'Work sent for review',
            'executor_message' => 'You have completed the work, awaiting customer confirmation',
        ],
        'work_completed' => [
            'customer_title' => 'Work completed',
            'customer_message' => 'Executor :executor_name has completed work on order ":order_title". Please check the result.',
        ],
        'work_accepted' => [
            'executor_title' => 'Work accepted',
            'executor_message' => 'Customer :customer_name has accepted your work on order ":order_title".',
        ],
        'work_rejected' => [
            'executor_title' => 'Work rejected',
            'executor_message' => 'Customer :customer_name has rejected your work on order ":order_title".',
        ],
        'customer_completed_order' => [
            'executor_title' => 'Customer completed order',
            'executor_message_completed' => 'Customer :customer_name has completed order ":order_title". Order is fully completed!',
            'executor_message_pending' => 'Customer :customer_name has completed order ":order_title". Complete the order from your side for full closure.',
        ],
        'executor_refused' => [
            'customer_title' => 'Executor refused',
            'customer_message' => 'Executor :executor_name has refused to complete order ":order_title".',
        ],
        'closed' => [
            'customer_title' => 'Order closed',
            'customer_message' => 'The order ":title" has been successfully completed by mediator :mediator_name',
            'executor_title' => 'Order successfully completed',
            'executor_message' => 'The order has been successfully completed and closed',
        ],
        'rejected' => [
            'customer_title' => 'Work rejected',
            'customer_message' => 'The work has been rejected, revision required',
            'executor_title' => 'Work rejected by customer',
            'executor_message' => 'The customer has rejected the work, revision required',
        ],
        'cancelled' => [
            'customer_title' => 'Order cancelled',
            'customer_message' => 'The order ":title" has been cancelled by mediator :mediator_name',
            'executor_title' => 'Order cancelled by customer',
            'executor_message' => 'The customer has cancelled the order',
        ],
    ],

    // Payment Notifications
    'payment' => [
        'success' => [
            'title' => 'Payment successful',
            'message' => 'Your payment has been processed successfully',
        ],
        'failed' => [
            'title' => 'Payment failed',
            'message' => 'Payment processing failed. Please try again',
        ],
    ],

    // Verification Notifications
    'verification' => [
        'status_changed' => [
            'approved_title' => 'Verification approved',
            'approved_message' => 'Your executor verification has been approved',
            'rejected_title' => 'Verification rejected',
            'rejected_message' => 'Your verification request has been rejected',
            'pending_title' => 'Verification status updated',
            'pending_message' => 'Your verification status has been updated',
        ],
        'license_uploaded' => [
            'title' => 'License uploaded',
            'message' => 'Your license has been uploaded successfully and is pending review',
        ],
    ],

    // Mediator Notifications
    'mediator' => [
        'assigned' => [
            'title' => 'Mediator assigned',
            'message' => 'A mediator has been assigned to your order',
        ],
    ],

    // Executor Assignment
    'executor' => [
        'assigned' => [
            'title' => 'Executor assigned',
            'message' => 'An executor has been assigned to your order',
        ],
    ],

    // Generic Notifications
    'generic' => [
        'info' => [
            'title' => 'Notification',
            'message' => 'You have a new notification',
        ],
    ],

    // Subscription
    'subscription_description' => 'Subscription for :days days',

    // Admin Notifications
    'executor_verified' => 'Executor :name successfully verified',
    'executor_verification_rejected' => 'Verification of executor :name rejected',
    'new_license_for_verification' => 'New License for Verification',
    'executor_uploaded_license' => 'Executor :name uploaded a license for verification',
    'verification_completed' => 'Verification Completed',
    'license_approved' => 'License Approved',
    'license_rejected' => 'License Rejected',
    'executor_license_approved' => 'License of executor :name was approved',
    'executor_license_rejected' => 'License of executor :name was rejected',

    // Order Work Notifications
    'order_started_title' => 'Order Started',
    'order_started_message' => 'You have been selected as executor for order ":title". Work has started automatically.',
    'order_taken_to_work_title' => 'Order Taken to Work',
    'order_taken_to_work_message' => 'Order ":title" has been taken to work by :executor_name',

    // Contact Exchange Notifications
    'contacts_exchanged' => [
        'title' => 'Contacts Exchanged',
        'message' => 'Contacts have been exchanged for order ":order_title". You can now contact the customer.',
    ],

    // Response Rejection Notifications
    'response_rejected' => [
        'title' => 'Response Rejected',
        'message' => 'Your response to order ":order_title" was rejected by the customer',
    ],
];

