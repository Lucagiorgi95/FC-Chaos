import { beforeEach, describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { DashboardView } from "@/components/dashboard/dashboard-view";
import { selezionaCarrieraAttiva, statoIniziale, useChaosStore } from "@/store/useChaosStore";
import { creaRng, risolviImprevisto } from "@/lib/chaos-engine";

const st = () => useChaosStore.getState();
const attiva = () => selezionaCarrieraAttiva(st());
const riquadro = (nome: string) => within(screen.getByRole("region", { name: nome }));

function accetta(idx: number) {
  return st().accettaImprevisto(risolviImprevisto(st().imprevisti[idx], attiva().rosa, creaRng(idx + 1)));
}

beforeEach(() => {
  localStorage.clear();
  useChaosStore.setState(statoIniziale());
});

describe("DashboardView", () => {
  it("ha un riquadro per ogni pagina, con il rimando alla pagina", () => {
    render(<DashboardView />);
    expect(screen.getByRole("heading", { level: 1, name: "Dashboard" })).toBeInTheDocument();
    for (const [nome, href] of [
      ["Società", "/societa"],
      ["Regole", "/regole"],
      ["La Mia Rosa", "/rosa"],
      ["Storico & Vincoli", "/storico"],
      ["Generatore", "/generatore"],
      ["Imprevisti", "/imprevisti"],
    ]) {
      expect(riquadro(nome).getByRole("link")).toHaveAttribute("href", href);
    }
  });

  it("senza presidente invita al sorteggio", () => {
    render(<DashboardView />);
    const societa = riquadro("Società");
    expect(societa.getByText(/Nessun presidente in carica/)).toBeInTheDocument();
    expect(societa.getByRole("link", { name: /Sorteggia il presidente/ })).toHaveAttribute("href", "/societa");
  });

  it("riassume il presidente in carica: ritratto, vincoli, mandato e cambio", () => {
    st().impostaCampionato("Serie B");
    st().sorteggiaPresidente(() => 0);
    render(<DashboardView />);
    const societa = riquadro("Società");
    expect(societa.getByText("Rodolfo Taccagni")).toBeInTheDocument();
    expect(societa.getByText("Negativo")).toBeInTheDocument();
    expect(societa.getByRole("img", { name: "Ritratto di Rodolfo Taccagni" })).toBeInTheDocument();
    expect(societa.getByText("Solo prestiti.")).toBeInTheDocument();
    expect(societa.getByTestId("dashboard-mandato")).toHaveTextContent("0");
    expect(societa.getByTestId("dashboard-cambio")).toHaveTextContent(/Cambio bloccato\. Manca ancora 1 stagione/);
    // Il blocco del presidente vale anche nel riepilogo delle regole.
    expect(screen.getByTestId("dashboard-stipendio")).toHaveTextContent("8.000 € a settimana");
  });

  it("dopo la stagione minima segnala che il presidente si può cambiare", () => {
    st().impostaCampionato("Serie B");
    st().sorteggiaPresidente(() => 0);
    st().chiudiStagione({ posizione: 8, esito: "nessuno" });
    render(<DashboardView />);
    expect(screen.getByTestId("dashboard-cambio")).toHaveTextContent("Il presidente si può cambiare.");
  });

  it("riassume regole, rosa, vincoli e catalogo", () => {
    const v = accetta(0);
    render(<DashboardView />);

    const regole = riquadro("Regole");
    expect(regole.getByText("Serie A")).toBeInTheDocument();
    expect(regole.getByText("4–5")).toBeInTheDocument();
    expect(regole.getByText("Nessun limite")).toBeInTheDocument();

    const rosa = attiva().rosa;
    const dato = (r: ReturnType<typeof riquadro>, k: string) => r.getByText(k).nextElementSibling;
    expect(dato(riquadro("La Mia Rosa"), "Giocatori")).toHaveTextContent(String(rosa.length));
    expect(dato(riquadro("La Mia Rosa"), "Disponibili")).toHaveTextContent(String(rosa.filter((g) => g.disponibile).length));

    const storico = riquadro("Storico & Vincoli");
    expect(dato(storico, "In corso")).toHaveTextContent("1");
    expect(within(storico.getByRole("list", { name: "Vincoli in corso" })).getByText(v.titolo)).toBeInTheDocument();

    expect(riquadro("Generatore").getByText(v.titolo)).toBeInTheDocument();
    expect(dato(riquadro("Imprevisti"), "Nel catalogo")).toHaveTextContent(String(st().imprevisti.length));
  });
});
