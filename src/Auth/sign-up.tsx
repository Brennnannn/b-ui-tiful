import { useContext } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AuthBase } from "./auth-base";
import { Button, ForgotPassword } from "@bear-behavior/ui";
import { SupabaseClient } from "@supabase/supabase-js";
import { FormFullContext, FormWrapper } from "../Forms/form-wrapper";
import { FormField } from "../Forms/form-fields";
import { email, eq, minLength, required, validator } from "../Forms/form-validations";
import { authPageProps } from "./authPageInterface";

interface SignUpProps extends Omit<authPageProps, "supabase"> {
    handleSignUp?: (form: signUpFormShape) => Promise<void>;
}

export interface signUpFormShape {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    confirmPassword: string;
}

/**
 * Renders the main sign-up form for user authentication.
 * Allows users to enter their email and password to create an account.
 * Handles authentication via Supabase and redirects on successful registration.
 *
 * @example
 * ```tsx
 * <SignUp />
 * ```
 */
export function SignUp({ handleSignUp, forgotPassword = true, signIn = true }: SignUpProps) {


    let form: signUpFormShape = {
        firstName: '',
        lastName: '',
        email: '',
        password: '',
        confirmPassword: ''
    };

    return (
        <FormWrapper onSubmit={handleSignUp} initial={form}>
            <SignUpFields forgotPassword={forgotPassword} signIn={signIn} />
        </FormWrapper>
    )
}

function SignUpFields({ forgotPassword = true, signIn = true }: Partial<SignUpProps>) {
    const formContext = useContext(FormFullContext);
    if (!formContext) {
        throw new Error("SignUpFields must be used within a FormWrapper");
    }
    const password = String(formContext.form.password ?? "");

    return (
        <AuthBase title="Create Account" forgotPassword={forgotPassword} signUp={false} signIn={signIn}>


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