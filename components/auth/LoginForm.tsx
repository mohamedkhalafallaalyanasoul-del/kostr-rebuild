"use client";

import { useActionState } from "react";
import { loginAction, type AuthActionState } from "@/app/auth/actions";
import type { Messages } from "@/lib/i18n/messages";

type LoginFormProps = {
  messages: Messages;
};

const initial: AuthActionState = {};

export function LoginForm({ messages }: LoginFormProps) {
  const [state, formAction, pending] = useActionState(loginAction, initial);

  return (
    <form action={formAction} className="auth-form">
      <label className="field">
        <span>{messages.emailLabel}</span>
        <input
          type="email"
          name="email"
          required
          autoComplete="email"
          disabled={pending}
        />
      </label>
      <label className="field">
        <span>{messages.passwordLabel}</span>
        <input
          type="password"
          name="password"
          required
          minLength={8}
          autoComplete="current-password"
          disabled={pending}
        />
      </label>
      {state.error ? <p className="form-error">{state.error}</p> : null}
      {state.success ? <p className="form-success">{state.success}</p> : null}
      <button type="submit" className="btn primary" disabled={pending}>
        {pending ? messages.pleaseWait : messages.loginTitle}
      </button>
    </form>
  );
}
