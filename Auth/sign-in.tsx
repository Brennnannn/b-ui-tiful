import { AuthBase } from "./auth-base";
import { Button } from "../ui/button";
import { FormWrapper } from "../Forms/form-wrapper";
import { FormField } from "../Forms/form-fields";
import { useState } from "react";
import { authPageProps } from "./authPageInterface";
import { useCaptcha } from "./use-captcha";

type formShape = {
    email: string;
    password: string;
}

// Module-level: FormWrapper resets whenever `initial` changes identity, so a per-render
// object emptied the fields on any re-render (a failed submit's error message)
const EMPTY_FORM: formShape = { email: '', password: '' };

type SignInProps = authPageProps & {
    onSubmit: (data: formShape, captchaToken?: string) => Promise<{ error?: string }>;
    onSuccess?: () => void;
}

/**
 * Renders a sign-in form. Calls `onSubmit` with email/password and displays
 * any returned error; calls `onSuccess` on successful authentication.
 *
 * @param onSubmit Handler that performs authentication and returns `{ error? }`.
 * @param onSuccess Optional callback fired after successful sign-in.
 * With an `AuthProvider` captcha, submitting needs it solved, and its token is passed to `onSubmit`.
 *
 * @example
 * ```tsx
 * <SignIn onSubmit={(form) => handleSignIn(supabase, form)} onSuccess={() => navigate('/')} />
 * ```
 */
export function SignIn({ forgotPassword = true, signUp = true, onSubmit, onSuccess }: SignInProps) {

    const [errorMsg, setErrorMsg] = useState<string | undefined>();
    const captcha = useCaptcha();

    async function handleSubmit(data: formShape) {
        // Cleared first, so the same error after a retry shows again rather than looking like nothing happened
        setErrorMsg(undefined);
        if (captcha.missing) {
            setErrorMsg("Please complete the verification check.");
            return;
        }
        const result = await onSubmit(data, captcha.token);
        captcha.reset();
        if (result.error) {
            setErrorMsg(result.error);
        } else {
            onSuccess?.();
        }
    }

    return (
        <FormWrapper onSubmit={handleSubmit} initial={EMPTY_FORM}>
            <AuthBase title="Sign In" forgotPassword={forgotPassword} signUp={signUp} signIn={false} error={errorMsg}>
                <FormField fieldName="email" label="Email" type="email" required />
                <FormField fieldName="password" label="Password" type="password" required />
                {captcha.element && <div className="flex justify-center">{captcha.element}</div>}
                <div className="flex gap-4 w-full justify-center">
                    <Button
                        className="px-6"
                        scheme='primary'
                        type="submit"
                    >
                        Sign In
                    </Button>
                </div>
            </AuthBase>
        </FormWrapper>
    )
}
