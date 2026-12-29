"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronDown, CircleUserRound, Compass, KeyRound, LogOut, ShieldCheck, Users, X } from "lucide-react";
import "./profile-menu.css";

export type ProfileMenuUser = { login: string; name?: string | null; avatar_url: string };

export default function ProfileMenu({ user, csrfToken }: { user: ProfileMenuUser; csrfToken: string }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const displayName = user.name?.trim() || user.login;

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className={"coc-profile-menu" + (open ? " is-open" : "")} ref={root}>
      <button className="coc-profile-trigger" type="button" aria-label={"Open account menu for " + user.login} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        <span className="coc-profile-avatar">
          <Image src={user.avatar_url} alt="" width={38} height={38} unoptimized/>
          <span className="coc-profile-avatar-shield"><ShieldCheck size={11}/></span>
        </span>
        <span className="coc-profile-trigger-copy"><strong>{user.login}</strong><small>ACCOUNT &amp; KINGDOM</small></span>
        <ChevronDown size={15} className="coc-profile-chevron"/>
      </button>
      {open && (
        <div className="coc-profile-popover" role="menu" aria-label="Account menu">
          <div className="coc-profile-popover-head">
            <Image src={user.avatar_url} alt="" width={46} height={46} unoptimized/>
            <span><strong>{displayName}</strong><small>@{user.login}</small><em><i/> GitHub connected</em></span>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close account menu"><X size={15}/></button>
          </div>
          <div className="coc-profile-links">
            <Link href="/settings#profile" role="menuitem" onClick={() => setOpen(false)}><CircleUserRound size={16}/><span><strong>Profile &amp; Settings</strong><small>Account identity and preferences</small></span></Link>
            <Link href="/settings#api-keys" role="menuitem" onClick={() => setOpen(false)}><KeyRound size={16}/><span><strong>API Keys &amp; Providers</strong><small>Manage encrypted AI credentials</small></span></Link>
            <Link href="/alliance" role="menuitem" onClick={() => setOpen(false)}><Users size={16}/><span><strong>Royal Alliance</strong><small>Your profile, emblem and realms</small></span></Link>
            <Link href="/world-map" role="menuitem" onClick={() => setOpen(false)}><Compass size={16}/><span><strong>World Map</strong><small>Switch between repositories</small></span></Link>
          </div>
          <form action="/api/auth/logout" method="post">
            <input type="hidden" name="csrf" value={csrfToken}/>
            <button type="submit" className="coc-profile-logout"><LogOut size={16}/> Sign out of Clash of Codex</button>
          </form>
        </div>
      )}
    </div>
  );
}
