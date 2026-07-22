# SaaS Manager CLI em container
#   docker build -t saas-cli packaging/docker
#   docker run -it --rm -v "$HOME/.config/saas-manager:/root/.config/saas-manager" saas-cli
FROM node:20-alpine
LABEL org.opencontainers.image.title="saas-manager-cli"
RUN apk add --no-cache git openssh-client curl
WORKDIR /opt/saas
ADD https://saas-manager-three.vercel.app/cli/saas.mjs /opt/saas/saas.mjs
RUN printf '#!/bin/sh\nexec node /opt/saas/saas.mjs "$@"\n' > /usr/local/bin/saas && chmod +x /usr/local/bin/saas
ENTRYPOINT ["saas"]
