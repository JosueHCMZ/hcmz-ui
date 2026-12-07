// bun test tests — URL del botón «Preguntale a Claude» (Shell → prop `claude`).
import { describe, expect, test } from "bun:test";
import { urlClaude } from "../src/shell/BotonClaude";

describe("urlClaude", () => {
  test("solo el módulo", () => {
    expect(urlClaude({ modulo: "monitor" })).toBe("https://portal.hcmz.online/?claude=monitor");
  });
  test("con sección (codificada)", () => {
    expect(urlClaude({ modulo: "monitor", seccion: "Respaldos de hoy" })).toBe("https://portal.hcmz.online/?claude=monitor&seccion=Respaldos%20de%20hoy");
    expect(urlClaude({ modulo: "monitor", seccion: "  " })).toBe("https://portal.hcmz.online/?claude=monitor");
  });
  test("portal propio", () => {
    expect(urlClaude({ modulo: "medicos" }, "http://localhost:3000")).toBe("http://localhost:3000/?claude=medicos");
  });
  test("WhatsApp y vacío no muestran el botón", () => {
    expect(urlClaude({ modulo: "whatsapp" })).toBeNull();
    expect(urlClaude({ modulo: "WhatsApp-bandeja" })).toBeNull();
    expect(urlClaude({ modulo: "" })).toBeNull();
  });
});
