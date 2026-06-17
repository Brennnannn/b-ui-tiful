import { useContext } from "react";
import { AuthBase } from "./auth-base";
import { Button } from "@bear-behavior/ui";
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
 * Renders a registration form collecting first name, last name, email,
 * password, and password confirmation. Validates all fields before calling `handleSignUp`.
 * Wraps fields in a `FormWrapper` so validation state is shared across all inputs.
 *
 * @param {(form: signUpFormShape) => Promise<void>} [handleSignUp] - Async callback invoked with the validated form on submit
 * @param {boolean} [forgotPassword=true] - Whether to show the forgot-password link
 * @param {boolean} [signIn=true] - Whether to show the sign-in link
 *
 * @example
 * ```tsx
 * <SignUp handleSignUp={async (form) => { await createUser(form); }} />
 * ```
 */
export function SignUp({ handleSignUp, forgotPassword = true, signIn = true }: SignUpProps) {


    const form: signUpFormShape = {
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