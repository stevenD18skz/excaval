import { abrir, archivoDeSesion, expect, hayCredenciales, motivoSinCredenciales, test, tocar } from "./apoyo";

test.use({ storageState: hayCredenciales("OWNER") ? archivoDeSesion("OWNER") : undefined });
test.skip(!hayCredenciales("OWNER"), motivoSinCredenciales("OWNER"));

/** "+ $ 1.234" o "− $ 1.234" → número con signo. */
function valor(texto: string): number {
  const cifra = /([+−-]?)\s*\$\s*([\d.]+)/.exec(texto);
  if (!cifra) throw new Error(`No hay un valor en: ${texto.slice(0, 200)}`);
  return Number(cifra[2].replace(/\./g, "")) * (/[−-]/.test(cifra[1]) ? -1 : 1);
}

// D-036: =SUMA() de la columna de valor da el balance del mes. Lo deshecho no puede salir en el archivo.
test("el Excel del mes suma lo mismo que la pantalla", async ({ page }) => {
  await abrir(page, "/resumen");
  const mes = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota", year: "numeric", month: "2-digit" }).format(new Date());
  // El primer valor de la pantalla es el balance del mes.
  const enPantalla = valor(await page.locator("main").innerText());

  const archivo = await page.request.get(`/api/exportar?mes=${mes}&tipo=csv`);
  expect(archivo.status()).toBe(200);
  const filas = (await archivo.text()).trim().split("\r\n").slice(1);
  // El valor es la décima columna; ningún texto de esas columnas lleva ";" sin comillas.
  const suma = filas.reduce((total, fila) => total + Number(fila.match(/("(?:[^"]|"")*"|[^;]*)(?:;|$)/g)![9].replace(";", "")), 0);
  expect(suma).toBe(enPantalla);
});

// D-054: si se cae la señal y se vuelve a tocar "Guardar", va el mismo id y la base no lo anota dos veces.
test("guardar otra vez lo mismo repite el id del envío", async ({ page }) => {
  const envios: string[] = [];
  page.on("request", (r) => {
    if (r.method() === "POST" && r.headers()["next-action"] && r.postData()?.includes("Prueba de reintento")) envios.push(r.postData()!);
  });
  const id = (envio: string) => envio.match(/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[0-9a-f]{4}-[0-9a-f]{12}/)?.[0];

  await abrir(page, "/dashboard");
  await tocar(page, /Anotar/);
  await tocar(page, /^Gasto/);
  await page.getByRole("textbox", { name: "¿Cuánto pagaste?" }).fill("1000");
  await tocar(page, /^Otro/);
  await page.getByRole("textbox", { name: /¿Qué compraste o pagaste\?/ }).fill("Prueba de reintento");
  for (const veces of [1, 2]) {
    await tocar(page, /^Guardar/);
    await expect.poll(() => envios.length).toBe(veces);
    // En el celular el aviso tapa "Guardar": se tiene que poder cerrar.
    await page.getByRole("button", { name: "Cerrar aviso" }).click();
  }
  await page.getByRole("textbox", { name: "¿Cuánto pagaste?" }).fill("2000");
  await tocar(page, /^Guardar/);
  await expect.poll(() => envios.length).toBe(3);

  expect(id(envios[0])).toBeTruthy();
  expect(id(envios[1])).toBe(id(envios[0]));
  expect(id(envios[2])).not.toBe(id(envios[0]));
});
