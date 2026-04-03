<?php

namespace App\Services;

use App\Models\DealInvoice;
use App\Models\MediatorDeal;
use App\Models\MailSetting;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Config;
use Dompdf\Dompdf;
use Dompdf\Options;

class InvoiceService
{
    /**
     * Generate PDF invoice for a deal
     */
    public function generateInvoice(MediatorDeal $deal): DealInvoice
    {
        // Загружаем данные из Step 2
        $deal->load(['dealMargin.selectedExecutor.executor', 'dealExecutors', 'order.author']);
        
        // Получаем данные из Step 2 (если есть)
        $step2Data = $this->getStep2Data($deal);
        
        // Create or get existing invoice
        $invoice = $deal->invoice ?? new DealInvoice();
        
        if (!$invoice->exists) {
            $invoice->deal_id = $deal->id;
            $invoice->invoice_number = $this->generateInvoiceNumber();
            $invoice->project_budget = $step2Data['project_budget'];
            $invoice->commission_percent = $step2Data['commission_percent'];
            $invoice->commission_amount = $step2Data['commission_amount'];
            $invoice->status = 'draft';
            $invoice->save();
        }

        // Generate PDF
        Log::info('Generating PDF content', [
            'invoice_id' => $invoice->id,
            'invoice_number' => $invoice->invoice_number,
            'step2_data' => $step2Data
        ]);
        
        $pdfContent = $this->generatePdfContent($invoice);
        $fileName = 'invoices/' . $invoice->invoice_number . '.pdf';
        
        Log::info('PDF content generated', [
            'invoice_id' => $invoice->id,
            'file_size' => strlen($pdfContent),
            'file_name' => $fileName
        ]);
        
        // Save PDF to storage
        $saved = Storage::disk('public')->put($fileName, $pdfContent);
        
        Log::info('PDF saved to storage', [
            'invoice_id' => $invoice->id,
            'saved' => $saved,
            'file_path' => Storage::disk('public')->path($fileName),
            'file_exists' => Storage::disk('public')->exists($fileName)
        ]);
        
        // Update invoice with PDF URL
        $invoice->update([
            'invoice_pdf_url' => $fileName
        ]);

        Log::info('Invoice generated', [
            'deal_id' => $deal->id,
            'invoice_number' => $invoice->invoice_number,
            'file_path' => $fileName
        ]);

        return $invoice;
    }

    /**
     * Generate PDF invoice with custom form data
     */
    public function generateInvoiceWithData(MediatorDeal $deal, array $invoiceData): DealInvoice
    {
        // Подготавливаем custom_data
        $customData = [
            'invoice_date' => $invoiceData['invoice_date'] ?? now()->format('Y-m-d'),
            'from' => [
                'company_name' => $invoiceData['from_company_name'] ?? '',
                'license' => $invoiceData['from_license'] ?? '',
                'trn' => $invoiceData['from_trn'] ?? '',
                'bank_name' => $invoiceData['from_bank_name'] ?? '',
                'bank_account' => $invoiceData['from_bank_account'] ?? '',
                'iban' => $invoiceData['from_iban'] ?? '',
                'swift' => $invoiceData['from_swift'] ?? '',
                'address' => $invoiceData['from_address'] ?? '',
                'po' => $invoiceData['from_po'] ?? '',
                'phone' => $invoiceData['from_phone'] ?? '',
                'email' => $invoiceData['from_email'] ?? '',
            ],
            'to' => [
                'company_name' => $invoiceData['to_company_name'] ?? '',
                'license' => $invoiceData['to_license'] ?? '',
                'trn' => $invoiceData['to_trn'] ?? '',
                'bank_name' => $invoiceData['to_bank_name'] ?? '',
                'bank_account' => $invoiceData['to_bank_account'] ?? '',
                'iban' => $invoiceData['to_iban'] ?? '',
                'swift' => $invoiceData['to_swift'] ?? '',
                'address' => $invoiceData['to_address'] ?? '',
                'po' => $invoiceData['to_po'] ?? '',
                'phone' => $invoiceData['to_phone'] ?? '',
                'email' => $invoiceData['to_email'] ?? '',
            ],
            'financial' => [
                'subtotal' => $invoiceData['subtotal'] ?? 0,
                'vat_rate' => $invoiceData['vat_rate'] ?? 5,
                'vat_amount' => $invoiceData['vat_amount'] ?? 0,
                'total_amount' => $invoiceData['total_amount'] ?? 0,
            ],
            'notes' => $invoiceData['notes'] ?? '',
            'authorized_signature' => $invoiceData['authorized_signature'] ?? '',
        ];
        
        // Проверяем существует ли уже инвойс для этой сделки через связь
        $existingInvoice = $deal->invoice;
        
        if ($existingInvoice) {
            // Обновляем существующий инвойс (НЕ меняем invoice_number!)
            Log::info('Updating existing invoice', [
                'invoice_id' => $existingInvoice->id,
                'invoice_number' => $existingInvoice->invoice_number,
                'deal_id' => $deal->id,
            ]);
            
            $existingInvoice->update([
                'project_budget' => $invoiceData['subtotal'] ?? 0,
                'commission_percent' => $invoiceData['vat_rate'] ?? 5,
                'commission_amount' => $invoiceData['total_amount'] ?? 0,
                'status' => 'draft',
                'custom_data' => json_encode($customData),
            ]);
            $invoice = $existingInvoice;
        } else {
            // Создаём новый инвойс
            $requestedInvoiceNumber = $invoiceData['invoice_no'] ?? $this->generateInvoiceNumber();
            
            // Проверяем не занят ли номер инвойса (он должен быть уникальным глобально)
            $invoiceWithSameNumber = DealInvoice::where('invoice_number', $requestedInvoiceNumber)->first();
            
            if ($invoiceWithSameNumber) {
                // Если номер занят - генерируем новый уникальный
                Log::warning('Invoice number already exists, generating new one', [
                    'requested_number' => $requestedInvoiceNumber,
                    'existing_invoice_id' => $invoiceWithSameNumber->id,
                    'existing_deal_id' => $invoiceWithSameNumber->deal_id,
                ]);
                $requestedInvoiceNumber = $this->generateInvoiceNumber();
            }
            
            Log::info('Creating new invoice', [
                'deal_id' => $deal->id,
                'invoice_number' => $requestedInvoiceNumber,
            ]);
            
            $invoice = DealInvoice::create([
                'deal_id' => $deal->id,
                'invoice_number' => $requestedInvoiceNumber,
                'project_budget' => $invoiceData['subtotal'] ?? 0,
                'commission_percent' => $invoiceData['vat_rate'] ?? 5,
                'commission_amount' => $invoiceData['total_amount'] ?? 0,
                'status' => 'draft',
                'custom_data' => json_encode($customData),
            ]);
        }
        
        // Generate PDF with custom data
        Log::info('Generating PDF with custom data', [
            'invoice_id' => $invoice->id,
            'invoice_number' => $invoice->invoice_number,
        ]);
        
        $pdfContent = $this->generateCustomPdfContent($invoice, $invoiceData);
        $fileName = 'invoices/' . $invoice->invoice_number . '.pdf';
        
        // Save PDF to storage
        Storage::disk('public')->put($fileName, $pdfContent);
        
        // Update invoice with PDF URL
        $invoice->update([
            'invoice_pdf_url' => $fileName
        ]);

        Log::info('Invoice with custom data generated', [
            'deal_id' => $deal->id,
            'invoice_number' => $invoice->invoice_number,
            'file_path' => $fileName
        ]);

        return $invoice;
    }

    /**
     * Generate PDF content with custom form data
     */
    private function generateCustomPdfContent(DealInvoice $invoice, array $data): string
    {
        try {
            // Передаем инвойс в шаблон, чтобы использовать правильный номер из БД
            $html = $this->getCustomInvoiceTemplate($data, $invoice);

            $options = new Options();
            $options->set('defaultFont', 'Arial');
            $options->set('isRemoteEnabled', true);
            
            $dompdf = new Dompdf($options);
            $dompdf->loadHtml($html);
            $dompdf->setPaper('A4', 'portrait');
            $dompdf->render();

            return $dompdf->output();
            
        } catch (\Exception $e) {
            Log::error('Error generating custom PDF content', [
                'invoice_id' => $invoice->id,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            throw $e;
        }
    }

    /**
     * Get custom invoice HTML template
     */
    private function getCustomInvoiceTemplate(array $data, DealInvoice $invoice = null): string
    {
        // Используем номер из базы данных, если он есть, иначе из данных формы
        $invoiceNo = $invoice ? $invoice->invoice_number : ($data['invoice_no'] ?? 'N/A');
        $invoiceDate = $data['invoice_date'] ?? date('Y-m-d');
        
        // FROM
        $fromCompany = $data['from_company_name'] ?? '';
        $fromLicense = $data['from_license'] ?? '';
        $fromTrn = $data['from_trn'] ?? '';
        $fromBank = $data['from_bank_name'] ?? '';
        $fromAccount = $data['from_bank_account'] ?? '';
        $fromIban = $data['from_iban'] ?? '';
        $fromSwift = $data['from_swift'] ?? '';
        $fromAddress = $data['from_address'] ?? '';
        $fromPo = $data['from_po'] ?? '';
        $fromPhone = $data['from_phone'] ?? '';
        $fromEmail = $data['from_email'] ?? '';
        
        // TO
        $toCompany = $data['to_company_name'] ?? '';
        $toLicense = $data['to_license'] ?? '';
        $toTrn = $data['to_trn'] ?? '';
        $toBank = $data['to_bank_name'] ?? '';
        $toAccount = $data['to_bank_account'] ?? '';
        $toIban = $data['to_iban'] ?? '';
        $toSwift = $data['to_swift'] ?? '';
        $toAddress = $data['to_address'] ?? '';
        $toPo = $data['to_po'] ?? '';
        $toPhone = $data['to_phone'] ?? '';
        $toEmail = $data['to_email'] ?? '';
        
        // Financial
        $subtotal = number_format($data['subtotal'] ?? 0, 2);
        $vatRate = $data['vat_rate'] ?? 5;
        $vatAmount = number_format($data['vat_amount'] ?? 0, 2);
        $totalAmount = number_format($data['total_amount'] ?? 0, 2);
        
        $notes = $data['notes'] ?? 'No VAT has been applied in accordance with UAE VAT law.';
        $signature = $data['authorized_signature'] ?? '';

        return '
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <title>Invoice ' . htmlspecialchars($invoiceNo) . '</title>
            <style>
                body { font-family: Arial, sans-serif; margin: 30px; color: #333; font-size: 12px; }
                .header { text-align: center; margin-bottom: 30px; border-bottom: 3px solid #2563eb; padding-bottom: 15px; }
                .header h1 { margin: 0; color: #2563eb; font-size: 32px; }
                .invoice-info { display: flex; justify-content: space-between; margin-bottom: 25px; }
                .section { margin-bottom: 25px; }
                .section-title { font-size: 14px; font-weight: bold; color: #2563eb; margin-bottom: 10px; border-bottom: 2px solid #e5e7eb; padding-bottom: 5px; }
                .info-row { margin-bottom: 5px; }
                .info-label { font-weight: bold; display: inline-block; width: 120px; }
                .two-columns { display: flex; justify-content: space-between; gap: 30px; }
                .column { flex: 1; }
                .financial-table { width: 100%; border-collapse: collapse; margin-top: 20px; }
                .financial-table td { padding: 10px; border: 1px solid #e5e7eb; }
                .financial-table .label { font-weight: bold; background-color: #f3f4f6; width: 60%; }
                .financial-table .amount { text-align: right; width: 40%; }
                .total-row { background-color: #2563eb !important; color: white !important; font-size: 16px; font-weight: bold; }
                .notes { margin-top: 30px; padding: 15px; background-color: #fef3c7; border-left: 4px solid #f59e0b; }
                .signature { margin-top: 40px; }
                .signature-line { border-top: 2px solid #333; width: 300px; margin-top: 50px; padding-top: 10px; }
            </style>
        </head>
        <body>
            <div class="header">
                <h1>INVOICE</h1>
            </div>

            <div class="invoice-info">
                <div>
                    <div class="info-row"><span class="info-label">Invoice NO:</span> ' . htmlspecialchars($invoiceNo) . '</div>
                    <div class="info-row"><span class="info-label">Invoice Date:</span> ' . htmlspecialchars($invoiceDate) . '</div>
                </div>
            </div>

            <div class="two-columns">
                <div class="column">
                    <div class="section">
                        <div class="section-title">FROM</div>
                        <div class="info-row"><strong>' . htmlspecialchars($fromCompany) . '</strong></div>
                        ' . ($fromLicense ? '<div class="info-row"><span class="info-label">License:</span> ' . htmlspecialchars($fromLicense) . '</div>' : '') . '
                        ' . ($fromTrn ? '<div class="info-row"><span class="info-label">TRN:</span> ' . htmlspecialchars($fromTrn) . '</div>' : '') . '
                        ' . ($fromAddress ? '<div class="info-row"><span class="info-label">Address:</span> ' . htmlspecialchars($fromAddress) . '</div>' : '') . '
                        ' . ($fromPo ? '<div class="info-row"><span class="info-label">P.O.:</span> ' . htmlspecialchars($fromPo) . '</div>' : '') . '
                        ' . ($fromPhone ? '<div class="info-row"><span class="info-label">Phone:</span> ' . htmlspecialchars($fromPhone) . '</div>' : '') . '
                        ' . ($fromEmail ? '<div class="info-row"><span class="info-label">Email:</span> ' . htmlspecialchars($fromEmail) . '</div>' : '') . '
                        
                        ' . ($fromBank ? '<div class="info-row" style="margin-top: 10px;"><strong>Bank Details:</strong></div>' : '') . '
                        ' . ($fromBank ? '<div class="info-row"><span class="info-label">Bank:</span> ' . htmlspecialchars($fromBank) . '</div>' : '') . '
                        ' . ($fromAccount ? '<div class="info-row"><span class="info-label">Account:</span> ' . htmlspecialchars($fromAccount) . '</div>' : '') . '
                        ' . ($fromIban ? '<div class="info-row"><span class="info-label">IBAN:</span> ' . htmlspecialchars($fromIban) . '</div>' : '') . '
                        ' . ($fromSwift ? '<div class="info-row"><span class="info-label">SWIFT:</span> ' . htmlspecialchars($fromSwift) . '</div>' : '') . '
                    </div>
                </div>

                <div class="column">
                    <div class="section">
                        <div class="section-title">TO / CLIENT</div>
                        <div class="info-row"><strong>' . htmlspecialchars($toCompany) . '</strong></div>
                        ' . ($toLicense ? '<div class="info-row"><span class="info-label">License:</span> ' . htmlspecialchars($toLicense) . '</div>' : '') . '
                        ' . ($toTrn ? '<div class="info-row"><span class="info-label">TRN:</span> ' . htmlspecialchars($toTrn) . '</div>' : '') . '
                        ' . ($toAddress ? '<div class="info-row"><span class="info-label">Address:</span> ' . htmlspecialchars($toAddress) . '</div>' : '') . '
                        ' . ($toPo ? '<div class="info-row"><span class="info-label">P.O.:</span> ' . htmlspecialchars($toPo) . '</div>' : '') . '
                        ' . ($toPhone ? '<div class="info-row"><span class="info-label">Phone:</span> ' . htmlspecialchars($toPhone) . '</div>' : '') . '
                        ' . ($toEmail ? '<div class="info-row"><span class="info-label">Email:</span> ' . htmlspecialchars($toEmail) . '</div>' : '') . '
                        
                        ' . ($toBank ? '<div class="info-row" style="margin-top: 10px;"><strong>Bank Details:</strong></div>' : '') . '
                        ' . ($toBank ? '<div class="info-row"><span class="info-label">Bank:</span> ' . htmlspecialchars($toBank) . '</div>' : '') . '
                        ' . ($toAccount ? '<div class="info-row"><span class="info-label">Account:</span> ' . htmlspecialchars($toAccount) . '</div>' : '') . '
                        ' . ($toIban ? '<div class="info-row"><span class="info-label">IBAN:</span> ' . htmlspecialchars($toIban) . '</div>' : '') . '
                        ' . ($toSwift ? '<div class="info-row"><span class="info-label">SWIFT:</span> ' . htmlspecialchars($toSwift) . '</div>' : '') . '
                    </div>
                </div>
            </div>

            <div class="section">
                <div class="section-title">FINANCIAL DETAILS</div>
                <table class="financial-table">
                    <tr>
                        <td class="label">Subtotal</td>
                        <td class="amount">' . $subtotal . ' AED</td>
                    </tr>
                    <tr>
                        <td class="label">VAT (' . $vatRate . '%)</td>
                        <td class="amount">' . $vatAmount . ' AED</td>
                    </tr>
                    <tr class="total-row">
                        <td class="label">Total Amount Due</td>
                        <td class="amount">' . $totalAmount . ' AED</td>
                    </tr>
                </table>
            </div>

            ' . ($notes ? '<div class="notes"><strong>Notes:</strong><br>' . nl2br(htmlspecialchars($notes)) . '</div>' : '') . '

            ' . ($signature ? '
            <div class="signature">
                <div class="signature-line">
                    <strong>Authorized Signature:</strong><br>
                    ' . htmlspecialchars($signature) . '
                </div>
            </div>' : '') . '
        </body>
        </html>';
    }

    /**
     * Generate PDF content
     */
    private function generatePdfContent(DealInvoice $invoice): string
    {
        try {
            $deal = $invoice->deal;
            $order = $deal->order;
            
            if (!$deal || !$order) {
                throw new \Exception('Deal or Order not found for invoice');
            }
        
        // Загружаем связи для получения данных из Step 2
        $deal->load(['dealMargin.selectedExecutor.executor', 'dealExecutors']);
        
        // Получаем данные исполнителя из Step 2
        $executorName = 'Not Assigned';
        $executorPhone = '';
        $estimateAmount = 0;
        
        // Приоритет 1: Выбранный исполнитель из deal_margin
        if ($deal->dealMargin && $deal->dealMargin->selectedExecutor) {
            $selectedExec = $deal->dealMargin->selectedExecutor;
            $executorName = $selectedExec->company_name ?? 'Not Assigned';
            $executorPhone = $selectedExec->phone ?? '';
            $estimateAmount = $selectedExec->estimate_amount ?? 0;
            
            Log::info('Using selected executor from deal_margin', [
                'executor_name' => $executorName,
                'executor_phone' => $executorPhone,
                'estimate_amount' => $estimateAmount
            ]);
        }
        // Приоритет 2: Ищем is_selected = true в deal_executors
        elseif ($deal->dealExecutors) {
            $selectedExec = $deal->dealExecutors->where('is_selected', true)->first();
            if ($selectedExec) {
                $executorName = $selectedExec->company_name ?? 'Not Assigned';
                $executorPhone = $selectedExec->phone ?? '';
                $estimateAmount = $selectedExec->estimate_amount ?? 0;
                
                Log::info('Using selected executor from deal_executors', [
                    'executor_name' => $executorName,
                    'executor_phone' => $executorPhone,
                    'estimate_amount' => $estimateAmount
                ]);
            }
        }
        // Приоритет 3: Fallback на старые данные
        elseif ($deal->executor) {
            $executorName = $deal->executor->name ?? $deal->executor->company_name ?? 'Not Assigned';
            Log::info('Using executor from mediator_deal', ['executor_name' => $executorName]);
        } elseif ($order->executor_contact_name) {
            $executorName = $order->executor_contact_name;
            Log::info('Using executor from order', ['executor_name' => $executorName]);
        }
        
        // Получаем данные комиссии из invoice (они уже были установлены из Step 2 при генерации)
        $commissionPercent = $invoice->commission_percent;
        $commissionAmount = $invoice->commission_amount;
        $projectBudget = $invoice->project_budget;
        
        Log::info('Invoice data for PDF', [
            'project_budget' => $projectBudget,
            'commission_percent' => $commissionPercent,
            'commission_amount' => $commissionAmount,
            'executor_name' => $executorName
        ]);
        
        $html = $this->getInvoiceTemplate([
            'invoice_number' => $invoice->invoice_number,
            'date' => now()->format('Y-m-d'),
            'client_name' => $order->author->name ?? 'N/A',
            'client_email' => $order->author->email ?? 'N/A',
            'client_phone' => $order->author->phone ?? 'N/A',
            'order_title' => $order->title ?? 'N/A',
            'executor_company' => $executorName,
            'executor_phone' => $executorPhone,
            'budget' => number_format($projectBudget, 2),
            'commission_percent' => $commissionPercent,
            'commission_amount' => number_format($commissionAmount, 2),
            'total_amount' => number_format($commissionAmount, 2),
        ]);

        $options = new Options();
        $options->set('defaultFont', 'Arial');
        $options->set('isRemoteEnabled', true);
        
        $dompdf = new Dompdf($options);
        $dompdf->loadHtml($html);
        $dompdf->setPaper('A4', 'portrait');
        $dompdf->render();

        return $dompdf->output();
        
        } catch (\Exception $e) {
            Log::error('Error generating PDF content', [
                'invoice_id' => $invoice->id,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);
            throw $e;
        }
    }

    /**
     * Get invoice HTML template
     */
    private function getInvoiceTemplate(array $data): string
    {
        return '
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <title>Invoice ' . $data['invoice_number'] . '</title>
            <style>
                body { font-family: Arial, sans-serif; margin: 40px; color: #333; }
                .header { text-align: center; margin-bottom: 40px; border-bottom: 2px solid #333; padding-bottom: 20px; }
                .company-info { margin-bottom: 30px; }
                .invoice-info { margin-bottom: 30px; }
                .client-info { margin-bottom: 30px; }
                .items-table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
                .items-table th, .items-table td { border: 1px solid #ddd; padding: 12px; text-align: left; }
                .items-table th { background-color: #f2f2f2; font-weight: bold; }
                .total { text-align: right; font-size: 18px; font-weight: bold; margin-top: 20px; }
                .footer { margin-top: 40px; text-align: center; font-style: italic; }
            </style>
        </head>
        <body>
            <div class="header">
                <h1>INVOICE</h1>
                <h2>Buildlify Inc.</h2>
                <p>Professional Project Management Platform</p>
            </div>

            <div class="invoice-info">
                <p><strong>Invoice #:</strong> ' . $data['invoice_number'] . '</p>
                <p><strong>Date:</strong> ' . $data['date'] . '</p>
            </div>

            <div class="client-info">
                <h3>Bill To:</h3>
                <p><strong>' . $data['client_name'] . '</strong></p>
                <p>Email: ' . $data['client_email'] . '</p>
                <p>Phone: ' . $data['client_phone'] . '</p>
            </div>

            <hr style="margin: 30px 0;">

            <table class="items-table">
                <thead>
                    <tr>
                        <th>Description</th>
                        <th>Amount</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td>
                            <strong>Order:</strong> ' . $data['order_title'] . '<br>
                            <strong>Executor:</strong> ' . $data['executor_company'] . '<br>' .
                            (!empty($data['executor_phone']) ? '<strong>Executor Phone:</strong> ' . $data['executor_phone'] . '<br>' : '') . '
                            <strong>Project Budget:</strong> $' . $data['budget'] . '
                        </td>
                        <td>$' . $data['budget'] . '</td>
                    </tr>
                    <tr>
                        <td>Mediator Commission (' . $data['commission_percent'] . '%)</td>
                        <td>$' . $data['commission_amount'] . '</td>
                    </tr>
                </tbody>
            </table>

            <div class="total">
                <strong>Total Amount Due: $' . $data['total_amount'] . '</strong>
            </div>

            <hr style="margin: 30px 0;">

            <div>
                <h3>Payment Details:</h3>
                <p>Please make payment to the account details provided separately.</p>
                <p>Payment is due within 30 days of invoice date.</p>
            </div>

            <div class="footer">
                <p>Thank you for your business!</p>
                <p>For any questions regarding this invoice, please contact our support team.</p>
            </div>
        </body>
        </html>';
    }

    /**
     * Send invoice via email
     */
    public function sendInvoice(DealInvoice $invoice): bool
    {
        if (!$invoice->canBeSent()) {
            return false;
        }

        try {
            // Загружаем настройки email из БД
            $this->configureMailSettings();
            
            // Загружаем все необходимые связи
            $invoice->load(['deal.order.author', 'deal.executor']);
            
            $deal = $invoice->deal;
            $order = $deal->order;
            
            if (!$order || !$order->author) {
                throw new \Exception('Order or customer not found');
            }
            
            $clientEmail = $order->author->email;

            if (!$clientEmail) {
                throw new \Exception('Client email not found');
            }

            $pdfPath = Storage::disk('public')->path($invoice->invoice_pdf_url);
            
            if (!file_exists($pdfPath)) {
                throw new \Exception('Invoice PDF file not found');
            }
            
            Mail::send('emails.invoice', [
                'invoice' => $invoice,
                'deal' => $deal,
                'order' => $order,
            ], function ($message) use ($clientEmail, $pdfPath, $invoice) {
                $message->to($clientEmail)
                    ->subject('Invoice #' . $invoice->invoice_number . ' - Buildlify')
                    ->attach($pdfPath, [
                        'as' => 'invoice_' . $invoice->invoice_number . '.pdf',
                        'mime' => 'application/pdf',
                    ]);
            });

            $invoice->update([
                'sent_at' => now(),
                'status' => 'sent'
            ]);

            Log::info('Invoice sent via email', [
                'invoice_id' => $invoice->id,
                'client_email' => $clientEmail
            ]);

            return true;

        } catch (\Exception $e) {
            Log::error('Failed to send invoice', [
                'invoice_id' => $invoice->id,
                'error' => $e->getMessage()
            ]);
            
            return false;
        }
    }

    /**
     * Get invoice download URL
     */
    public function getInvoiceDownloadUrl(DealInvoice $invoice): ?string
    {
        if (!$invoice->invoice_pdf_url || !Storage::disk('public')->exists($invoice->invoice_pdf_url)) {
            return null;
        }

        return Storage::disk('public')->url($invoice->invoice_pdf_url);
    }

    /**
     * Get Step 2 data for the deal
     */
    private function getStep2Data(MediatorDeal $deal): array
    {
        try {
            // Приоритет 1: Получаем данные из deal_margin (Step 2)
            if ($deal->dealMargin) {
                $margin = $deal->dealMargin;
                
                Log::info('Using Step 2 data from deal_margin', [
                    'deal_id' => $deal->id,
                    'project_budget' => $margin->project_budget,
                    'commission_percent' => $margin->commission_percent,
                    'margin_amount' => $margin->margin_amount
                ]);
                
                return [
                    'project_budget' => $margin->project_budget ?? 0,
                    'commission_percent' => $margin->commission_percent ?? 0,
                    'commission_amount' => $margin->margin_amount ?? 0,
                ];
            }
            
            // Приоритет 2: Используем данные из mediator_deals
            if ($deal->commission_percent > 0 || $deal->commission_amount > 0) {
                Log::info('Using data from mediator_deals table', [
                    'deal_id' => $deal->id,
                    'project_budget' => $deal->project_budget,
                    'commission_percent' => $deal->commission_percent,
                    'commission_amount' => $deal->commission_amount
                ]);
                
                return [
                    'project_budget' => $deal->project_budget,
                    'commission_percent' => $deal->commission_percent,
                    'commission_amount' => $deal->commission_amount,
                ];
            }

            // Приоритет 3: Fallback - используем данные из заказа
            $order = $deal->order;
            $projectBudget = $order->max_amount ?? $deal->project_budget ?? 0;
            $commissionPercent = 10; // 10% по умолчанию
            $commissionAmount = $projectBudget * $commissionPercent / 100;
            
            Log::warning('Using fallback data (no Step 2 data found)', [
                'deal_id' => $deal->id,
                'project_budget' => $projectBudget,
                'commission_percent' => $commissionPercent,
                'commission_amount' => $commissionAmount
            ]);

            return [
                'project_budget' => $projectBudget,
                'commission_percent' => $commissionPercent,
                'commission_amount' => $commissionAmount,
            ];
            
        } catch (\Exception $e) {
            Log::error('Error getting Step 2 data', [
                'deal_id' => $deal->id,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            // Возвращаем значения по умолчанию
            $projectBudget = $deal->project_budget ?? 0;
            return [
                'project_budget' => $projectBudget,
                'commission_percent' => 10,
                'commission_amount' => $projectBudget * 0.1,
            ];
        }
    }

    /**
     * Get next invoice number (public method)
     */
    public function getNextInvoiceNumber(): string
    {
        return $this->generateInvoiceNumber();
    }

    /**
     * Generate unique invoice number
     */
    private function generateInvoiceNumber(): string
    {
        $prefix = 'INV';
        $year = date('Y');
        
        // Ищем последний инвойс с форматом INV-YYYY-XXX или INVYYYYMMXXXX
        // Сначала пробуем формат INV-YYYY-XXX
        // Для PostgreSQL используем SPLIT_PART, для MySQL - SUBSTRING_INDEX
        $dbConnection = config('database.default');
        if ($dbConnection === 'pgsql') {
            $orderBy = 'CAST(SPLIT_PART(invoice_number, \'-\', 3) AS INTEGER) DESC';
        } else {
            $orderBy = 'CAST(SUBSTRING_INDEX(invoice_number, "-", -1) AS UNSIGNED) DESC';
        }
        
        $lastInvoiceWithDash = DealInvoice::where('invoice_number', 'like', $prefix . '-' . $year . '-%')
            ->orderByRaw($orderBy)
            ->first();
        
        if ($lastInvoiceWithDash) {
            // Извлекаем последнюю часть номера (после последнего дефиса)
            $parts = explode('-', $lastInvoiceWithDash->invoice_number);
            $lastNumber = (int) end($parts);
            $newNumber = $lastNumber + 1;
        } else {
            // Если нет инвойсов с дефисами, пробуем старый формат INVYYYYMMXXXX
            $month = date('m');
            $lastInvoiceOldFormat = DealInvoice::where('invoice_number', 'like', $prefix . $year . $month . '%')
                ->orderBy('invoice_number', 'desc')
                ->first();
            
            if ($lastInvoiceOldFormat) {
                $lastNumber = (int) substr($lastInvoiceOldFormat->invoice_number, -4);
                $newNumber = $lastNumber + 1;
            } else {
                $newNumber = 1;
            }
        }
        
        // Формат: INV-YYYY-XXX (например, INV-2025-001)
        return $prefix . '-' . $year . '-' . str_pad($newNumber, 3, '0', STR_PAD_LEFT);
    }

    /**
     * Configure mail settings from database
     */
    private function configureMailSettings(): void
    {
        // Получаем настройки из БД (с кешем)
        $fromAddress = MailSetting::getFromAddress();
        $fromName = MailSetting::getFromName();
        $smtpHost = MailSetting::getSmtpHost();
        $smtpPort = MailSetting::getSmtpPort();
        $smtpUsername = MailSetting::getSmtpUsername();
        $smtpPassword = MailSetting::getSmtpPassword();
        $smtpEncryption = MailSetting::getSmtpEncryption();

        // Динамически обновляем конфигурацию Laravel
        Config::set('mail.from.address', $fromAddress);
        Config::set('mail.from.name', $fromName);
        Config::set('mail.mailers.smtp.host', $smtpHost);
        Config::set('mail.mailers.smtp.port', $smtpPort);
        Config::set('mail.mailers.smtp.username', $smtpUsername);
        Config::set('mail.mailers.smtp.password', $smtpPassword);
        Config::set('mail.mailers.smtp.encryption', $smtpEncryption);

        Log::info('Mail settings configured from database', [
            'from_address' => $fromAddress,
            'smtp_host' => $smtpHost,
        ]);
    }
}