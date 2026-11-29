"use client";

import { useRef, useState, type Ref } from "react";
import { useActionState } from "react";
import Link from "next/link";
import type { AlertWebhookFormState } from "@/app/alerts/save-webhook-action";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/**
 * Slack and Discord for a signed-in Account.
 *
 * The page says whether a URL is saved. It does not show the URL.
 * A guest gets a sign-in line and no fields that save. The open tab
 * is client state only and does not add a route.
 */

type Channel = "slack" | "discord";

const channels: readonly { id: Channel; label: string; placeholder: string }[] = [
  { id: "slack", label: "Slack", placeholder: "https://hooks.slack.com/..." },
  { id: "discord", label: "Discord", placeholder: "https://discord.com/api/webhooks/..." },
];

export function AlertChannels({
  signedIn,
  slackSaved,
  discordSaved,
  action,
}: {
  signedIn: boolean;
  slackSaved: boolean;
  discordSaved: boolean;
  action: (previous: AlertWebhookFormState, formData: FormData) => Promise<AlertWebhookFormState>;
}) {
  return (
    <div>
      <h1 className="text-page-title font-semibold tracking-tight">Alerts</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
        A Follow alert is sent only after a followed Model or Lab gets a published price. A Review item
        does not send one. Email is not on this page.
      </p>
      {signedIn ? (
        <ChannelTabs slackSaved={slackSaved} discordSaved={discordSaved} action={action} />
      ) : (
        <p className="mt-8 text-sm leading-6 text-muted-foreground">
          <Link href="/sign-in" className="text-primary">
            Sign in
          </Link>{" "}
          to save Slack or Discord.
        </p>
      )}
    </div>
  );
}

function ChannelTabs({
  slackSaved,
  discordSaved,
  action,
}: {
  slackSaved: boolean;
  discordSaved: boolean;
  action: (previous: AlertWebhookFormState, formData: FormData) => Promise<AlertWebhookFormState>;
}) {
  const [tab, setTab] = useState<Channel>("slack");
  const slackTab = useRef<HTMLButtonElement>(null);
  const discordTab = useRef<HTMLButtonElement>(null);
  const saved = { slack: slackSaved, discord: discordSaved };
  const open = channels.find((channel) => channel.id === tab) ?? channels[0];

  return (
    <div className="mt-8 max-w-md border border-border bg-card">
      <div
        role="tablist"
        aria-label="Follow alerts"
        className="flex border-b border-border"
        onKeyDown={(event) => {
          if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
          event.preventDefault();
          // With two tabs, either direction moves to the other tab and wraps.
          (event.target === slackTab.current ? discordTab : slackTab).current?.focus();
        }}
      >
        {channels.map((channel) => (
          <ChannelTab
            key={channel.id}
            ref={channel.id === "slack" ? slackTab : discordTab}
            label={channel.label}
            saved={saved[channel.id]}
            selected={tab === channel.id}
            controls={`alert-${channel.id}`}
            onSelect={() => setTab(channel.id)}
          />
        ))}
      </div>
      <div
        role="tabpanel"
        id={`alert-${open.id}`}
        aria-labelledby={`alert-${open.id}-tab`}
        className="p-4"
      >
        <ChannelForm
          label={open.label}
          channel={open.id}
          saved={saved[open.id]}
          placeholder={open.placeholder}
          action={action}
        />
      </div>
    </div>
  );
}

function ChannelTab({
  ref,
  label,
  saved,
  selected,
  controls,
  onSelect,
}: {
  ref: Ref<HTMLButtonElement>;
  label: string;
  saved: boolean;
  selected: boolean;
  controls: string;
  onSelect: () => void;
}) {
  return (
    <button
      ref={ref}
      type="button"
      role="tab"
      id={`${controls}-tab`}
      aria-controls={controls}
      aria-selected={selected}
      tabIndex={selected ? 0 : -1}
      className={cn(
        "flex flex-1 items-baseline justify-between gap-3 border-r border-border px-3 py-2 text-sm last:border-r-0 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        selected ? "bg-primary text-primary-foreground" : "text-muted-foreground",
      )}
      onClick={onSelect}
      onFocus={onSelect}
    >
      <span>{label}</span> <span className="text-xs">{saved ? "saved" : "not saved"}</span>
    </button>
  );
}

function ChannelForm({
  label,
  channel,
  saved,
  placeholder,
  action,
}: {
  label: string;
  channel: Channel;
  saved: boolean;
  placeholder: string;
  action: (previous: AlertWebhookFormState, formData: FormData) => Promise<AlertWebhookFormState>;
}) {
  const [state, formAction, pending] = useActionState<AlertWebhookFormState, FormData>(action, null);
  const saveFormId = `alert-${channel}-save`;

  return (
    <div className="space-y-3">
      <p className="text-sm text-foreground">{saved ? `${label} is saved` : `${label} is not saved`}</p>
      <form id={saveFormId} action={formAction} className="space-y-3">
        <input type="hidden" name="channel" value={channel} />
        <input type="hidden" name="intent" value="replace" />
        <label className="block text-sm leading-6">
          <span className="sr-only">{label} URL</span>
          <Input name="url" type="url" autoComplete="off" placeholder={placeholder} disabled={pending} />
        </label>
        {state?.ok === false ? <p className="text-sm leading-6 text-destructive">{state.message}</p> : null}
        {state?.ok === true ? <p className="text-sm leading-6 text-muted-foreground">{state.message}</p> : null}
      </form>
      <div className="flex flex-wrap gap-2">
        <button type="submit" form={saveFormId} disabled={pending} className={buttonVariants({ size: "sm" })}>
          Save
        </button>
        {saved ? (
          <form action={formAction}>
            <input type="hidden" name="channel" value={channel} />
            <input type="hidden" name="intent" value="remove" />
            <button
              type="submit"
              disabled={pending}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              Remove
            </button>
          </form>
        ) : null}
      </div>
    </div>
  );
}
