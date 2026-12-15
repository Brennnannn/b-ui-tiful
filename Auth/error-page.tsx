import { Button } from "../ui/button";
import { Alert } from "../ui/alert";
import { Home } from "lucide-react";
import { Anchor } from "../Nav/nav-provider";

interface ErrorPageProps {
    error: string;
    link: string;
}

/**
 * Renders a centered error page: an error `Alert` titled "Oops!" with the message and a
 * Return button linking back to `link`.
 *
 * @param {string} error - The error message to display
 * @param {string} link - The URL path the return button navigates to
 *
 * @example
 * ```tsx
 * <ErrorPage error="Page not found" link="/" />
 * ```
 */
export function ErrorPage({ error, link }: ErrorPageProps) {
    return (
        <div className="flex items-center justify-center w-full">
            <Alert
                tone="error"
                title={<h1>Oops!</h1>}
                className="w-full max-w-lg"
                actions={
                    <Anchor href={link}>
                        <Button>
                            <Home className="h-4 w-4 mr-1" />
                            Return
                        </Button>
                    </Anchor>
                }
            >
                {error}
            </Alert>
        </div>
    )
}