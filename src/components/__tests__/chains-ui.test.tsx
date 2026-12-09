import { beforeEach, describe, expect, it } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { GeneratorView } from "@/components/generator/generator-view";
import { HistoryView } from "@/components/history/history-view";
import { EventFormDialog } from "@/components/events/event-form-dialog";
import { selezionaCarrieraAttiva, statoIniziale, useChaosStore } from "@/store/useChaosStore";
import type { Imprevisto, NuovoImprevisto } from "@/types";

const offerta: Imprevisto = {
  id: "offerta",
  titolo: "Offerta per il titolare",
  descrizione: "Un club offre {CIFRA_M} per {TITOLARE}.",
  categoria: "Calciomercato",
  gravita: "Media",
  seguito: { imprevistoId: "cessione", attivazione: "accettazione", probabilita: 100 },
};
const cessione: Imprevisto = {
  id: "cessione",
  titolo: "Chiede la cessione",
  descrizione: "{GIOCATORE} vuole andare via.",
  categoria: "Calciomercato",
  gravita: "Catastrofica",
  soloSeguito: true,
};

const st = () => useChaosStore.getState();
const attiva = () => selezionaCarrieraAttiva(st());

beforeEach(() => {
  localStorage.clear();
  useChaosStore.setState({ ...statoIniziale(), imprevisti: [offerta, cessione] });
});

describe("Generatore con catene", () => {
  it("accetta → conseguenza in coda → rivelata con lo stesso giocatore → accettata", async () => {
    const user = userEvent.setup();
    render(<GeneratorView durataRollMs={10} />);

    await user.click(screen.getByRole("button", { name: /genera imprevisto/i }));
    const card = await screen.findByRole("article", {}, { timeout: 2000 });
    const titolare = card.querySelector('mark[data-tag="TITOLARE"]')?.textContent;
    await user.click(screen.getByRole("button", { name: /accetta imprevisto/i }));

    const coda = await screen.findByRole("region", { name: "Conseguenze in arrivo" });
    expect(within(coda).getByText("Chiede la cessione")).toBeInTheDocument();
    expect(within(coda).getByText("Conseguenza di «Offerta per il titolare»")).toBeInTheDocument();

    await user.click(within(coda).getByRole("button", { name: "Rivela" }));
    const card2 = await screen.findByRole("article");
    expect(card2).toHaveTextContent("Chiede la cessione");
    expect(card2).toHaveTextContent("Conseguenza di «Offerta per il titolare»");
    expect(card2.querySelector('mark[data-tag="GIOCATORE"]')?.textContent).toBe(titolare);

    await user.click(screen.getByRole("button", { name: /accetta imprevisto/i }));
    expect(attiva().inArrivo).toEqual([]);
    expect(attiva().storico[0]).toMatchObject({ titolo: "Chiede la cessione", conseguenzaDi: offerta.titolo });
    await waitFor(() => expect(screen.queryByRole("region", { name: "Conseguenze in arrivo" })).toBeNull());
  });

  it("scartare una conseguenza la toglie dalla coda; cambiare filtro no", async () => {
    const user = userEvent.setup();
    render(<GeneratorView durataRollMs={10} />);
    await user.click(screen.getByRole("button", { name: /genera imprevisto/i }));
    await screen.findByRole("article", {}, { timeout: 2000 });
    await user.click(screen.getByRole("button", { name: /accetta imprevisto/i }));

    await user.click(await screen.findByRole("button", { name: "Rivela" }));
    await user.click(screen.getByRole("radio", { name: "Pre-Partita" }));
    expect(attiva().inArrivo).toHaveLength(1);

    await user.click(await screen.findByRole("button", { name: "Rivela" }));
    await user.click(screen.getByRole("button", { name: /scarta/i }));
    expect(attiva().inArrivo).toEqual([]);
  });
});

describe("Storico con catene", () => {
  it("completare un vincolo può sbloccare il seguito", async () => {
    useChaosStore.setState({
      imprevisti: [{ ...offerta, seguito: { ...offerta.seguito!, attivazione: "completamento" } }, cessione],
    });
    const { risolviImprevisto } = await import("@/lib/chaos-engine");
    const v = st().accettaImprevisto(risolviImprevisto(st().imprevisti[0], attiva().rosa));
    expect(attiva().inArrivo).toEqual([]);

    const user = userEvent.setup();
    render(<HistoryView />);
    await user.click(screen.getByRole("checkbox", { name: `Segna «${v.titolo}» come completato` }));
    expect(attiva().inArrivo).toHaveLength(1);
  });
});

describe("Form imprevisto: catena", () => {
  it("imposta seguito, attivazione, probabilità e 'solo seguito'", async () => {
    const user = userEvent.setup();
    let salvato: NuovoImprevisto | null = null;
    render(
      <EventFormDialog open onOpenChange={() => {}} catalogo={[offerta, cessione]} onSalva={(d) => (salvato = d)} />,
    );
    await user.type(screen.getByLabelText("Titolo"), "Rinnovo rifiutato");
    await user.type(screen.getByLabelText("Descrizione"), "Il giocatore rifiuta il rinnovo");
    await user.selectOptions(screen.getByLabelText("Seguito"), "cessione");
    await user.click(screen.getByRole("radio", { name: "Accettato" }));
    await user.clear(screen.getByLabelText("Probabilità %"));
    await user.type(screen.getByLabelText("Probabilità %"), "40");
    await user.click(screen.getByRole("switch", { name: "Solo come seguito" }));
    await user.click(screen.getByRole("button", { name: "Crea imprevisto" }));

    expect(salvato).toMatchObject({
      seguito: { imprevistoId: "cessione", attivazione: "accettazione", probabilita: 40 },
      soloSeguito: true,
    });
  });

  it("non propone l'imprevisto stesso come seguito e blocca probabilità non valide", async () => {
    const user = userEvent.setup();
    render(<EventFormDialog open onOpenChange={() => {}} imprevisto={offerta} catalogo={[offerta, cessione]} onSalva={() => {}} />);
    const opzioni = within(screen.getByLabelText("Seguito")).getAllByRole("option").map((o) => o.textContent);
    expect(opzioni).toEqual(["Nessuno", "Chiede la cessione (Catastrofica)"]);
    await user.clear(screen.getByLabelText("Probabilità %"));
    await user.type(screen.getByLabelText("Probabilità %"), "0");
    expect(screen.getByRole("button", { name: "Salva modifiche" })).toBeDisabled();
  });
});
