# Homebrew formula — brew install estevam5s/tap/saas-manager
class SaasManager < Formula
  desc "SaaS Manager CLI — gerencie todo o seu ecossistema de SaaS pelo terminal"
  homepage "https://saas-manager-three.vercel.app"
  url "https://saas-manager-three.vercel.app/cli/saas.mjs"
  version "2.0.0"
  sha256 "REPLACE_WITH_SHA256"
  depends_on "node"

  def install
    libexec.install "saas.mjs"
    (bin/"saas").write <<~SH
      #!/bin/sh
      exec node "#{libexec}/saas.mjs" "$@"
    SH
  end

  test do
    assert_match "2.0.0", shell_output("#{bin}/saas --version")
  end
end
