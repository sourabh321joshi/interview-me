# Email sign-in

Interview Me uses Better Auth for email-and-password sign-in. When creating an account, verify your email with a six-digit code before signing in. The code expires in five minutes and can only be used once. Forgot password sends a single-use link that expires in 30 minutes.

1. Add a sending domain in Resend. For production, use a subdomain such as `auth.sourabh.store`. Copy the domain verification records Resend gives you into the DNS provider and wait for Resend to verify the domain.
2. Create a sending-only Resend API key limited to the verified domain. Set `RESEND_API_KEY` and `AUTH_EMAIL_FROM` in the Vercel project and redeploy. For example, use `Interview Me <signin@auth.sourabh.store>` as the sender if `auth.sourabh.store` is verified.
3. From a private browser window, create an account using an inbox you control. Verify the inbox code, sign out, and sign in again with the password. Try Forgot password and confirm that the new password works. No interview is needed.

Without both environment variables, the app offers Google sign-in when configured. Email registration, password sign-in, and password reset are unavailable.

[Resend domain setup](https://resend.com/docs/dashboard/domains/introduction) · [Better Auth Email OTP](https://better-auth.com/docs/plugins/email-otp)
