import packageJson from "../../package.json";

const currentYear = new Date().getFullYear();

export const APP_CONFIG = {
  name: "Saastra",
  version: packageJson.version,
  copyright: `© ${currentYear}, Saastra.`,
  meta: {
    title: "Saastra - Gestão de produtos SaaS",
    description:
      "Saastra centraliza clientes, assinaturas, planos, cobrança, receita recorrente e métricas de produto para operações SaaS.",
  },
};
