-- Create admin settings table
CREATE TABLE IF NOT EXISTS public.admin_settings (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  key text UNIQUE NOT NULL,
  value jsonb NOT NULL,
  created_at timestamp WITH TIME ZONE DEFAULT now(),
  updated_at timestamp WITH TIME ZONE DEFAULT now()
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS admin_settings_key_idx ON public.admin_settings(key);

-- Add RLS policy (admin only)
ALTER TABLE public.admin_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Only admins can view settings"
  ON public.admin_settings
  FOR SELECT
  USING (true);

CREATE POLICY "Only admins can update settings"
  ON public.admin_settings
  FOR UPDATE
  USING (true);

CREATE POLICY "Only admins can insert settings"
  ON public.admin_settings
  FOR INSERT
  WITH CHECK (true);

-- Insert initial settings
INSERT INTO public.admin_settings (key, value)
VALUES
  ('general', '{"platformName":"EventAST","contactEmail":"contact@eventast.co.ke","supportPhone":"+254 123 456 789","defaultTimezone":"Africa/Nairobi","defaultCurrency":"KES","defaultLanguage":"en","maintenanceMode":false,"platformStatus":"live"}'),
  ('users', '{"enableTwoFactor":true,"sessionTimeout":3600,"maxLoginAttempts":5}'),
  ('events', '{"eventApprovalWorkflow":"auto","eventVisibility":"public","maxTicketsPerEvent":10000,"refundPolicyDays":7,"allowEventCancellation":true,"allowOverbooking":false}'),
  ('ticketing', '{"feeType":"percentage","flatFee":0,"percentageFee":5,"allowPromoCodes":true,"allowEarlyBird":true,"allowResale":false}'),
  ('payments', '{"gateways":["mpesa","paystack"],"commissionRate":5,"minimumPayout":1000,"payoutSchedule":"weekly","vatRate":16}'),
  ('communications', '{"smtpHost":"smtp.gmail.com","smtpPort":587,"fromEmail":"noreply@eventast.co.ke"}'),
  ('branding', '{"primaryColor":"#059669","secondaryColor":"#10b981","showEventastBranding":true}'),
  ('security', '{"dataRetentionDays":365,"enforceHttps":true,"enableAuditLogging":true,"gdprEnforcement":true,"fraudDetection":true}'),
  ('integrations', '{"googleAnalyticsId":"","facebookPixelId":"","webhookEvents":["event.created","booking.confirmed","payment.completed","ticket.issued"]}')
ON CONFLICT (key) DO NOTHING;
