# Email sign-in

Interview Me uses Better Auth to sign in or create an account after a user verifies a six-digit code. The code expires in five minutes and can only be used once.

1. Add a sending domain in Resend. For production, use a subdomain such as `auth.sourabh.store`. Copy the domain verification records Resend gives you into the DNS provider and wait for Resend to verify the domain.
2. Create a sending-only Resend API key limited to the verified domain. Set `RESEND_API_KEY` and `AUTH_EMAIL_FROM` in the Vercel project and redeploy. For example, use `Interview Me <signin@auth.sourabh.store>` as the sender if `auth.sourabh.store` is verified.
3. From a private browser window, request a code for an inbox you control. Confirm that the code arrives, a wrong code fails, the correct code signs you in, and the same code cannot be reused. No interview is needed.

Without both environment variables, the app offers Google sign-in when configured. Password-based registration and sign-in are disabled. An existing email user can sign in with a code to the same address. Better Auth revokes unverified credentials and old sessions when that address is verified. The account ID and interview data are preserved.

[Resend domain setup](https://resend.com/docs/dashboard/domains/introduction) · [Better Auth Email OTP](https://better-auth.com/docs/plugins/email-otp)
