export interface Service {
  code: string; // placa corta, estilo plate
  title: string;
  body: string;
}

export const COMPANY_PROFILE = {
  legalName: "Excaval Rionegro",
  tagline: "Maquinaria pesada al servicio de tu obra",
  phone: "314 552 8890",
  whatsapp: "573145528890",
  email: "contacto@excaval.co",
  address: "Vía Rionegro–La Ceja, Antioquia",
};

export const SERVICES: Service[] = [
  {
    code: "ALQ",
    title: "Alquiler por horas o por obra",
    body: "Excavadoras, retroexcavadoras, volquetas, rodillos, cargadores y motoniveladoras, con o sin operario, por el tiempo que dure tu proyecto.",
  },
  {
    code: "OPE",
    title: "Operarios certificados",
    body: "Cada máquina puede salir con su propio operario, con experiencia comprobada en obra vial y urbanización.",
  },
  {
    code: "MNT",
    title: "Mantenimiento incluido",
    body: "La flota se mantiene por nuestra cuenta: el cliente solo se preocupa por avanzar la obra.",
  },
  {
    code: "COT",
    title: "Cotización a la medida",
    body: "Presupuesto según horas estimadas, tipo de máquina y proyecto, con respuesta el mismo día.",
  },
];
