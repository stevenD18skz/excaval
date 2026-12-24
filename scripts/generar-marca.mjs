/**
 * Dibuja la imagen para compartir (WhatsApp, Facebook, X) y el ícono de la pestaña con la marca:
 *   node scripts/generar-marca.mjs
 * Usa el Chrome instalado, como las pruebas. Se corre solo si cambia la marca o la foto.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const foto = readFileSync("public/Maquinas/maquina_1.jpeg").toString("base64");
const fuente = `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow:wght@500&family=Barlow+Condensed:wght@700&display=block">`;
const navegador = await chromium.launch({ channel: "chrome" });

async function dibujar(html, width, height, opciones) {
  const page = await navegador.newPage({ viewport: { width, height } });
  await page.setContent(fuente + html, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  if (!(await page.evaluate(() => document.fonts.check("700 20px 'Barlow Condensed'")))) throw new Error("No cargó la letra de la marca");
  const imagen = await page.screenshot(opciones);
  await page.close();
  return imagen;
}

// JPEG y no PNG: WhatsApp no muestra la vista previa si la imagen pesa mucho.
writeFileSync(
  "src/app/opengraph-image.jpg",
  await dibujar(
    `<style>
      body { margin: 0; width: 1200px; height: 630px; background: #141414; color: #fff; position: relative; overflow: hidden; }
      .foto { position: absolute; inset: 0 0 24px 640px; background: url(data:image/jpeg;base64,${foto}) 35% center / cover; }
      .cinta { position: absolute; inset: auto 0 0 0; height: 24px; background: repeating-linear-gradient(-45deg, #ffc20a 0 20px, #141414 20px 40px); }
      .texto { position: absolute; inset: 60px 580px 76px 64px; display: flex; flex-direction: column; font: 700 88px/1 "Barlow Condensed"; }
      .marca { color: #ffc20a; font-size: 48px; letter-spacing: .12em; }
      .lema { margin: auto 0 24px; text-wrap: balance; }
      .lugar { white-space: nowrap; font: 500 27px/1.3 Barlow; color: #d6d6d0; }
    </style>
    <div class="foto"></div><div class="cinta"></div>
    <div class="texto"><div class="marca">EXCAVAL</div><div class="lema">Maquinaria pesada al servicio de tu obra</div><div class="lugar">Alquiler en Rionegro y el oriente antioqueño</div></div>`,
    1200,
    630,
    { type: "jpeg", quality: 82 },
  ),
);

// A 16 px la cinta del ícono grande es una mancha: aquí van solo las letras.
const lados = [16, 32, 48];
const pngs = [];
for (const lado of lados) {
  pngs.push(
    await dibujar(
      `<body style="margin:0;width:${lado}px;height:${lado}px;background:transparent"><div style="width:100%;height:100%;border-radius:${lado / 8}px;background:#ffc20a;color:#141414;display:flex;align-items:center;justify-content:center;font:700 ${lado * 0.94}px/1 'Barlow Condensed'">EX</div>`,
      lado,
      lado,
      // Next exige PNG con transparencia dentro del .ico.
      { type: "png", omitBackground: true },
    ),
  );
}
const cabecera = Buffer.alloc(6 + 16 * lados.length);
cabecera.writeUInt16LE(1, 2);
cabecera.writeUInt16LE(lados.length, 4);
let inicio = cabecera.length;
lados.forEach((lado, i) => {
  const fila = 6 + 16 * i;
  cabecera.writeUInt8(lado, fila);
  cabecera.writeUInt8(lado, fila + 1);
  cabecera.writeUInt16LE(1, fila + 4);
  cabecera.writeUInt16LE(32, fila + 6);
  cabecera.writeUInt32LE(pngs[i].length, fila + 8);
  cabecera.writeUInt32LE(inicio, fila + 12);
  inicio += pngs[i].length;
});
writeFileSync("src/app/favicon.ico", Buffer.concat([cabecera, ...pngs]));
await navegador.close();
