import { useContext, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AuthBase } from "./auth-base";
import { Button } from "@bear-behavior/ui";
import { SupabaseClient } from "@supabase/supabase-js";
import { FormFullContext, FormWrapper } from "../Forms/form-wrapper";
import { FormField } from "../Forms/form-fields";
import { eq, minLength, required, validator } from "../Forms/form-validations";

interface ResetPasswordProps {
    supabase: SupabaseClient;
    requirements: validator[];
}

interface formShape {
    password: string;
    confirm: string;
}

/**
 * Renders a form for users to reset their password.
 * Allows users to enter and confirm a new password after clicking a password reset link.
 * Validates password matching and updates the user's password via Supabase auth.
 *
 * @example
 * ```tsx
 * <ResetPassword />
 * ```
 */
export function ResetPassword({ supabase, requirements }: ResetPasswordProps) {

    const navigate = useNavigate();
    const [incorrect, setIncorrect] = useState<string>();

    const form: formShape = {
        password: '',
        confirm: ''
    };

    async function handleResetPassword(form: formShape) {
        setIncorrect(undefined);

        // Update password
        const { error } = await supabase.auth.updateUser({
            password: form.password,
        });

        if (error) {
            setIncorrect(error.message);
            console.error("Password reset error:", error);
        } else {
            // Successfully updated password
            navigate("/");
        }
    }

    return (
        <FormWrapper onSubmit={handleResetPassword} initial={form}>
            <ResetPasswordFields incorrect={incorrect} />
        </FormWrapper>
    )
}

interface ResetPasswordFieldsProps {
    incorrect?: string;
    requirements?: validator[];
}

function ResetPasswordFields({ incorrect, requirements }: ResetPasswordFieldsProps) {
    const formContext = useContext(FormFullContext);
    if (!formContext) {
        throw new Error("ResetPasswordFields must be used within a FormWrapper");
    }
    const password = String(formContext.form.password ?? "");

    return (
        <AuthBase title="Update Password" error={incorrect} forgotPassword={false} signUp={false}>
            <FormField
                fieldName="password"
                label="New Password"
                type="password"
                validation={(value) => validator({ value, conditions: [required, ...requirements || []] })}
            />
            <FormField
                fieldName="confirm"
                label="Confirm New Password"
                type="password"
                validation={(value) => validator({ value, conditions: [required, eq(password)] })}
            />
            <div className="flex gap-4 w-full justify-center">
                <Button
                    scheme='primary'
                    type="submit"
                >
                    Update password
                </Button>
            </div>
        </AuthBase>
    )
}