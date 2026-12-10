"use client";
/* eslint-disable @next/next/no-html-link-for-pages -- Each historical design requires a fresh document to isolate its styles and audio. */

import { useEffect, useId, useRef, useState } from "react";
import type { FormEvent } from "react";
import { pastVersions } from "@/lib/versions";
import type { PastVersion } from "@/lib/versions";
import styles from "./Versions.module.css";

const incorrectPassword = "Incorrect password. Try again.";

export function VersionMenu({
  current,
  prominent = false,
  onOpen,
}: {
  current?: PastVersion["slug"];
  prominent?: boolean;
  onOpen?: () => void;
}) {
  const id = useId();
  const menu = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const firstVersion = useRef<HTMLAnchorElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const password = useRef<HTMLInputElement>(null);
  const pending = useRef<AbortController | null>(null);
  const directVersion = useRef<PastVersion["slug"] | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("version");
    const version = pastVersions.find(({ slug }) => slug === requested);
    if (!current && version && dialog.current && !dialog.current.open) {
      directVersion.current = version.slug;
      trigger.current?.focus();
      dialog.current.showModal();
    }
    return () => pending.current?.abort();
  }, [current]);

  useEffect(() => {
    if (!expanded) return;
    firstVersion.current?.focus({ preventScroll: true });

    function dismissOutside(event: PointerEvent) {
      if (event.target instanceof Node && !menu.current?.contains(event.target)) {
        setExpanded(false);
      }
    }

    document.addEventListener("pointerdown", dismissOutside);
    return () => document.removeEventListener("pointerdown", dismissOutside);
  }, [expanded]);

  async function unlock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const field = password.current;
    if (!field || pending.current) return;

    const attempt = new AbortController();
    pending.current = attempt;
    setBusy(true);
    setMessage("");

    try {
      const response = await fetch("/api/archive/unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: field.value }),
        signal: attempt.signal,
      });
      if (attempt.signal.aborted || !dialog.current?.open) return;

      if (response.status === 204) {
        if (directVersion.current) {
          window.location.replace(`/versions/${directVersion.current}`);
          return;
        }
        dialog.current.close();
        setExpanded(true);
      } else if (response.status === 401) {
        setMessage(incorrectPassword);
        field.focus();
        field.select();
      } else {
        setMessage(response.status === 429
          ? "Too many attempts. Try again later."
          : "Couldn’t unlock Past Versions. Try again later.");
      }
    } catch {
      if (!attempt.signal.aborted) setMessage("Couldn’t reach the site. Try again.");
    } finally {
      if (pending.current === attempt) {
        pending.current = null;
        setBusy(false);
      }
    }
  }

  return (
    <div
      ref={menu}
      className={`${styles.menu} ${prominent ? styles.prominent : ""}`}
      onBlur={(event) => {
        if (
          expanded &&
          event.relatedTarget instanceof Node &&
          !event.currentTarget.contains(event.relatedTarget)
        ) {
          setExpanded(false);
        }
      }}
      onKeyDown={(event) => {
        if (!expanded || event.key !== "Escape") return;
        event.preventDefault();
        setExpanded(false);
        trigger.current?.focus();
      }}
    >
      <button
        ref={trigger}
        type="button"
        className={styles.trigger}
        aria-haspopup={expanded ? undefined : "dialog"}
        aria-expanded={expanded}
        aria-controls={expanded ? `${id}-versions` : `${id}-prompt`}
        onClick={(event) => {
          if (expanded) {
            setExpanded(false);
            return;
          }
          event.currentTarget.focus();
          dialog.current?.showModal();
          onOpen?.();
        }}
      >
        <svg className={styles.book} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 5c-2.5-2-6.5-2-9-1v15c2.5-1 6.5-1 9 1 2.5-2 6.5-2 9-1V4c-2.5-1-6.5-1-9 1Zm0 0v15M6 8h3M6 11h3M15 8h3M15 11h3"
            stroke="currentColor"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
        </svg>
        Past Versions
        <svg className={styles.chevron} viewBox="0 0 12 12" fill="none" aria-hidden="true">
          <path
            d="m3 4.5 3 3 3-3"
            stroke="currentColor"
            strokeWidth="1.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {expanded && (
        <nav id={`${id}-versions`} className={styles.panel} aria-label="Past versions">
          {pastVersions.map((version, index) => (
            <a
              ref={index === 0 ? firstVersion : undefined}
              className={styles.version}
              key={version.slug}
              href={`/versions/${version.slug}`}
              aria-current={current === version.slug ? "page" : undefined}
              onClick={() => setExpanded(false)}
            >
              <strong>{version.title}</strong>
              <small>{version.date}</small>
            </a>
          ))}
          {current && (
            <a className={styles.version} href="/" onClick={() => setExpanded(false)}>
              Back to now
            </a>
          )}
        </nav>
      )}

      <dialog
        ref={dialog}
        id={`${id}-prompt`}
        className={styles.passwordDialog}
        aria-labelledby={`${id}-title`}
        onKeyDown={(event) => event.stopPropagation()}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
        onClose={(event) => {
          if (event.currentTarget.open) return;
          pending.current?.abort();
          pending.current = null;
          if (password.current) password.current.value = "";
          if (directVersion.current) {
            directVersion.current = null;
            const url = new URL(window.location.href);
            url.searchParams.delete("version");
            window.history.replaceState(window.history.state, "", url);
          }
          setBusy(false);
          setMessage("");
        }}
      >
        <form onSubmit={unlock} className={styles.passwordForm} aria-busy={busy}>
          <h2 id={`${id}-title`}>Past Versions</h2>
          <label htmlFor={`${id}-password`}>Password</label>
          <input
            ref={password}
            id={`${id}-password`}
            type="password"
            autoComplete="current-password"
            autoCapitalize="none"
            maxLength={256}
            readOnly={busy}
            required
            aria-invalid={message === incorrectPassword || undefined}
            aria-describedby={message ? `${id}-error` : undefined}
            onChange={() => setMessage("")}
          />
          {message && (
            <p id={`${id}-error`} className={styles.error} role="alert">
              {message}
            </p>
          )}
          <div className={styles.dialogActions}>
            <button type="button" onClick={() => dialog.current?.close()}>
              Cancel
            </button>
            <button type="submit" className={styles.unlock} disabled={busy}>
              {busy ? "Unlocking…" : "Unlock"}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
