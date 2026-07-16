import { useContext, useState } from "react";
import { AuthBase } from "./auth-base";
import { Button } from "@bear-behavior/ui";
import { FormFullContext, FormWrapper } from "@ui/Forms/form-wrapper";
import { FormField } from "@ui/Forms/form-fields";
import { email, eq, minLength, required, validator } from "@ui/Forms/form-validations";
import { authPageProps } from "./authPageInterface";

export type signUpFormShape = {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    confirmPassword: string;
}

type SignUpProps = Omit<authPageProps, "supabase"> & {
    onSubmit: (data: signUpFormShape) => Promise<{ error?: string }>;
    onSuccess?: () => void;
}

type SignUpFieldsProps = Partial<Omit<authPageProps, "supabase">> & {
    error?: string;
}

/**
 * Renders a registration form collecting name, email, password, and confirmation.
 * Calls `onSubmit` with the validated form data, displays any returned error,
 * and calls `onSuccess` on successful registration.
 *
 * @param onSubmit Handler that creates the account and returns `{ error? }`.
 * @param onSuccess Optional callback fired after successful sign-up.
 *
 * @example
 * ```tsx
 * <SignUp
 *   onSubmit={(form) => handleSignUp(supabase, form, { profileUrl: `${url}/functions/v1/create-user` })}
 *   onSuccess={() => navigate('/sign-in')}
 * />
 * ```
 */
export function SignUp({ onSubmit, onSuccess, forgotPassword = true, signIn = true }: SignUpProps) {
    const [errorMsg, setErrorMsg] = useState<string | undefined>();

    const form: signUpFormShape = {
        firstName: '',
        lastName: '',
        email: '',
        password: '',
        confirmPassword: ''
    };

    async function handleSubmit(data: signUpFormShape) {
        setErrorMsg(undefined);
        const result = await onSubmit(data);
        if (result.error) {
            setErrorMsg(result.error);
        } else {
            onSuccess?.();
        }
    }

    return (
        <FormWrapper onSubmit={handleSubmit} initial={form}>
            <SignUpFields forgotPassword={forgotPassword} signIn={signIn} error={errorMsg} />
        </FormWrapper>
    )
}

function SignUpFields({ forgotPassword = true, signIn = true, error }: SignUpFieldsProps) {
    const formContext = useContext(FormFullContext);
    if (!formContext) {
        throw new Error("SignUpFields must be used within a FormWrapper");
    }
    const password = String(formContext.form.password ?? "");

    return (
        <AuthBase title="Create Account" forgotPassword={forgotPassword} signUp={false} signIn={signIn} error={error}>
            <div className="flex flex-col sm:flex-row sm:gap-2">
                <FormField fieldName="firstName" label="First Name" validation={required} />
                <FormField fieldName="lastName" label="Last Name" validation={required} />
            </div>

            <FormField fieldName="email" label="Email" type="email" validation={email} />

            <div className="flex flex-col sm:flex-row sm:gap-2">
                <FormField
                    fieldName="password"
                    label="Password"
                    type="password"
                    validation={(value) => validator({ value, conditions: [minLength(8)] })} />

                <FormField
                    fieldName="confirmPassword"
                    label="Confirm Password"
                    type="password"
                    validation={(value) => validator({ value, conditions: [eq(password)] })}
                />
            </div>

            <div className="flex gap-4 w-full justify-center">
                <Button
                    className="px-6"
                    scheme='primary'
                    type="submit"
                >
                    Sign Up
                </Button>
            </div>
        </AuthBase>
    )
}
