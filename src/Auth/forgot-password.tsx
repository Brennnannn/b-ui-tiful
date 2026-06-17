import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AuthBase } from "./auth-base";
import { Button } from "@bear-behavior/ui";
import { useSupabase } from "../context/supabaseContext";
import { FormWrapper } from "../Forms/form-wrapper";
import { FormField } from "../Forms/form-fields";
import { email, required, validator } from "../Forms/form-validations";
import { authPageProps } from "./authPageInterface";

interface formShape {
    email: string;
}

/**
 * Renders a form for requesting a password reset email via Supabase.
 * Redirects to "/sign-in" on success; shows an inline error for invalid emails.
 *
 * @param {boolean} [signIn=false] - Whether to show the sign-in link
 * @param {boolean} [signUp=true] - Whether to show the sign-up link
 *
 * @example
 * ```tsx
 * <ForgotPassword signIn={false} signUp />
 * ```
 */
export function ForgotPassword({ signIn = false, signUp = true }: authPageProps) {
    const supabase = useSupabase();
    const navigate = useNavigate();
    const [incorrect, setIncorrect] = useState<boolean>(false);

    const form: formShape = {
        email: ''
    };

    const errorMessage = "Invalid email";

    async function handleForgotPassword(form: formShape) {
        setIncorrect(false);

        if (!form.email) {
            setIncorrect(true);
            return;
        }

        const { error } = await supabase.auth.resetPasswordForEmail(form.email, {
            redirectTo: `${window.location.origin}/reset-password`,
        });

        if (error) {
            setIncorrect(true);
            console.error("Password reset error:", error);
        } else {
            alert("Recovery email has been sent, check your inbox.\nIf it cannot be found, check spam and wait a 5 minutes.")
            // Successfully sent recovery email
            navigate("/sign-in");
        }
    }

    return (
        <FormWrapper onSubmit={handleForgotPassword} initial={form}>
            <AuthBase title="Send Recovery Email" forgotPassword={false} signIn={signIn} signUp={signUp} error={incorrect ? errorMessage : undefined}>
                <FormField
                    fieldName="email"
                    label="Email"
                    type="email"
                    validation={(value) => validator({ value, conditions: [required, email] })}
                />
                <div className="flex gap-4 w-full justify-center">
                    <Button
                        scheme='primary'
                        type="submit"
                    >
                        Send Recovery Email
                    </Button>
                </div>
            </AuthBase>
        </FormWrapper>
    )
}