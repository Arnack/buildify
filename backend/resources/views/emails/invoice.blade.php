<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>Invoice #{{ $invoice->invoice_number }}</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 0; padding: 20px; color: #333; }
        .container { max-width: 600px; margin: 0 auto; }
        .header { text-align: center; margin-bottom: 30px; border-bottom: 2px solid #333; padding-bottom: 20px; }
        .content { margin-bottom: 30px; }
        .footer { text-align: center; font-size: 12px; color: #666; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Invoice #{{ $invoice->invoice_number }}</h1>
            <h2>Buildlify Inc.</h2>
        </div>

        <div class="content">
            <p>Dear {{ $order->author->name ?? 'Customer' }},</p>

            <p>Please find attached your invoice for the following project:</p>

            <ul>
                <li><strong>Project:</strong> {{ $order->title ?? 'N/A' }}</li>
                <li><strong>Executor:</strong> {{ $deal->executor->name ?? 'Not assigned' }}</li>
                <li><strong>Project Budget:</strong> ${{ number_format($invoice->project_budget, 2) }}</li>
                <li><strong>Commission ({{ $invoice->commission_percent }}%):</strong> ${{ number_format($invoice->commission_amount, 2) }}</li>
            </ul>

            <p>The detailed invoice is attached as a PDF file.</p>

            <p>Please make payment within 30 days of the invoice date.</p>

            <p>If you have any questions regarding this invoice, please don't hesitate to contact us.</p>

            <p>Thank you for your business!</p>
        </div>

        <div class="footer">
            <p>Buildlify Inc. - Professional Project Management Platform</p>
            <p>This is an automated email. Please do not reply to this address.</p>
        </div>
    </div>
</body>
</html>
