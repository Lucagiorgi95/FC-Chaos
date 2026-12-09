import { beforeEach, describe, expect, it } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HistoryView } from "@/components/history/history-view";
import { selezionaCarrieraAttiva, statoIniziale, useChaosStore } from "@/store/useChaosStore";
import { creaRng, risolviImprevisto } from "@/lib/chaos-engine";

const st = () => useChaosStore.getState();
const attiva = () => selezionaCarrieraAttiva(st());

function accetta(idx: number) {
  return st().accettaImprevisto(risolviImprevisto(st().imprevisti[idx], attiva().rosa, creaRng(idx + 1)));
}

beforeEach(() => {
  localStorage.clear();
  useChaosStore.setState(statoIniziale());
});

describe("HistoryView", () => {
  it("mostra lo stato vuoto senza vincoli", () => {
    render(<HistoryView />);
    expect(screen.getByText("Nessun vincolo attivo")).toBeInTheDocument();
  });

  it("elenca i vincoli in corso con il testo risolto", () => {
    const v = accetta(0);
    render(<HistoryView />);
    expect(screen.getByRole("heading", { name: v.titolo })).toBeInTheDocument();
    expect(screen.getByText(v.testo)).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "In corso (1)" })).toBeChecked();
  });

  it("alterna Completato / In Corso e filtra di conseguenza", async () => {
    const user = userEvent.setup();
    const v = accetta(0);
    accetta(1);
    render(<HistoryView />);

    await user.click(screen.getByRole("checkbox", { name: `Segna «${v.titolo}» come completato` }));
    expect(attiva().storico.find((x) => x.id === v.id)?.stato).toBe("Completato");
    await waitFor(() => expect(screen.queryByRole("heading", { name: v.titolo })).toBeNull());

    await user.click(screen.getByRole("radio", { name: "Completati (1)" }));
    expect(screen.getByRole("heading", { name: v.titolo })).toBeInTheDocument();

    await user.click(screen.getByRole("checkbox", { name: `Segna «${v.titolo}» come in corso` }));
    expect(attiva().storico.find((x) => x.id === v.id)?.stato).toBe("In Corso");
  });

  it("elimina una voce dopo conferma", async () => {
    const user = userEvent.setup();
    const v = accetta(0);
    render(<HistoryView />);
    await user.click(screen.getByRole("button", { name: `Elimina «${v.titolo}» dallo storico` }));
    await user.click(await screen.findByRole("button", { name: "Elimina" }));
    expect(attiva().storico).toHaveLength(0);
  });

  it("mostra solo lo storico della carriera attiva", () => {
    accetta(0);
    st().creaCarriera("Nuova");
    render(<HistoryView />);
    expect(screen.getByText("Nessun vincolo attivo")).toBeInTheDocument();
  });
});
