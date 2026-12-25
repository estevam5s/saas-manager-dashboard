/** Dados estruturados para buscadores: quem faz, o que é e onde fica. Só fatos, sem nota nem avaliação. */
const DADOS = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": "https://manager.sysresearch.com.br/#site",
      url: "https://manager.sysresearch.com.br",
      name: "Saastra",
      inLanguage: "pt-BR",
      publisher: { "@id": "https://manager.sysresearch.com.br/#autor" },
    },
    {
      "@type": "Person",
      "@id": "https://manager.sysresearch.com.br/#autor",
      name: "Estevam Souza",
      url: "https://www.estevamsouza.com.br",
    },
    {
      "@type": "SoftwareApplication",
      name: "Saastra",
      url: "https://manager.sysresearch.com.br",
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      inLanguage: "pt-BR",
      description: "Painel para acompanhar vários sistemas: assinaturas, cobrança, monitoramento e vitrine.",
      author: { "@id": "https://manager.sysresearch.com.br/#autor" },
    },
  ],
};
export const DadosDoSite = () => (
  <script
    type="application/ld+json"
    // biome-ignore lint/security/noDangerouslySetInnerHtml: texto fixo deste arquivo, sem dado de usuário
    dangerouslySetInnerHTML={{ __html: JSON.stringify(DADOS).replace(/</g, "\\u003c") }}
  />
);
