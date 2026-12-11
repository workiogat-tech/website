<?php
/**
 * Email Service using SMTP
 * For cPanel email configuration
 */

require_once __DIR__ . '/../config/config.php';

class EmailService {
    private $smtpHost;
    private $smtpPort;
    private $smtpSecure;
    private $smtpUser;
    private $smtpPass;
    private $fromEmail;
    private $fromName;
    
    public function __construct() {
        $this->smtpHost = SMTP_HOST;
        $this->smtpPort = SMTP_PORT;
        $this->smtpSecure = SMTP_SECURE;
        $this->smtpUser = SMTP_USER;
        $this->smtpPass = SMTP_PASS;
        $this->fromEmail = SMTP_FROM_EMAIL ?: SMTP_USER;
        $this->fromName = SMTP_FROM_NAME;
    }
    
    /**
     * Send email using PHP mail() function with SMTP headers
     * For cPanel, you can use PHPMailer library or native mail()
     */
    public function sendEmail($to, $subject, $html, $text = '') {
        // If SMTP is not configured, use PHP mail()
        if (empty($this->smtpUser) || empty($this->smtpPass)) {
            return $this->sendViaPHPMail($to, $subject, $html, $text);
        }
        
        // Use PHPMailer if available, otherwise use mail()
        if (class_exists('PHPMailer\PHPMailer\PHPMailer')) {
            return $this->sendViaPHPMailer($to, $subject, $html, $text);
        } else {
            return $this->sendViaPHPMail($to, $subject, $html, $text);
        }
    }
    
    /**
     * Send email using PHP mail() function
     */
    private function sendViaPHPMail($to, $subject, $html, $text) {
        $headers = [
            'MIME-Version: 1.0',
            'Content-Type: text/html; charset=UTF-8',
            'From: ' . $this->fromName . ' <' . $this->fromEmail . '>',
            'Reply-To: ' . $this->fromEmail,
            'X-Mailer: PHP/' . phpversion()
        ];
        
        $message = $html;
        if (empty($html)) {
            $message = $text;
            $headers[1] = 'Content-Type: text/plain; charset=UTF-8';
        }
        
        $result = mail($to, $subject, $message, implode("\r\n", $headers));
        
        if ($result) {
            error_log("Email sent successfully to: $to");
            return ['success' => true, 'message' => 'Email sent successfully'];
        } else {
            error_log("Failed to send email to: $to");
            return ['success' => false, 'error' => 'Failed to send email'];
        }
    }
    
    /**
     * Send email using PHPMailer (if installed)
     */
    private function sendViaPHPMailer($to, $subject, $html, $text) {
        try {
            $mail = new PHPMailer\PHPMailer\PHPMailer(true);
            
            // Server settings
            $mail->isSMTP();
            $mail->Host = $this->smtpHost;
            $mail->SMTPAuth = true;
            $mail->Username = $this->smtpUser;
            $mail->Password = $this->smtpPass;
            $mail->SMTPSecure = $this->smtpSecure ? PHPMailer\PHPMailer\PHPMailer::ENCRYPTION_SMTPS : PHPMailer\PHPMailer\PHPMailer::ENCRYPTION_STARTTLS;
            $mail->Port = $this->smtpPort;
            $mail->CharSet = 'UTF-8';
            
            // Recipients
            $mail->setFrom($this->fromEmail, $this->fromName);
            $mail->addAddress($to);
            $mail->addReplyTo($this->fromEmail, $this->fromName);
            
            // Content
            $mail->isHTML(true);
            $mail->Subject = $subject;
            $mail->Body = $html;
            $mail->AltBody = $text ?: strip_tags($html);
            
            $mail->send();
            return ['success' => true, 'message' => 'Email sent successfully'];
        } catch (Exception $e) {
            error_log("PHPMailer Error: " . $mail->ErrorInfo);
            return ['success' => false, 'error' => $mail->ErrorInfo];
        }
    }
    
    /**
     * Send contact form email
     */
    public function sendContactFormEmail($data, $contactEmail) {
        $html = $this->getContactFormEmailTemplate($data);
        $text = $this->getContactFormEmailText($data);
        
        $subject = 'New Contact Form Submission';
        if (!empty($data['subject'])) {
            $subject .= ' - ' . $data['subject'];
        }
        $subject .= ' - ' . ($data['name'] ?? 'Website Visitor');
        
        $results = [];
        
        // Send to contact email if provided
        if (!empty($contactEmail)) {
            $results[] = $this->sendEmail($contactEmail, $subject, $html, $text);
        }
        
        // Send to admin emails from .env
        $adminEmails = ADMIN_EMAILS;
        if (!empty($adminEmails)) {
            $emails = array_map('trim', explode(',', $adminEmails));
            foreach ($emails as $email) {
                if (filter_var($email, FILTER_VALIDATE_EMAIL)) {
                    $results[] = $this->sendEmail($email, $subject, $html, $text);
                }
            }
        }
        
        if (empty($results)) {
            return ['success' => false, 'message' => 'No recipient emails configured'];
        }
        
        return ['success' => true, 'message' => 'Emails sent to ' . count($results) . ' recipient(s)'];
    }
    
    /**
     * Send sponsorship application email
     */
    public function sendSponsorshipApplicationEmail($data, $coordinatorEmail) {
        $html = $this->getSponsorshipApplicationEmailTemplate($data);
        $text = $this->getSponsorshipApplicationEmailText($data);
        
        $subject = 'New Sponsorship Application - ' . ($data['name'] ?? 'Website Submission');
        
        $results = [];
        
        // Send to coordinator email if provided
        if (!empty($coordinatorEmail)) {
            $results[] = $this->sendEmail($coordinatorEmail, $subject, $html, $text);
        }
        
        // Send to admin emails from .env
        $adminEmails = ADMIN_EMAILS;
        if (!empty($adminEmails)) {
            $emails = array_map('trim', explode(',', $adminEmails));
            foreach ($emails as $email) {
                if (filter_var($email, FILTER_VALIDATE_EMAIL)) {
                    $results[] = $this->sendEmail($email, $subject, $html, $text);
                }
            }
        }
        
        if (empty($results)) {
            return ['success' => false, 'message' => 'No recipient emails configured'];
        }
        
        return ['success' => true, 'message' => 'Emails sent to ' . count($results) . ' recipient(s)'];
    }
    
    /**
     * Send child sponsorship email
     */
    public function sendChildSponsorshipEmail($data, $coordinatorEmail) {
        $html = $this->getChildSponsorshipEmailTemplate($data);
        $text = $this->getChildSponsorshipEmailText($data);
        
        $subject = 'New Child Sponsorship Request - ' . ($data['sponsor_name'] ?? 'Website Submission');
        
        $results = [];
        
        // Send to coordinator email if provided
        if (!empty($coordinatorEmail)) {
            $results[] = $this->sendEmail($coordinatorEmail, $subject, $html, $text);
        }
        
        // Send to admin emails from .env
        $adminEmails = ADMIN_EMAILS;
        if (!empty($adminEmails)) {
            $emails = array_map('trim', explode(',', $adminEmails));
            foreach ($emails as $email) {
                if (filter_var($email, FILTER_VALIDATE_EMAIL)) {
                    $results[] = $this->sendEmail($email, $subject, $html, $text);
                }
            }
        }
        
        if (empty($results)) {
            return ['success' => false, 'message' => 'No recipient emails configured'];
        }
        
        return ['success' => true, 'message' => 'Emails sent to ' . count($results) . ' recipient(s)'];
    }
    
    // Email templates
    private function getContactFormEmailTemplate($data) {
        $submittedAt = isset($data['submittedAt']) ? date('F j, Y, g:i a', strtotime($data['submittedAt'])) : date('F j, Y, g:i a');
        
        return "
        <!DOCTYPE html>
        <html>
        <head>
            <style>
                body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                .header { background-color: #800020; color: white; padding: 20px; text-align: center; }
                .content { background-color: #f9f9f9; padding: 20px; }
                .field { margin-bottom: 15px; }
                .label { font-weight: bold; color: #800020; }
                .value { margin-top: 5px; }
                .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
            </style>
        </head>
        <body>
            <div class=\"container\">
                <div class=\"header\">
                    <h2>New Contact Form Submission</h2>
                </div>
                <div class=\"content\">
                    <p>A new contact form submission has been received through the website.</p>
                    
                    <div class=\"field\">
                        <div class=\"label\">Name:</div>
                        <div class=\"value\">" . htmlspecialchars($data['name'] ?? 'N/A') . "</div>
                    </div>
                    
                    <div class=\"field\">
                        <div class=\"label\">Email:</div>
                        <div class=\"value\">" . htmlspecialchars($data['email'] ?? 'N/A') . "</div>
                    </div>
                    
                    " . (!empty($data['phone']) ? "
                    <div class=\"field\">
                        <div class=\"label\">Phone:</div>
                        <div class=\"value\">" . htmlspecialchars($data['phone']) . "</div>
                    </div>
                    " : "") . "
                    
                    " . (!empty($data['subject']) ? "
                    <div class=\"field\">
                        <div class=\"label\">Subject:</div>
                        <div class=\"value\">" . htmlspecialchars($data['subject']) . "</div>
                    </div>
                    " : "") . "
                    
                    " . (!empty($data['message']) ? "
                    <div class=\"field\">
                        <div class=\"label\">Message:</div>
                        <div class=\"value\">" . nl2br(htmlspecialchars($data['message'])) . "</div>
                    </div>
                    " : "") . "
                    
                    <div class=\"field\">
                        <div class=\"label\">Submitted At:</div>
                        <div class=\"value\">$submittedAt</div>
                    </div>
                </div>
                <div class=\"footer\">
                    <p>This is an automated notification from the school website.</p>
                </div>
            </div>
        </body>
        </html>
        ";
    }
    
    private function getContactFormEmailText($data) {
        $submittedAt = isset($data['submittedAt']) ? date('F j, Y, g:i a', strtotime($data['submittedAt'])) : date('F j, Y, g:i a');
        
        return "New Contact Form Submission

A new contact form submission has been received through the website.

Name: " . ($data['name'] ?? 'N/A') . "
Email: " . ($data['email'] ?? 'N/A') . "
" . (!empty($data['phone']) ? "Phone: " . $data['phone'] . "\n" : "") . "
" . (!empty($data['subject']) ? "Subject: " . $data['subject'] . "\n" : "") . "
" . (!empty($data['message']) ? "Message: " . $data['message'] . "\n" : "") . "
Submitted At: $submittedAt";
    }
    
    private function getSponsorshipApplicationEmailTemplate($data) {
        $submittedAt = isset($data['submittedAt']) ? date('F j, Y, g:i a', strtotime($data['submittedAt'])) : date('F j, Y, g:i a');
        
        return "
        <!DOCTYPE html>
        <html>
        <head>
            <style>
                body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                .header { background-color: #800020; color: white; padding: 20px; text-align: center; }
                .content { background-color: #f9f9f9; padding: 20px; }
                .field { margin-bottom: 15px; }
                .label { font-weight: bold; color: #800020; }
                .value { margin-top: 5px; }
                .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
            </style>
        </head>
        <body>
            <div class=\"container\">
                <div class=\"header\">
                    <h2>New Sponsorship Application</h2>
                </div>
                <div class=\"content\">
                    <p>A new sponsorship application has been submitted through the website.</p>
                    
                    <div class=\"field\">
                        <div class=\"label\">Name:</div>
                        <div class=\"value\">" . htmlspecialchars($data['name'] ?? 'N/A') . "</div>
                    </div>
                    
                    <div class=\"field\">
                        <div class=\"label\">Email:</div>
                        <div class=\"value\">" . htmlspecialchars($data['email'] ?? 'N/A') . "</div>
                    </div>
                    
                    " . (!empty($data['phone']) ? "
                    <div class=\"field\">
                        <div class=\"label\">Phone:</div>
                        <div class=\"value\">" . htmlspecialchars($data['phone']) . "</div>
                    </div>
                    " : "") . "

                    " . (!empty($data['child_display_name']) ? "
                    <div class=\"field\">
                        <div class=\"label\">Child:</div>
                        <div class=\"value\">" . htmlspecialchars($data['child_display_name']) . (!empty($data['child_id']) ? " (ID " . htmlspecialchars($data['child_id']) . ")" : "") . "</div>
                    </div>
                    " : "") . "

                    <div class=\"field\">
                        <div class=\"label\">Sponsorship Level:</div>
                        <div class=\"value\">" . htmlspecialchars($data['sponsorship_level'] ?? 'N/A') . "</div>
                    </div>
                    " . (!empty($data['payment_method']) ? "
                    <div class=\"field\">
                        <div class=\"label\">Payment method:</div>
                        <div class=\"value\">" . htmlspecialchars($data['payment_method']) . "</div>
                    </div>
                    " : "") . "
                    
                    " . (!empty($data['message']) ? "
                    <div class=\"field\">
                        <div class=\"label\">Message:</div>
                        <div class=\"value\">" . nl2br(htmlspecialchars($data['message'])) . "</div>
                    </div>
                    " : "") . "
                    
                    <div class=\"field\">
                        <div class=\"label\">Submitted At:</div>
                        <div class=\"value\">$submittedAt</div>
                    </div>
                </div>
                <div class=\"footer\">
                    <p>This is an automated notification from the school website.</p>
                </div>
            </div>
        </body>
        </html>
        ";
    }
    
    private function getSponsorshipApplicationEmailText($data) {
        $submittedAt = isset($data['submittedAt']) ? date('F j, Y, g:i a', strtotime($data['submittedAt'])) : date('F j, Y, g:i a');
        
        return "New Sponsorship Application

A new sponsorship application has been submitted through the website.

Name: " . ($data['name'] ?? 'N/A') . "
Email: " . ($data['email'] ?? 'N/A') . "
" . (!empty($data['phone']) ? "Phone: " . $data['phone'] . "\n" : "") . "
" . (!empty($data['child_display_name']) ? "Child: " . $data['child_display_name'] . (!empty($data['child_id']) ? " (ID " . $data['child_id'] . ")" : "") . "\n" : "") . "
Sponsorship Level: " . ($data['sponsorship_level'] ?? 'N/A') . "
" . (!empty($data['payment_method']) ? "Payment method: " . $data['payment_method'] . "\n" : "") . "
" . (!empty($data['message']) ? "Message: " . $data['message'] . "\n" : "") . "
Submitted At: $submittedAt";
    }
    
    private function getChildSponsorshipEmailTemplate($data) {
        $submittedAt = isset($data['submittedAt']) ? date('F j, Y, g:i a', strtotime($data['submittedAt'])) : date('F j, Y, g:i a');
        
        return "
        <!DOCTYPE html>
        <html>
        <head>
            <style>
                body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                .header { background-color: #800020; color: white; padding: 20px; text-align: center; }
                .content { background-color: #f9f9f9; padding: 20px; }
                .field { margin-bottom: 15px; }
                .label { font-weight: bold; color: #800020; }
                .value { margin-top: 5px; }
                .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
            </style>
        </head>
        <body>
            <div class=\"container\">
                <div class=\"header\">
                    <h2>New Child Sponsorship Request</h2>
                </div>
                <div class=\"content\">
                    <p>A new child sponsorship request has been submitted through the website.</p>
                    
                    <div class=\"field\">
                        <div class=\"label\">Sponsor Name:</div>
                        <div class=\"value\">" . htmlspecialchars($data['sponsor_name'] ?? 'N/A') . "</div>
                    </div>
                    
                    <div class=\"field\">
                        <div class=\"label\">Sponsor Email:</div>
                        <div class=\"value\">" . htmlspecialchars($data['sponsor_email'] ?? 'N/A') . "</div>
                    </div>
                    
                    " . (!empty($data['sponsor_phone']) ? "
                    <div class=\"field\">
                        <div class=\"label\">Sponsor Phone:</div>
                        <div class=\"value\">" . htmlspecialchars($data['sponsor_phone']) . "</div>
                    </div>
                    " : "") . "
                    
                    " . (!empty($data['child_name']) ? "
                    <div class=\"field\">
                        <div class=\"label\">Child Name:</div>
                        <div class=\"value\">" . htmlspecialchars($data['child_name']) . "</div>
                    </div>
                    " : "") . "
                    
                    <div class=\"field\">
                        <div class=\"label\">Sponsorship Type:</div>
                        <div class=\"value\">" . htmlspecialchars($data['sponsorship_type'] ?? 'N/A') . "</div>
                    </div>
                    
                    " . (!empty($data['amount']) ? "
                    <div class=\"field\">
                        <div class=\"label\">Amount:</div>
                        <div class=\"value\">" . htmlspecialchars($data['amount']) . " UGX</div>
                    </div>
                    " : "") . "
                    
                    " . (!empty($data['message']) ? "
                    <div class=\"field\">
                        <div class=\"label\">Message:</div>
                        <div class=\"value\">" . nl2br(htmlspecialchars($data['message'])) . "</div>
                    </div>
                    " : "") . "
                    
                    <div class=\"field\">
                        <div class=\"label\">Submitted At:</div>
                        <div class=\"value\">$submittedAt</div>
                    </div>
                </div>
                <div class=\"footer\">
                    <p>This is an automated notification from the school website.</p>
                </div>
            </div>
        </body>
        </html>
        ";
    }
    
    private function getChildSponsorshipEmailText($data) {
        $submittedAt = isset($data['submittedAt']) ? date('F j, Y, g:i a', strtotime($data['submittedAt'])) : date('F j, Y, g:i a');
        
        return "New Child Sponsorship Request

A new child sponsorship request has been submitted through the website.

Sponsor Name: " . ($data['sponsor_name'] ?? 'N/A') . "
Sponsor Email: " . ($data['sponsor_email'] ?? 'N/A') . "
" . (!empty($data['sponsor_phone']) ? "Sponsor Phone: " . $data['sponsor_phone'] . "\n" : "") . "
" . (!empty($data['child_name']) ? "Child Name: " . $data['child_name'] . "\n" : "") . "
Sponsorship Type: " . ($data['sponsorship_type'] ?? 'N/A') . "
" . (!empty($data['amount']) ? "Amount: " . $data['amount'] . " UGX\n" : "") . "
" . (!empty($data['message']) ? "Message: " . $data['message'] . "\n" : "") . "
Submitted At: $submittedAt";
    }

    /**
     * Send newsletter broadcast to a single subscriber
     */
    public function sendNewsletterEmail($to, $news, $subscriberName = '') {
        $title = $news['title'] ?? 'School News Update';
        $excerpt = $news['excerpt'] ?? '';
        if (!$excerpt && !empty($news['content'])) {
            $excerpt = substr(strip_tags($news['content']), 0, 240);
        }
        $siteUrl = defined('SITE_URL') ? rtrim(SITE_URL, '/') : '';
        $newsUrl = $siteUrl ? ($siteUrl . '/news.html') : 'news.html';
        $greeting = $subscriberName ? ('Hello ' . htmlspecialchars($subscriberName) . ',') : 'Hello,';
        $html = '<div style="font-family:Arial,sans-serif;max-width:640px;margin:0 auto;color:#111827;">'
            . '<div style="background:#800020;color:#fff;padding:20px 24px;"><h1 style="margin:0;font-size:22px;">School Newsletter</h1></div>'
            . '<div style="padding:24px;border:1px solid #e5e7eb;border-top:none;">'
            . '<p>' . $greeting . '</p>'
            . '<h2 style="color:#800020;margin:0 0 12px;">' . htmlspecialchars($title) . '</h2>'
            . '<p style="line-height:1.6;color:#374151;">' . nl2br(htmlspecialchars($excerpt)) . '</p>'
            . '<p style="margin-top:24px;"><a href="' . htmlspecialchars($newsUrl) . '" style="background:#800020;color:#fff;padding:12px 18px;text-decoration:none;border-radius:6px;display:inline-block;">Read full story</a></p>'
            . '<p style="margin-top:28px;font-size:12px;color:#6b7280;">You are receiving this because you subscribed to school updates.</p>'
            . '</div></div>';
        $text = strip_tags(str_replace(['<br>', '<br/>', '<br />'], "\n", $html));
        return $this->sendEmail($to, $title . ' - School Newsletter', $html, $text);
    }

    /**
     * Broadcast a news item to all active newsletter subscribers
     */
    public function broadcastNewsletter($news) {
        try {
            $db = getDB();
            $subscribers = [];
            try {
                $subscribers = $db->fetchAll(
                    "SELECT email, name FROM newsletter_subscribers WHERE is_active = 1"
                ) ?: [];
            } catch (Exception $e) {
                // Fall back to form_submissions if dedicated table is unavailable
                $rows = $db->fetchAll(
                    "SELECT data FROM form_submissions WHERE submission_type = 'newsletter-subscription' ORDER BY id DESC LIMIT 500"
                ) ?: [];
                $seen = [];
                foreach ($rows as $row) {
                    $payload = is_string($row['data'] ?? null) ? json_decode($row['data'], true) : ($row['data'] ?? []);
                    $email = strtolower(trim($payload['email'] ?? ''));
                    if (!$email || isset($seen[$email]) || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
                        continue;
                    }
                    $seen[$email] = true;
                    $subscribers[] = ['email' => $email, 'name' => $payload['name'] ?? ''];
                }
            }

            $sent = 0;
            $failed = 0;
            foreach ($subscribers as $subscriber) {
                $email = $subscriber['email'] ?? '';
                if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
                    continue;
                }
                $result = $this->sendNewsletterEmail($email, $news, $subscriber['name'] ?? '');
                if (!empty($result['success'])) {
                    $sent++;
                } else {
                    $failed++;
                }
            }

            return [
                'success' => true,
                'sent' => $sent,
                'failed' => $failed,
                'total' => count($subscribers),
                'message' => "Newsletter sent to {$sent} subscriber(s)"
            ];
        } catch (Exception $e) {
            error_log('Newsletter broadcast error: ' . $e->getMessage());
            return ['success' => false, 'error' => $e->getMessage()];
        }
    }
}

// Helper function
function getEmailService() {
    return new EmailService();
}
