import { redirect } from "next/navigation";

// O cadastro público está desativado: o acesso é só por login.
export default function Page() {
  redirect("/auth/v1/login");
}
