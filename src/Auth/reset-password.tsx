import { useContext, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AuthBase } from "./auth-base";
import { Button } from "@bear-behavior/ui";
import { useSupabase } from "../context/supabaseContext";
import { FormFullContext, FormWrapper } from "../Forms/form-wrapper";
import { FormField } from "../Forms/form-fields";
import { eq, minLength, required, validator } from "../Forms/form-validations";

interface ResetPasswordProps {
    requirements: validator[];
}

interface formShape {
    password: string;
    confirm: string;
}

/**
 * Renders a form for setting a new password after following a reset link.
 * Validates that both entries match before calling Supabase to update the password.
 * Redirects to "/" on success; surfaces any Supabase error inline.
 *
 * @param {validator[]} requirements - Additional validation rules applied to the new password (e.g. `minLength(8)`)
 *
 * @example
 * ```tsx
 * <ResetPassword requirements={[minLength(8)]} />
 * ```
 */
export function ResetPassword({ requirements }: ResetPasswordProps) {
    const supabase = useSupabase();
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