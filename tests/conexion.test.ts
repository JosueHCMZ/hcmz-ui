import { describe, expect, test } from "bun:test";
import { esFalloDeRed } from "../src/navegador/sin-conexion";

describe("esFalloDeRed", () => {
  test("cortes de red de cada navegador", () => {
    for (const m of ["Failed to fetch", "NetworkError when attempting to fetch resource.", "Load failed", "network error"]) expect(esFalloDeRed(new TypeError(m))).toBe(true);
    expect(esFalloDeRed(new Error("Connection closed."))).toBe(true);
  });
  test("lo que NO es un corte sigue su camino", () => {
    for (const e of [new TypeError("Failed to fetch dynamically imported module: x.js"), new TypeError("Cannot read properties of undefined"), new Error("Failed to fetch"), new Error("NEXT_REDIRECT"), "Failed to fetch", null]) expect(esFalloDeRed(e)).toBe(false);
  });
});
