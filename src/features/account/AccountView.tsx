"use client";

import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { asApiError, useChangePasswordMutation, useMeQuery } from "@/api";
import type { ApiError } from "@/api/types";
import { TextField } from "@/components/form";
import { useToast } from "@/components/Toast";
import { Button, ErrorNote, Loading, PageTitle } from "@/components/ui";
import type { Mode } from "@/lib/server/config";
import { dateTime } from "@/lib/dates";

const BLANK = { current: "", next: "", again: "" };

function PasswordForm({ email }: { email: string }) {
  const form = useForm({ defaultValues: BLANK });
  const [change, { isLoading }] = useChangePasswordMutation();
  const [error, setError] = useState<ApiError | null>(null);
  const toast = useToast();

  const save = form.handleSubmit(async (v) => {
    setError(null);
    try {
      await change({ currentPassword: v.current, newPassword: v.next }).unwrap();
      form.reset(BLANK);
      toast("Password changed. Other devices are signed out.");
    } catch (e) {
      setError(asApiError(e));
    }
  });

  return (
    <FormProvider {...form}>
      <form onSubmit={save} noValidate className="max-w-md space-y-5">
        {/* lets password managers file the new password under the right account */}
        <input type="email" autoComplete="username" value={email} readOnly hidden />
        <TextField name="current" type="password" label="Current password" autoComplete="current-password" />
        <TextField
          name="next" type="password" label="New password" autoComplete="new-password"
          hint="At least 10 characters, with letters and numbers"
          rules={{
            validate: (v: string, all) => {
              if (v.length < 10) return "Use at least 10 characters.";
              if (v.length > 200) return "Use 200 characters or fewer.";
              if (!/[a-z]/i.test(v) || !/[0-9]/.test(v)) return "Use both letters and numbers.";
              return v !== all.current || "Choose a password that is different from the current one.";
            },
          }}
        />
        <TextField
          name="again" type="password" label="New password again" autoComplete="new-password"
          rules={{ validate: (v: string, all) => v === all.next || "This does not match the new password." }}
        />
        {error && <ErrorNote error={error} />}
        <Button type="submit" look="primary" busy={isLoading}>Change password</Button>
      </form>
    </FormProvider>
  );
}

export function AccountView({ mode }: { mode: Mode }) {
  const { data, error, refetch } = useMeQuery();
  return (
    <>
      <PageTitle title="Account" />
      {error && !data ? <ErrorNote error={asApiError(error)} onRetry={refetch} /> : !data ? <Loading rows={2} /> : (
        <div className="space-y-10">
          <dl className="grid max-w-md grid-cols-[auto_1fr] gap-x-6 gap-y-2">
            {data.name && <><dt className="text-muted">Name</dt><dd className="break-words">{data.name}</dd></>}
            <dt className="text-muted">Email</dt><dd className="break-all">{data.email}</dd>
            {data.lastLoginAt && <><dt className="text-muted">Last sign-in</dt><dd>{dateTime(data.lastLoginAt)}</dd></>}
          </dl>
          <section>
            <h2 className="mb-3 text-xl font-semibold">Password</h2>
            {mode === "demo"
              ? <p className="max-w-[60ch] text-muted">This is the dummy sign-in for sample data, so its password is fixed. With the backend connected, you can change yours here.</p>
              : <PasswordForm email={data.email} />}
          </section>
        </div>
      )}
    </>
  );
}
