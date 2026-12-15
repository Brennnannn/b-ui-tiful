# Auth

Generated from the source's JSDoc by `scripts/docs.mjs`. Don't edit by hand.

## Auth/auth-config.tsx

```ts
export type CaptchaRender = (props: { onToken: (token: string | undefined) => void }) => ReactNode;
```
Renders a captcha widget. Call `onToken` with the token once it's solved, and with `undefined`
when it expires. The page remounts the widget after each submit, so a token is used once.

```ts
export type AuthPaths = {
    /** The logo's link. Default `/`. */
    home: string;
    /** Default `/sign-in`. */
    signIn: string;
    /** Default `/sign-up`. */
    signUp: string;
    /** Default `/forgot-password`. */
    forgotPassword: string;
};
```
Where the auth pages link to. Each defaults to the path shown.

```ts
export type AuthConfig = {
    /** Shown above the card, linked to `paths.home`. Nothing when left out. */
    logo?: ReactNode;
    /** Shown at the bottom of the page (a company name, a privacy link). Nothing when left out. */
    footer?: ReactNode;
    paths?: Partial<AuthPaths>;
    /** With one, sign-in, sign-up and forgot-password require a solved captcha and pass its token to `onSubmit`. */
    captcha?: CaptchaRender;
};
```

```ts
export function AuthProvider({ children, ...config }: AuthConfig & { children?: ReactNode })
```
Sets the logo, footer, link paths and captcha for every auth page under it. Set it once around
the auth routes; the pages themselves take only their handlers.

@example
```tsx
<AuthProvider
  logo={<MyLogo className="text-primary" />}
  footer={<MyFooter />}
  captcha={({ onToken }) => (
    <Turnstile siteKey={key} onSuccess={onToken} onExpire={() => onToken(undefined)} />
  )}
>
  <Routes>...</Routes>
</AuthProvider>
```

```ts
export function useAuthConfig(): AuthConfig & { paths: AuthPaths }
```
The current `AuthProvider` settings, with every path filled in.

## Auth/sign-in.tsx

```ts
type formShape = {
    email: string;
    password: string;
}
```

```ts
type SignInProps = authPageProps & {
    onSubmit: (data: formShape, captchaToken?: string) => Promise<{ error?: string }>;
    onSuccess?: () => void;
}
```

```ts
export function SignIn({ forgotPassword = true, signUp = true, onSubmit, onSuccess }: SignInProps)
```
Renders a sign-in form. Calls `onSubmit` with email/password and displays
any returned error; calls `onSuccess` on successful authentication.

@param onSubmit Handler that performs authentication and returns `{ error? }`.
@param onSuccess Optional callback fired after successful sign-in.
With an `AuthProvider` captcha, submitting needs it solved, and its token is passed to `onSubmit`.

@example
```tsx
<SignIn onSubmit={(form) => handleSignIn(supabase, form)} onSuccess={() => navigate('/')} />
```

## Auth/sign-up.tsx

```ts
export type signUpFormShape = {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    confirmPassword: string;
}
```

```ts
type SignUpProps = Omit<authPageProps, "supabase"> & {
    onSubmit: (data: signUpFormShape, captchaToken?: string) => Promise<{ error?: string }>;
    onSuccess?: () => void;
}
```

```ts
type SignUpFieldsProps = Partial<Omit<authPageProps, "supabase">> & {
    error?: string;
    captcha?: React.ReactNode;
}
```

```ts
export function SignUp({ onSubmit, onSuccess, forgotPassword = true, signIn = true }: SignUpProps)
```
Renders a registration form collecting name, email, password, and confirmation.
Calls `onSubmit` with the validated form data, displays any returned error,
and calls `onSuccess` on successful registration.

@param onSubmit Handler that creates the account and returns `{ error? }`.
@param onSuccess Optional callback fired after successful sign-up.
With an `AuthProvider` captcha, submitting needs it solved, and its token is passed to `onSubmit`.

@example
```tsx
<SignUp
  onSubmit={(form) => handleSignUp(supabase, form)}
  onSuccess={() => navigate('/sign-in')}
/>
```

## Auth/forgot-password.tsx

```ts
type formShape = {
    email: string;
}
```

```ts
type ForgotPasswordProps = authPageProps & {
    onSubmit: (data: formShape, captchaToken?: string) => Promise<{ error?: string; message?: string }>;
    onSuccess?: () => void;
}
```

```ts
export function ForgotPassword({ signIn = false, signUp = true, onSubmit, onSuccess }: ForgotPasswordProps)
```
Renders a form for requesting a password reset email.
Displays the returned `message` on success (falling back to a default),
or the returned `error` on failure.

@param onSubmit Handler that sends the reset email and returns `{ error?, message? }`.
@param onSuccess Optional callback fired after a successful submission.
With an `AuthProvider` captcha, submitting needs it solved, and its token is passed to `onSubmit`.

@example
```tsx
<ForgotPassword
  onSubmit={(form) => handleForgotPassword(supabase, form, `${window.location.origin}/reset-password`)}
/>
```

## Auth/reset-password.tsx

```ts
type ResetPasswordProps = {
    requirements: Validator[];
    onSubmit: (data: { password: string; confirm: string }) => Promise<{ error?: string }>;
    onSuccess?: () => void;
}
```

```ts
type ResetPasswordFieldsProps = {
    error?: string;
    requirements?: Validator[];
}
```

```ts
export function ResetPassword({ requirements, onSubmit, onSuccess }: ResetPasswordProps)
```
Renders a form for setting a new password after following a reset link.
Validates that both entries match before calling `onSubmit`.
Calls `onSuccess` on success.

@param requirements Additional validation rules for the new password (e.g. `minLength(8)`).
@param onSubmit Handler that updates the password and returns `{ error? }`.
@param onSuccess Optional callback fired after a successful password update.

@example
```tsx
<ResetPassword
  requirements={[minLength(8)]}
  onSubmit={(form) => handleResetPassword(supabase, form)}
  onSuccess={() => navigate('/')}
/>
```

## Auth/provide-code.tsx

```ts
type formShape = {
    code: string;
}
```

```ts
type ProvideCodeProps = {
    onSubmit: (data: formShape) => Promise<{ error?: string }>;
    onSuccess?: () => void;
    onSignOut?: () => void;
}
```

```ts
export function ProvideCode({ onSubmit, onSuccess, onSignOut }: ProvideCodeProps)
```
Renders a verification-code form for the login-time MFA challenge. Calls `onSubmit` with the
entered code and displays any returned error; calls `onSuccess` once verified. An optional
`onSignOut` renders as a plain link, so a user who can't complete the challenge isn't stuck here.

@param onSubmit Handler that verifies the code and returns `{ error? }`.
@param onSuccess Optional callback fired after successful verification.
@param onSignOut Optional callback rendered as a "Sign out" link.

@example
```tsx
<ProvideCode onSubmit={(form) => handleProvideCode(supabase, form)} onSuccess={() => navigate('/')} />
```

## Auth/error-page.tsx

```ts
interface ErrorPageProps {
    error: string;
    link: string;
}
```

```ts
export function ErrorPage({ error, link }: ErrorPageProps)
```
Renders a centered error page: an error `Alert` titled "Oops!" with the message and a
Return button linking back to `link`.

@param {string} error - The error message to display
@param {string} link - The URL path the return button navigates to

@example
```tsx
<ErrorPage error="Page not found" link="/" />
```
