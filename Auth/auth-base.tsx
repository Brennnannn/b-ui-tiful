import { Card } from "../ui/card";
import { Anchor } from "../Nav/nav-provider";
import { useAuthConfig } from "./auth-config";

interface AuthBaseProps {
    children: React.ReactNode;
    title?: string;
    error?: string;
    forgotPassword?: boolean;
    signUp?: boolean;
    signIn?: boolean;
}

/**
 * The shared body of every authentication page. It isn't a page itself: drop it (or `SignIn`, `SignUp`, …)
 * into the app's `<Layout mode="vertical">`, which gives the page edge and scrolls when the form is taller
 * than the screen (`page` mode would clip it on a short phone).
 * Displays the `AuthProvider`'s logo and footer, a card containing children and optional title,
 * links to sign-in / sign-up / forgot-password (paths from `AuthProvider`), and an optional error message.
 *
 * @param {React.ReactNode} children - Form content rendered inside the card
 * @param {string} [title] - Optional heading shown at the top of the card
 * @param {string} [error] - Optional error message, shown in the error color below the card
 * @param {boolean} [forgotPassword=true] - Whether to render the forgot-password link
 * @param {boolean} [signUp=true] - Whether to render the sign-up link
 * @param {boolean} [signIn=true] - Whether to render the sign-in link
 *
 * @example
 * ```tsx
 * <AuthBase title="Sign In" error={errorMsg} forgotPassword signUp={false}>
 *   <MyForm />
 * </AuthBase>
 * ```
 */
export function AuthBase({
    children,
    title,
    error,
    forgotPassword = true,
    signUp = true,
    signIn = true
}: AuthBaseProps) {
    const { logo, footer, paths } = useAuthConfig();
    const links = [
        forgotPassword ? { to: paths.forgotPassword, text: "Forgot password" } : null,
        signUp ? { to: paths.signUp, text: "Sign up" } : null,
        signIn ? { to: paths.signIn, text: "Sign in" } : null,
    ].filter((link): link is { to: string; text: string } => Boolean(link));

    return (
        <div className="flex flex-col items-center w-full gap-2 lg:pt-16">
            {logo && (
                <div className="max-w-xl w-full h-auto mb-10">
                    <Anchor href={paths.home}>{logo}</Anchor>
                </div>
            )}
            <Card className="flex flex-col w-full max-w-lg gap-4 mb-2">
                {title && <h1 className="mx-auto font-bold">{title}</h1>}
                {children}
                {links.length > 0 && (
                    <div className="flex flex-row divide-x justify-center">
                        {links.map((link) => (
                            <LinkBase key={link.to} to={link.to} text={link.text} />
                        ))}
                    </div>
                )}
            </Card>
            {error && <p role="alert" className="text-error">{error}</p>}
            {footer}
        </div>
    )
}

interface LinkBaseProps {
    to: string;
    text: string;
}

function LinkBase({ to, text }: LinkBaseProps) {
    return (
        <Anchor href={to} className="underline cursor-pointer text-text-muted px-2">
            {text}
        </Anchor>
    )
}
