import { AuthBase } from "./auth-base";
import { Button } from "@bear-behavior/ui";
import { FormWrapper } from "@ui/Forms/form-wrapper";
import { FormField } from "@ui/Forms/form-fields";
import { required } from "@ui/Forms/form-validations";
import { useState } from "react";
import { authPageProps } from "./authPageInterface";

type formShape = {
    email: string;
    password: string;
}

type SignInProps = authPageProps & {
    onSubmit: (data: formShape) => Promise<{ error?: string }>;
    onSuccess?: () => void;
}

/**
 * Renders a sign-in form. Calls `onSubmit` with email/password and displays
 * any returned error; calls `onSuccess` on successful authentication.
 *
 * @param onSubmit Handler that performs authentication and returns `{ error? }`.
 * @param onSuccess Optional callback fired after successful sign-in.
 *
 * @example
 * ```tsx
 * <SignIn onSubmit={(form) => handleSignIn(supabase, form)} onSuccess={() => navigate('/')} />
 * ```
 */
export function SignIn({ forgotPassword = true, signUp = true, onSubmit, onSuccess }: SignInProps) {

    const form: formShape = {
        email: '',
        password: ''
    };

    const [errorMsg, setErrorMsg] = useState<string | undefined>();

    async function handleSubmit(data: formShape) {
        const result = await onSubmit(data);
        if (result.error) {
            setErrorMsg(result.error);
        } else {
            onSuccess?.();
        }
    }

    return (
        <FormWrapper onSubmit={handleSubmit} initial={form}>
            <AuthBase title="Sign In" forgotPassword={forgotPassword} signUp={signUp} signIn={false} error={errorMsg}>
                <FormField fieldName="email" label="Email" type="email" validation={required} />
                <FormField fieldName="password" label="Password" type="password" validation={required} />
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
