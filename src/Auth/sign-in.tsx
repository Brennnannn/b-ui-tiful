import { Link, useNavigate } from "react-router-dom";
import { AuthBase } from "./auth-base";
import { Button } from "@bear-behavior/ui";
import { FormWrapper } from "../Forms/form-wrapper";
import { FormField } from "../Forms/form-fields";
import { email, required } from "../Forms/form-validations";
import { useState } from "react";
import { authPageProps } from "./authPageInterface";
import { useSupabase } from "../context/supabaseContext";

interface formShape {
    email: string;
    password: string;
}

/**
 * Renders a sign-in form that authenticates users via Supabase.
 * Redirects to "/" on success and shows an inline error on failed credentials.
 *
 * @param {boolean} [forgotPassword=true] - Whether to show the forgot-password link
 * @param {boolean} [signUp=true] - Whether to show the sign-up link
 *
 * @example
 * ```tsx
 * <SignIn forgotPassword signUp />
 * ```
 */
export function SignIn({ forgotPassword = true, signUp = true }: authPageProps) {

    const form: formShape = {
        email: '',
        password: ''
    };

    const supabase = useSupabase();
    const navigate = useNavigate();
    const [incorrect, setIncorrect] = useState<boolean>(false);

    const errorMessage = "Incorrect email or password";

    async function handleSignIn(form: formShape) {

        if (!form.email || !form.password) {
            setIncorrect(true);
            return;
        }

        const { error } = await supabase.auth.signInWithPassword({
            email: form.email,
            password: form.password,
        });

        if (error) {
            setIncorrect(true);
            console.error("Sign in error:", error);
        } else {
            navigate("/");
        }
    }

    return (
        <FormWrapper onSubmit={handleSignIn} initial={form}>
            <AuthBase title="Sign In" forgotPassword={forgotPassword} signUp={signUp} signIn={false} error={incorrect ? errorMessage : undefined}>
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