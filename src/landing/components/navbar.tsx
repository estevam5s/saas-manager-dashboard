"use client";

import { useEffect, useState } from "react";

import Link from "next/link";

import { AlignJustify, X } from "lucide-react";
import { AnimatePresence } from "motion/react";
import * as motion from "motion/react-m";

import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

import Logo from "./logo";
import { Button } from "./ui/button";

const settings = {
  navLinks: [
    { name: "início", href: "/" },
    { name: "recursos", href: "#features" },
    { name: "planos", href: "#pricing" },
    { name: "vitrine", href: "/vitrine" },
    { name: "FAQ", href: "#faq" },
  ],
  cta: {
    content: "solicitar acesso",
    href: "mailto:contato@estevamsouza.com.br?subject=Acesso%20ao%20SaaS%20Manager",
  },
  login: {
    content: "entrar",
    href: "/auth/v1/login",
  },
};

export default function Navbar() {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null);

  useEffect(() => {
    createClient()
      .auth.getUser()
      .then(({ data }) => setLoggedIn(!!data.user));
  }, []);

  useEffect(() => {
    document.body.style.overflow = isOpen ? "hidden" : "";

    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  const [rolou, setRolou] = useState(false);
  useEffect(() => {
    const ver = () => setRolou(window.scrollY > 12);
    ver();
    window.addEventListener("scroll", ver, { passive: true });
    return () => window.removeEventListener("scroll", ver);
  }, []);

  const toggleMenu = () => {
    setIsOpen(!isOpen);
  };

  const closeMenu = () => {
    setIsOpen(false);
  };

  return (
    <>
      {/* Fixa no topo: acompanha a rolagem e ganha fundo assim que a página sai do começo. */}
      <div
        className={cn(
          "fixed inset-x-0 top-0 z-50 border-b transition-[background-color,border-color,box-shadow] duration-300",
          rolou
            ? "border-black/10 bg-white/85 shadow-[0_8px_30px_-18px_rgba(0,0,0,0.35)] backdrop-blur-md"
            : "border-transparent bg-white/0",
        )}
      >
        <nav
          aria-label="Principal"
          className={cn(
            "mx-auto flex h-fit w-full max-w-5xl items-center justify-between px-4 transition-[padding] duration-300 xl:px-0",
            rolou ? "py-2.5" : "py-4",
          )}
        >
          {/* Logo */}
          <Link href="/" title="Início" id="Logo">
            <Logo />
          </Link>

          {/* desktop menu */}
          <div className="hidden items-center justify-center gap-5 md:flex">
            {/* Nav Links */}
            <ul className="flex select-none items-center justify-center gap-5 font-medium text-black text-link">
              {settings.navLinks.map((link) => (
                <li key={link.name}>
                  <Link href={link.href} title={link.name} className="capitalize transition-all hover:opacity-80">
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>

            {/* Call To Action */}
            {loggedIn ? (
              <Link href="/dashboard/default" title="Dashboard">
                <Button>Ir para o Dashboard</Button>
              </Link>
            ) : (
              <>
                <Link
                  href={settings.login.href}
                  title={settings.login.content}
                  className="font-medium capitalize transition-all hover:opacity-80"
                >
                  {settings.login.content}
                </Link>
                <Link href={settings.cta.href} title={settings.cta.content}>
                  <Button className="capitalize">{settings.cta.content}</Button>
                </Link>
              </>
            )}
          </div>

          {/* mobile only - burger menu icon */}
          <motion.div
            initial={{ scale: 1, y: 0 }}
            whileTap={{ scale: 0.8 }}
            transition={{ duration: 0.3 }}
            className="flex size-11 cursor-pointer items-center justify-center text-black md:hidden"
            onClick={toggleMenu}
            aria-label={isOpen ? "Fechar menu" : "Abrir menu"}
            aria-expanded={isOpen}
            role="button"
          >
            {!isOpen && <AlignJustify size={20} />}
            {isOpen && <X size={20} />}
          </motion.div>
        </nav>
      </div>
      <div aria-hidden className="h-[72px]" />

      {/* mobile only - menu container with AnimatePresence for exit animations */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-0 z-50 flex min-h-dvh w-full flex-col overflow-hidden bg-white px-6 py-7 md:hidden"
          >
            <div className="flex items-center justify-between">
              <Link href="/" title="Início" onClick={closeMenu}>
                <Logo className="[&>span:first-child]:size-12 [&>span:first-child_img]:size-8 [&>span:last-child]:text-3xl" />
              </Link>

              <button
                type="button"
                onClick={closeMenu}
                aria-label="Fechar menu"
                className="flex size-12 items-center justify-center rounded-full text-black transition-colors hover:bg-black/5"
              >
                <X className="size-8" strokeWidth={2.5} />
              </button>
            </div>

            <div className="flex flex-1 flex-col justify-between pt-16 pb-8">
              <ul className="flex select-none flex-col gap-8 font-medium text-4xl text-black leading-none">
                {settings.navLinks.map((link) => (
                  <li key={link.name}>
                    <Link
                      href={link.href}
                      title={link.name}
                      onClick={closeMenu}
                      className="block w-full capitalize transition-opacity hover:opacity-70"
                    >
                      {link.name}
                    </Link>
                  </li>
                ))}
              </ul>

              <div className="space-y-4">
                {loggedIn ? (
                  <Link href="/dashboard/default" title="Dashboard" onClick={closeMenu}>
                    <Button size="lg" className="h-16 w-full rounded-2xl text-xl">
                      Ir para o Dashboard
                    </Button>
                  </Link>
                ) : (
                  <>
                    <Link
                      href={settings.login.href}
                      title={settings.login.content}
                      onClick={closeMenu}
                      className="flex h-14 w-full items-center justify-center rounded-2xl border border-black/10 font-medium text-black text-xl capitalize transition-colors hover:bg-black/5"
                    >
                      {settings.login.content}
                    </Link>
                    <Link href={settings.cta.href} title={settings.cta.content} onClick={closeMenu}>
                      <Button size="lg" className="h-16 w-full rounded-2xl text-xl">
                        {settings.cta.content}
                      </Button>
                    </Link>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
