"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, LogOut, Menu, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ADMIN_AUTH_PATH } from "@/lib/admin/config";
import { LANGUAGE_PATHS } from "@/lib/locale";

import { AdminNavigation } from "./admin-navigation";

function AdminAccount() {
  const logoutForm = useId();

  return (
    <>
      <form
        id={logoutForm}
        method="post"
        action={`${ADMIN_AUTH_PATH}/logout`}
      />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            size="icon"
            variant="outline"
            aria-label="Conta de Ruan Valente"
            className="size-[44px] shrink-0 border-primary/20 bg-primary/10 font-semibold text-primary"
          >
            RV
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>Ruan Valente</DropdownMenuLabel>
          <DropdownMenuItem asChild>
            <button type="submit" form={logoutForm} className="min-h-11 w-full">
              <LogOut aria-hidden="true" />
              Sair
            </button>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}

export function AdminHeader({ backHref }: { backHref?: string } = {}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const mobileMenu = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (menuOpen && !backHref) mobileMenu.current?.querySelector("a")?.focus();
  }, [menuOpen, backHref]);

  function closeMenu() {
    setMenuOpen(false);
    trigger.current?.focus();
  }

  function handleEscape(event: KeyboardEvent) {
    if (!menuOpen || event.key !== "Escape") return;
    event.preventDefault();
    closeMenu();
  }

  return (
    <header className="border-b border-border/60 bg-card">
      <div className="flex min-h-16 min-w-0 items-center gap-2 px-3 py-2 sm:px-5 sm:gap-3">
        {backHref ? (
          <Button
            asChild
            variant="ghost"
            size="icon"
            className="size-[44px] shrink-0 lg:hidden"
          >
            <Link href={backHref} aria-label="Voltar">
              <ArrowLeft aria-hidden="true" />
            </Link>
          </Button>
        ) : (
          <Button
            ref={trigger}
            type="button"
            variant="ghost"
            size="icon"
            aria-label={
              menuOpen ? "Fechar menu do painel" : "Abrir menu do painel"
            }
            aria-expanded={menuOpen}
            aria-controls={menuId}
            className="size-[44px] shrink-0 lg:hidden"
            onClick={() => setMenuOpen((open) => !open)}
            onKeyDown={handleEscape}
          >
            {menuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          </Button>
        )}
        <p className="min-w-0 flex-1 text-sm font-semibold wrap-anywhere sm:text-base lg:hidden">
          Portfólio Admin
        </p>
        <p className="hidden flex-1 items-center gap-3 lg:flex">
          <span className="text-lg font-semibold tracking-tight">
            Ruan Valente
          </span>
          <span className="border-l border-border/60 pl-3 text-sm text-muted-foreground">
            Painel editorial
          </span>
        </p>
        <Button asChild variant="outline" className="hidden lg:inline-flex">
          <a href={LANGUAGE_PATHS["pt-BR"]}>
            Ver site
            <ArrowUpRight aria-hidden="true" />
          </a>
        </Button>
        <AdminAccount />
      </div>
      <div
        id={menuId}
        ref={mobileMenu}
        hidden={!menuOpen || Boolean(backHref)}
        className="space-y-3 border-t border-border/60 px-4 py-4 lg:hidden"
        onKeyDown={handleEscape}
      >
        <AdminNavigation
          onSelectCurrent={(event) => {
            event.preventDefault();
            closeMenu();
          }}
        />
        <Button asChild variant="outline" size="sm">
          <a href={LANGUAGE_PATHS["pt-BR"]}>
            Ver site
            <ArrowUpRight aria-hidden="true" />
          </a>
        </Button>
      </div>
    </header>
  );
}
