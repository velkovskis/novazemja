import { expect, test } from "bun:test";
import { Window } from "happy-dom";
import { renderToStaticMarkup } from "react-dom/server";
import { hexes, ports } from "../../rules/board";
import { Board } from "./Board";

const numbers = { Пелагонија: 6, Саса: 11, Кожув: 2 };
const parser = new new Window().DOMParser();
const render = (props: Partial<Parameters<typeof Board>[0]> = {}) =>
  parser.parseFromString(
    `<body>${renderToStaticMarkup(<Board numbers={numbers} storm="Охридско Езеро" onHexTap={() => {}} {...props} />)}</body>`,
    "text/html",
  );

test("every Поле is a button named after its place", () => {
  const doc = render();
  const labels = [...doc.querySelectorAll("[role=button][data-hex]")].map((el) => el.getAttribute("aria-label"));
  expect(labels).toHaveLength(21);
  for (const hex of hexes) expect(labels.some((label) => label?.startsWith(hex.name))).toBe(true);
});

test("a Поле shows its number token", () => {
  const pelagonija = render().querySelector('[data-hex="Пелагонија"]')!;
  expect(pelagonija.textContent).toContain("Пелагонија");
  expect(pelagonija.querySelector("[data-token]")?.textContent).toBe("6");
  expect(pelagonija.getAttribute("aria-label")).toBe("Пелагонија, пченица, 6");
});

test("each Премин shows its name and rate", () => {
  const text = render().querySelector("[data-ports]")!.textContent!;
  for (const port of ports) expect(text).toContain(port.name);
  expect(text).toContain("2:1 мермер");
  expect(text).toContain("3:1");
});

test("the Невреме sits on its Поле", () => {
  const doc = render({ storm: "Саса" });
  expect(doc.querySelector('[data-hex="Саса"] [data-storm]')).not.toBeNull();
  expect(doc.querySelectorAll("[data-storm]")).toHaveLength(1);
  expect(doc.querySelector('[data-hex="Саса"]')!.getAttribute("aria-label")).toBe("Саса, руда, 11, Невреме");
});

test("the selected Поле is marked pressed", () => {
  const doc = render({ selected: "Кожув" });
  expect(doc.querySelector('[data-hex="Кожув"]')!.getAttribute("aria-pressed")).toBe("true");
  expect(doc.querySelector('[data-hex="Саса"]')!.getAttribute("aria-pressed")).toBe("false");
});

test("corners and edges are tappable only where asked", () => {
  expect(render().querySelectorAll("[data-corner], [data-edge]")).toHaveLength(0);
  const doc = render({ corners: { at: ["1,1", "2,0"], onTap: () => {} }, edges: { at: ["1,1|2,0"], onTap: () => {} } });
  expect([...doc.querySelectorAll("[data-corner]")].map((el) => el.getAttribute("data-corner"))).toEqual(["1,1", "2,0"]);
  expect(doc.querySelectorAll("[data-edge]")).toHaveLength(1);
});
