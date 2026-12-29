// Abertura: o logo se constrói e a página aparece por dentro dele (íris). Toca uma vez por sessão, só na página inicial.
// Um relógio só, sem biblioteca e antes do JavaScript da página. A geometria foi medida no logo oficial, numa caixa de 256.
// Quem pede menos movimento vai direto para a página; clique ou tecla pula. No começo da íris dispara "app:preloader-done",
// e as animações de CSS da página, que estavam paradas, começam junto. Para rever: abrir a página com ?abertura no endereço.
type Peca = { d: string; cor: string; linha?: number; reta?: number; x?: number; y?: number };
type Marca = {
  fundo: string;
  acento: string;
  texto: string;
  peso: number;
  fonte: string;
  espaco: number;
  nome: string[][];
  frase: string;
  onde: string;
  espera?: string;
  foco: number[];
  pop: Peca[];
  tracos: Peca[];
  frente?: number;
  imagem?: { src: string; x: number; y: number; l: number; a: number };
};

const MARCA: Marca = {
  onde: "^/?$",
  fundo: "#0E9A7A",
  acento: "#ffffff",
  texto: "#ffffff",
  peso: 700,
  fonte: "inherit",
  espaco: -0.025,
  nome: [["Saastra", "#ffffff"]],
  frase: "Todos os seus SaaS em um só lugar",
  foco: [128, 122],
  pop: [
    {
      d: "M228.52 186.66C228.24 185.82 223.2 181.76 220.26 179.94 210.46 174.06 201.78 171.96 188.2 171.96 175.32 171.96 163.98 174.2 152.36 178.68 145.08 181.62 139.62 184.98 145.5 183.02 150.12 181.34 159.78 179.24 167.9 177.84 176.02 176.44 190.44 176.86 200.24 178.68 209.9 180.36 225.44 185.12 227.4 186.8 227.96 187.36 228.8 187.22 228.52 186.66Z",
      cor: "#ffffff",
      x: 186,
      y: 180,
    },
    {
      d: "M89.36 197.72C99.58 196.46 109.8 192.82 126.6 184.7 130.24 182.88 134.86 180.64 136.96 179.8 169.16 164.54 198.28 163.42 220.54 176.58 227.12 180.5 233.42 187.5 235.8 193.52 237.2 196.88 237.62 196.04 237.06 191.28 236.08 182.32 229.92 172.1 220.82 164.4 208.64 154.18 188.9 148.02 169.86 148.72 154.32 149.28 141.02 153.2 119.04 163.7 101.12 172.1 95.66 174.48 87.26 177.14 67.24 183.58 49.74 182.46 28.46 173.36 26.78 172.66 25.52 172.1 25.38 172.24 24.96 172.66 29.86 178.12 34.06 181.62 49.46 194.92 68.5 200.52 89.36 197.72Z",
      cor: "#ffffff",
      x: 131,
      y: 174,
    },
  ],
  tracos: [
    {
      d: "M58 176.3L59.82 176.16 56.88 174.62C49.88 171.26 45.4 165.66 43.44 157.82 39.8 143.26 51.84 128.14 69.9 124.36 75.08 123.24 84.18 123.94 87.54 125.62 88.1 126.04 88.66 126.32 88.8 126.32 88.8 126.32 89.08 125.06 89.36 123.66 94.12 96.64 121.56 78.86 145.22 87.26 161.04 93 171.82 107.14 174.2 125.62 174.48 127.02 174.62 127.3 175.04 127.16 187.92 122.12 201.5 123.38 213.12 130.94 216.34 133.04 221.94 138.92 223.76 142.14 226.28 146.62 227.54 151.66 227.68 156.84L227.68 159.64 229.78 161.74C232.16 164.26 235.1 168.18 236.64 171.12 237.06 172.24 237.76 173.08 237.9 173.08 238.6 172.8 241.96 166.92 243.36 163.42 248.4 150.96 246.44 138.5 237.9 127.02 229.22 115.68 214.1 108.54 196.74 107.84 191.98 107.56 191.56 107.56 191.56 106.86 191.56 106.58 191 104.62 190.16 102.66 176.72 68.22 132.34 54.5 99.58 74.52 86.28 82.64 76.9 95.24 73.26 109.38L72.84 110.92 68.22 110.92C46.52 110.92 27.76 123.1 22.44 140.88 21.32 144.52 21.32 152.22 22.3 155.44 24.54 163 30.84 169.86 38.82 173.22 44.7 175.88 52.54 177.14 58 176.3Z",
      cor: "#ffffff",
    },
  ],
};

function motor(M: Marca) {
  const raiz = document.getElementById("abertura")!;
  const html = document.documentElement;
  const avisa = () => window.dispatchEvent(new CustomEvent("app:preloader-done"));
  let toca =
    new RegExp(M.onde).test(location.pathname) &&
    document.visibilityState !== "hidden" &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches &&
    !/bot|crawl|spider|lighthouse|headless/i.test(navigator.userAgent);
  try {
    if (toca && sessionStorage.getItem("abertura") && !/[?&]abertura/.test(location.search)) toca = false;
    if (toca) sessionStorage.setItem("abertura", "1");
  } catch {
    toca = false;
  }
  if (!toca) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", avisa);
    else avisa();
    return;
  }
  raiz.style.display = "block";
  html.setAttribute("data-abrindo", "");

  const um = <T extends Element>(s: string) => raiz.querySelector(s) as unknown as T;
  const todos = <T extends Element>(s: string) => Array.from(raiz.querySelectorAll(s)) as unknown as T[];
  const simbolo = um<SVGGElement>(".ab-simbolo"),
    pops = todos<SVGGElement>(".ab-pop"),
    tracos = todos<SVGPathElement>(".ab-traco"),
    formas = todos<SVGPathElement>(".ab-forma");
  const ponta = um<SVGCircleElement>(".ab-ponta"),
    pulso = um<SVGCircleElement>(".ab-pulso"),
    regua = um<SVGTextElement>(".ab-regua"),
    nome = um<SVGGElement>(".ab-nome"),
    frase = um<SVGTextElement>(".ab-frase");
  const furo = um<SVGCircleElement>(".ab-furo"),
    aro = um<SVGCircleElement>(".ab-aro"),
    imagem = raiz.querySelector<SVGImageElement>(".ab-imagem");
  let imagemPronta = !imagem;
  if (imagem) {
    imagem.addEventListener("load", () => {
      imagemPronta = true;
    });
    imagem.setAttribute("href", imagem.dataset.src!);
  }

  // o nome entra letra por letra; a posição de cada uma vem do texto inteiro, medido na fonte do site
  const L = innerWidth,
    A = innerHeight,
    grande = Math.max(150, Math.min(L * 0.42, A * 0.34, 250)) / 256;
  const cores = M.nome.flatMap(([t, c]) => Array.from(t).map(() => c));
  const letras = Array.from(regua.textContent || "").map((t, i) => {
    const l = document.createElementNS("http://www.w3.org/2000/svg", "text");
    l.textContent = t;
    l.setAttribute("fill", cores[i]);
    l.setAttribute("opacity", "0");
    l.setAttribute("dominant-baseline", "central");
    nome.appendChild(l);
    return l;
  });
  let alvo = { e: 0.27, x: 0, k: 1 };
  const mede = () => {
    const larg = regua.getComputedTextLength(),
      k = Math.min(1.35, (L * 0.86) / (larg + 84)),
      inicio = regua.getStartPositionOfChar(0).x;
    alvo = { e: 0.27 * k, x: -((larg + 16) / 2) * k, k };
    letras.forEach((l, i) => {
      l.setAttribute("x", String((84 - (larg + 84) / 2 + regua.getStartPositionOfChar(i).x - inicio) * k));
      l.setAttribute("font-size", String(46 * k));
    });
  };
  mede();

  const lim = (v: number) => Math.max(0, Math.min(1, v)),
    sai = (v: number) => 1 - (1 - v) ** 3,
    vai = (v: number) => (v < 0.5 ? 4 * v ** 3 : 1 - (2 - 2 * v) ** 3 / 2),
    volta = (v: number) => 1 + 2.7 * (v - 1) ** 3 + 1.7 * (v - 1) ** 2;
  const lugar = (p: number) => {
    const e = grande + (alvo.e - grande) * p,
      x = alvo.x * p;
    simbolo.setAttribute("transform", `translate(${x} 0) scale(${e}) translate(-128 -128)`);
    return { x: L / 2 + x + (M.foco[0] - 128) * e, y: A / 2 + (M.foco[1] - 128) * e };
  };
  const comprimento = tracos[0].getTotalLength();

  // tempos em segundos: a) destaque  b) traço  c) conjunto e nome  d) frase  e) espera das fontes  f) íris
  const T = { a: 0.05, b: 0.35, bd: 0.95, c: 1.3, cd: 0.5, d: 1.95, f: 2.4, fd: 0.8 };
  const passos: [number, number, (v: number) => void][] = [
    ...pops.map((g, i): [number, number, (v: number) => void] => {
      const cx = Number(g.dataset.x),
        cy = Number(g.dataset.y);
      return [
        T.a + i * 0.12,
        0.5,
        (v) =>
          g.setAttribute(
            "transform",
            `translate(${cx} ${cy}) scale(${v ? Math.max(0, volta(v)) : 0}) translate(${-cx} ${-cy})`,
          ),
      ];
    }),
    [
      T.b,
      T.bd,
      (v) => {
        const p = vai(v),
          n = tracos[0].getPointAtLength(comprimento * p);
        tracos.forEach((t) => {
          t.setAttribute("stroke-dashoffset", String(1.02 * (1 - p)));
          t.setAttribute("visibility", v ? "visible" : "hidden");
        });
        ponta.setAttribute("cx", String(n.x));
        ponta.setAttribute("cy", String(n.y));
        ponta.setAttribute("opacity", v > 0 && v < 1 ? "1" : "0");
      },
    ],
    [
      T.b + T.bd * 0.72,
      0.42,
      (v) => {
        for (const f of formas) f.setAttribute("fill-opacity", String(v));
        tracos.forEach((t) => {
          if (!t.dataset.fica) t.setAttribute("stroke-opacity", String(1 - v * v));
        });
        if (imagem) imagem.setAttribute("opacity", String(imagemPronta ? v : 0));
      },
    ],
    [
      T.b + T.bd * 0.9,
      0.6,
      (v) => {
        pulso.setAttribute("r", String(90 + 110 * sai(v)));
        pulso.setAttribute("opacity", v > 0 && v < 1 ? String(0.5 * (1 - v)) : "0");
      },
    ],
    [
      T.c,
      T.cd,
      (v) => {
        lugar(vai(v));
      },
    ],
    ...letras.map((l, i): [number, number, (v: number) => void] => [
      T.c + 0.36 + i * Math.min(0.024, 0.3 / letras.length),
      0.42,
      (v) => {
        l.setAttribute("opacity", String(v));
        l.setAttribute("transform", `translate(0 ${26 * (1 - sai(v))})`);
      },
    ]),
    [
      T.d,
      0.4,
      (v) => {
        frase.setAttribute("opacity", String(v * 0.8));
        frase.setAttribute("y", String(58 * alvo.k + 8));
      },
    ],
    [
      T.f,
      T.fd,
      (v) => {
        if (!v) return;
        if (html.hasAttribute("data-abrindo")) {
          html.removeAttribute("data-abrindo");
          avisa();
        }
        const c = lugar(1),
          r = (Math.hypot(Math.max(c.x, L - c.x), Math.max(c.y, A - c.y)) + 4) * v * v * (3 - 2 * v);
        for (const o of [furo, aro]) {
          o.setAttribute("cx", String(c.x));
          o.setAttribute("cy", String(c.y));
          o.setAttribute("r", String(r));
        }
        aro.setAttribute("stroke-width", String(18 * (1 - v)));
      },
    ],
  ];

  let t = 0,
    antes = 0,
    espera = 0,
    fontes = !document.fonts,
    acabou = false;
  const pula = () => {
    if (t < T.f) {
      t = T.f;
      fontes = true;
    }
  };
  const fim = () => {
    if (acabou) return;
    acabou = true;
    raiz.style.display = "none";
    removeEventListener("keydown", pula);
    if (html.hasAttribute("data-abrindo")) {
      html.removeAttribute("data-abrindo");
      avisa();
    }
  };
  if (document.fonts) {
    const e = getComputedStyle(regua),
      remede = () => {
        if (t < T.f) mede();
      };
    document.fonts.addEventListener("loadingdone", remede);
    void Promise.all([
      document.fonts.load(`${e.fontWeight} 46px ${e.fontFamily}`, regua.textContent || "a"),
      document.fonts.ready,
    ])
      .catch(() => null)
      .then(() => {
        fontes = true;
        remede();
      });
  }
  raiz.addEventListener("click", pula);
  addEventListener("keydown", pula);
  setTimeout(fim, 9000);
  const quadro = (agora: number) => {
    if (acabou) return;
    const d = antes ? Math.min(0.05, (agora - antes) / 1000) : 0;
    antes = agora;
    // só abre a íris com as fontes (e a imagem do logo) prontas, e espera no máximo 1,2 segundo por elas
    if (
      t < T.f &&
      t + d >= T.f &&
      !(fontes && imagemPronta && !(M.espera && document.querySelector(M.espera))) &&
      espera < 1.2
    )
      espera += d;
    else t += d;
    for (const [de, dura, faz] of passos) faz(lim((t - de) / dura));
    if (t >= T.f + T.fd) fim();
    else requestAnimationFrame(quadro);
  };
  for (const [, , faz] of passos) faz(0);
  requestAnimationFrame(quadro);
}

const CSS = `#abertura{display:none;position:fixed;inset:0;z-index:2147483646;cursor:pointer;margin:0;padding:0}#abertura svg{display:block;overflow:visible;max-width:none}#abertura text{font-family:${MARCA.fonte};font-weight:${MARCA.peso};letter-spacing:${MARCA.espaco}em;text-transform:none;white-space:pre}#abertura .ab-frase{font-family:inherit;font-weight:500;letter-spacing:0}html[data-abrindo]{overflow:hidden}html[data-abrindo] body *{animation-play-state:paused!important}@media print{#abertura{display:none!important}}`;
const traco = (p: Peca) =>
  p.linha
    ? `<path class="ab-traco" data-fica="1" visibility="hidden" d="${p.d}" fill="none" stroke="${p.cor}" stroke-width="${p.linha}" stroke-linejoin="round" stroke-linecap="${p.reta ? "butt" : "round"}" pathLength="1" stroke-dasharray="1 2" stroke-dashoffset="1.02"/>`
    : `<path class="ab-forma" d="${p.d}" fill="${p.cor}" fill-rule="evenodd" fill-opacity="0"/><path class="ab-traco" visibility="hidden" d="${p.d}" fill="none" stroke="${p.cor}" stroke-width="7" stroke-linejoin="round" pathLength="1" stroke-dasharray="1 2" stroke-dashoffset="1.02"/>`;
const pop = (p: Peca) =>
  `<g class="ab-pop" data-x="${p.x}" data-y="${p.y}" transform="scale(0)"><path d="${p.d}" ${p.linha ? `fill="none" stroke="${p.cor}" stroke-width="${p.linha}" stroke-linecap="${p.reta ? "butt" : "round"}" stroke-linejoin="round"` : `fill="${p.cor}" fill-rule="evenodd"`}/></g>`;
const foto = MARCA.imagem
  ? `<image class="ab-imagem" data-src="${MARCA.imagem.src}" x="${MARCA.imagem.x}" y="${MARCA.imagem.y}" width="${MARCA.imagem.l}" height="${MARCA.imagem.a}" opacity="0"/>`
  : "";
// na maioria das marcas o destaque fica na frente do traço; com `frente`, o traço cobre o destaque
const desenho = MARCA.frente
  ? [...MARCA.pop.map(pop), ...MARCA.tracos.map(traco)]
  : [...MARCA.tracos.map(traco), ...MARCA.pop.map(pop)];
const HTML = `<style>${CSS}</style><div id="abertura" aria-hidden="true" translate="no"><svg width="100%" height="100%"><defs><mask id="ab-mascara" maskUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%"><rect width="100%" height="100%" fill="#fff"/><circle class="ab-furo" r="0" fill="#000"/></mask></defs><g mask="url(#ab-mascara)"><rect width="100%" height="100%" fill="${MARCA.fundo}"/><svg x="50%" y="50%" width="1" height="1"><g class="ab-simbolo"><circle class="ab-pulso" cx="128" cy="128" r="90" fill="none" stroke="${MARCA.acento}" stroke-width="5" opacity="0"/>${desenho.join("")}${foto}<circle class="ab-ponta" r="8" fill="${MARCA.acento}" opacity="0"/></g><text class="ab-regua" font-size="46" opacity="0">${MARCA.nome.map((n) => n[0]).join("")}</text><g class="ab-nome"></g><text class="ab-frase" y="66" text-anchor="middle" font-size="15" fill="${MARCA.texto}" opacity="0">${MARCA.frase}</text></svg></g><circle class="ab-aro" r="0" fill="none" stroke="${MARCA.acento}" stroke-width="0"/></svg></div><script>(${motor.toString()})(${JSON.stringify(MARCA)})</script>`;

export default function Abertura() {
  // biome-ignore lint/security/noDangerouslySetInnerHtml: HTML montado aqui mesmo, só com constantes da marca
  return <div suppressHydrationWarning dangerouslySetInnerHTML={{ __html: HTML }} />;
}
