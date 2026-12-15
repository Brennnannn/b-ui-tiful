import { Fragment, useState } from "react";
import { useAuthConfig } from "./auth-config";

/**
 * Package-internal (not in the barrel): the captcha state an auth page needs. `element` is the
 * `AuthProvider`'s widget, or null without one. `missing` is true while a captcha is configured
 * and unsolved. `reset` clears the token and remounts the widget for the next attempt.
 */
export function useCaptcha() {
    const { captcha } = useAuthConfig();
    const [token, setToken] = useState<string | undefined>();
    const [round, setRound] = useState(0);

    return {
        element: captcha ? <Fragment key={round}>{captcha({ onToken: setToken })}</Fragment> : null,
        token,
        missing: Boolean(captcha) && !token,
        reset: () => {
            setToken(undefined);
            setRound((value) => value + 1);
        },
    };
}
