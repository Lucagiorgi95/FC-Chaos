import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SocietaView } from "@/components/societa/societa-view";
import { RulesView } from "@/components/rules/rules-view";
import { selezionaCarrieraAttiva, statoIniziale, useChaosStore } from "@/store/useChaosStore";

const st = () => useChaosStore.getState();
const attiva = () => selezionaCarrieraAttiva(st());
const carte = () => screen.getAllByRole("article");
const bottoneSorteggio = () => screen.getByRole("button", { name: /sorteggia|cambia presidente/i });

/** Fissa l'esito di Math.random usato dal sorteggio. */
const random = (v: number) => vi.spyOn(Math, "random").mockReturnValue(v);

async function chiudiStagione(user: ReturnType<typeof userEvent.setup>, posizione: string, esito?: RegExp) {
  await user.click(screen.getByRole("button", { name: "Chiudi stagione" }));
  const dialog = await screen.findByRole("dialog");
  await user.type(within(dialog).getByLabelText(/posizione finale/i), posizione);
  if (esito) await user.click(within(dialog).getByRole("radio", { name: esito }));
  await user.click(within(dialog).getByRole("button", { name: "Chiudi stagione" }));
}

beforeEach(() => {
  localStorage.clear();
  useChaosStore.setState(statoIniziale());
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("SocietaView", () => {
  it("prima del sorteggio mostra 3 carte coperte del campionato della carriera", () => {
    render(<SocietaView />);
    expect(screen.getByRole("heading", { level: 1, name: "Società" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Serie A" })).toBeChecked();
    expect(carte()).toHaveLength(3);
    for (const c of carte()) expect(c).toHaveAccessibleName("Carta coperta");
    expect(screen.getByText(/Nessun presidente in carica/)).toBeInTheDocument();
    expect(bottoneSorteggio()).toHaveTextContent("Sorteggia il presidente");
    expect(bottoneSorteggio()).toBeEnabled();
    expect(screen.getByText("Tre carte, una possibilità su tre ciascuna.")).toBeInTheDocument();
  });

  it("il sorteggio gira una carta: diventa il presidente attivo, le altre restano attenuate", async () => {
    const user = userEvent.setup();
    random(0);
    render(<SocietaView />);
    await user.click(bottoneSorteggio());

    expect(attiva().societa?.active_president_id).toBe("A-neg-01");
    const attivo = screen.getByRole("article", { name: "Presidente Ottavio Spilorci" });
    expect(attivo).toHaveAttribute("data-stato", "attiva");
    expect(carte().filter((c) => c.dataset.stato === "attenuata")).toHaveLength(2);

    const scheda = within(attivo);
    expect(scheda.getByText("Negativo")).toBeInTheDocument();
    expect(scheda.getByText("In carica")).toBeInTheDocument();
    const ritratto = scheda.getByRole("img", { name: "Ritratto di Ottavio Spilorci" });
    expect(ritratto.tagName).toBe("IMG");
    expect(ritratto.getAttribute("src")).toContain("/presidenti/A-neg-01.jpg");
    expect(scheda.getByText(/71 anni · Italia/)).toBeInTheDocument();
    expect(scheda.getByText("Il calcio è passione. La passione non si paga.")).toBeInTheDocument();
    expect(scheda.getByText("Solo prestiti.")).toBeInTheDocument();
    expect(scheda.getByText("Stipendi bloccati.")).toBeInTheDocument();
    expect(scheda.getByText(/^Per cambiarmi:/)).toBeInTheDocument();
  });

  it("se il ritratto non si carica la carta mostra le iniziali", async () => {
    const user = userEvent.setup();
    random(0);
    render(<SocietaView />);
    await user.click(bottoneSorteggio());
    const scheda = within(screen.getByRole("article", { name: "Presidente Ottavio Spilorci" }));
    fireEvent.error(scheda.getByRole("img", { name: "Ritratto di Ottavio Spilorci" }));
    const iniziali = scheda.getByRole("img", { name: "Ritratto di Ottavio Spilorci" });
    expect(iniziali.tagName).toBe("SPAN");
    expect(iniziali).toHaveTextContent("OS");
  });

  it("il re-roll resta bloccato e mostra il motivo finché le condizioni non sono rispettate", async () => {
    const user = userEvent.setup();
    random(0);
    render(<SocietaView />);
    await user.click(bottoneSorteggio());

    expect(bottoneSorteggio()).toHaveTextContent("Cambia presidente");
    expect(bottoneSorteggio()).toBeDisabled();
    const stato = screen.getByRole("status");
    expect(stato).toHaveTextContent("Sorteggio bloccato");
    expect(stato).toHaveTextContent("Manca ancora 1 stagione di mandato (0 su 1).");

    await chiudiStagione(user, "6");
    expect(screen.getByTestId("stagioni-mandato")).toHaveTextContent("1");
    expect(bottoneSorteggio()).toBeEnabled();
    expect(screen.getByText("Ottavio Spilorci è escluso: una possibilità su due tra gli altri.")).toBeInTheDocument();

    await user.click(bottoneSorteggio());
    expect(attiva().societa?.active_president_id).toBe("A-neu-01");
    expect(screen.getByRole("article", { name: "Presidente Giuliana Ferretti" })).toHaveAttribute("data-stato", "attiva");
  });

  it("senza presidente il campionato è a scelta libera e il sorteggio usa quello scelto", async () => {
    const user = userEvent.setup();
    random(0);
    render(<SocietaView />);
    await user.click(screen.getByRole("radio", { name: "Serie D" }));
    expect(attiva().campionato).toBe("Serie D");
    expect(screen.queryByText(/Anteprima/)).toBeNull();
    expect(bottoneSorteggio()).toBeEnabled();
    await user.click(bottoneSorteggio());
    expect(attiva().societa).toMatchObject({ active_president_id: "D-neg-01", league: "D" });
  });

  it("con un presidente in carica le altre leghe sono solo un'anteprima, con il sorteggio disattivato", async () => {
    const user = userEvent.setup();
    st().sorteggiaPresidente(() => 0);
    render(<SocietaView />);
    await user.click(screen.getByRole("radio", { name: "Serie C" }));
    expect(screen.getByText(/Anteprima della Serie C/)).toBeInTheDocument();
    expect(attiva().campionato ?? "Serie A").toBe("Serie A");
    expect(bottoneSorteggio()).toBeDisabled();
    expect(carte()).toHaveLength(3);
  });

  it("dopo una promozione si sorteggia tra le 3 carte della nuova lega", async () => {
    const user = userEvent.setup();
    st().impostaCampionato("Serie B");
    random(0);
    render(<SocietaView />);
    await user.click(bottoneSorteggio());
    expect(attiva().societa?.active_president_id).toBe("B-neg-01");

    await chiudiStagione(user, "2", /promozione/i);
    expect(attiva().campionato).toBe("Serie A");
    expect(screen.getByRole("radio", { name: "Serie A" })).toBeChecked();
    for (const c of carte()) expect(c).toHaveAccessibleName("Carta coperta");
    expect(bottoneSorteggio()).toHaveTextContent("Sorteggia in Serie A");
    expect(bottoneSorteggio()).toBeEnabled();
    expect(screen.getByText(/è stato sorteggiato in Serie B, ma la squadra ora gioca in/)).toBeInTheDocument();
  });

  it("dalla Serie A il dialog non offre la promozione", async () => {
    const user = userEvent.setup();
    render(<SocietaView />);
    await user.click(screen.getByRole("button", { name: "Chiudi stagione" }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).queryByRole("radio", { name: /promozione/i })).toBeNull();
    expect(within(dialog).getByRole("radio", { name: /retrocessione/i })).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Chiudi stagione" })).toBeDisabled();
  });
});

describe("Regole con il presidente in carica", () => {
  it("lo stipendio massimo è quello bloccato dal presidente", () => {
    st().impostaCampionato("Serie B");
    st().sorteggiaPresidente(() => 0);
    render(<RulesView />);
    expect(screen.getByTestId("stipendio-max")).toHaveTextContent("8.000 € a settimana");
    expect(screen.getByText(/Rodolfo Taccagni blocca gli stipendi/)).toBeInTheDocument();
    // I vincoli del presidente stanno nella Società e nella Dashboard, non nelle Regole.
    expect(screen.queryByRole("region", { name: "Presidente" })).toBeNull();
    expect(screen.queryByText("Solo prestiti.")).toBeNull();
  });

  it("senza presidente valgono le regole di lega", () => {
    st().impostaCampionato("Serie B");
    render(<RulesView />);
    expect(screen.getByTestId("stipendio-max")).toHaveTextContent("15.000 € a settimana");
    expect(screen.queryByRole("region", { name: "Presidente" })).toBeNull();
  });

  it("quando il blocco decade torna il tetto di lega", () => {
    st().impostaCampionato("Serie B");
    st().sorteggiaPresidente(() => 0);
    st().chiudiStagione({ posizione: 8, esito: "nessuno" });
    st().sorteggiaPresidente(() => 0.99);
    render(<RulesView />);
    expect(screen.getByTestId("stipendio-max")).toHaveTextContent("15.000 € a settimana");
  });
});
