"use client";

import { useActionState } from "react";
import { registerAction, type AuthActionState } from "@/app/auth/actions";
import type { Messages } from "@/lib/i18n/messages";

type RegisterFormProps = {
  messages: Messages;
};

const initial: AuthActionState = {};

export function RegisterForm({ messages }: RegisterFormProps) {
  const [state, formAction, pending] = useActionState(registerAction, initial);

  return (
    <form action={formAction} className="auth-form">
      <label className="field">
        <span>{messages.fullNameLabel}</span>
        <input
          type="text"
          name="fullName"
          required
          minLength={2}
          autoComplete="name"
          disabled={pending}
        />
      </label>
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
          autoComplete="new-password"
          disabled={pending}
        />
      </label>
      <label className="field">
        <span>{messages.confirmPasswordLabel}</span>
        <input
          type="password"
          name="confirmPassword"
          required
          minLength={8}
          autoComplete="new-password"
          disabled={pending}
        />
      </label>
      <label className="field checkbox">
        <input type="checkbox" name="acceptTerms" required disabled={pending} />
        <span>{messages.acceptTermsLabel}</span>
      </label>
      {state.error ? <p className="form-error">{state.error}</p> : null}
      {state.success ? <p className="form-success">{state.success}</p> : null}
      <button type="submit" className="btn primary" disabled={pending}>
        {pending ? messages.pleaseWait : messages.registerTitle}
      </button>
    </form>
  );
}
