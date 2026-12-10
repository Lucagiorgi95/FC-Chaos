import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { BulkImportDialog } from "@/components/roster/bulk-import-dialog";
import { EventFormDialog, inserisciAlCursore } from "@/components/events/event-form-dialog";
import { RosterView } from "@/components/roster/roster-view";
import { EventsView } from "@/components/events/events-view";
import { selezionaCarrieraAttiva, statoIniziale, useChaosStore } from "@/store/useChaosStore";

beforeEach(() => {
  localStorage.clear();
  useChaosStore.setState(statoIniziale());
});

describe("inserisciAlCursore", () => {
  it("aggiunge spazi solo dove servono", () => {
    expect(inserisciAlCursore("Fuori per", "{PARTITE}", 9, 9)).toEqual({ testo: "Fuori per {PARTITE}", cursore: 19 });
    expect(inserisciAlCursore(" salta.", "{GIOCATORE}", 0, 0).testo).toBe("{GIOCATORE} salta.");
    expect(inserisciAlCursore("ab", "{X}", 1, 1).testo).toBe("a {X} b");
  });
  it("sostituisce la selezione", () => {
    expect(inserisciAlCursore("Multa NOME.", "{CIFRA_M}", 6, 10).testo).toBe("Multa {CIFRA_M}.");
  });
});

describe("BulkImportDialog", () => {
  it("mostra il conteggio dei validi e gli errori per riga, e importa solo i validi", () => {
    const onImporta = vi.fn();
    render(<BulkImportDialog open onOpenChange={() => {}} onImporta={onImporta} />);
    fireEvent.change(screen.getByLabelText("Elenco giocatori"), {
      target: { value: "Mario Rossi, CEN, 24, 78\nRiga rotta\nLuca Bianchi, XXX, 20, 70\nAnna Verdi, ATT, 19, 74" },
    });
    expect(screen.getByText("2 giocatori validi")).toBeInTheDocument();
    expect(screen.getByText("2 righe con errori (verranno ignorate)")).toBeInTheDocument();
    expect(screen.getByText("Riga 2:")).toBeInTheDocument();
    expect(screen.getByText(/Ruolo «XXX» non valido/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Importa 2" }));
    expect(onImporta).toHaveBeenCalledWith([
      { nome: "Mario Rossi", ruolo: "CEN", eta: 24, overall: 78 },
      { nome: "Anna Verdi", ruolo: "ATT", eta: 19, overall: 74 },
    ]);
  });

  it("disabilita l'importazione se non c'è nulla di valido", () => {
    render(<BulkImportDialog open onOpenChange={() => {}} onImporta={() => {}} />);
    fireEvent.change(screen.getByLabelText("Elenco giocatori"), { target: { value: "boh" } });
    expect(screen.getByRole("button", { name: /^Importa/ })).toBeDisabled();
  });
});

describe("EventFormDialog", () => {
  it("inserisce i tag con i pulsanti rapidi e salva l'imprevisto", async () => {
    const user = userEvent.setup();
    const onSalva = vi.fn();
    render(<EventFormDialog open onOpenChange={() => {}} onSalva={onSalva} />);

    await user.type(screen.getByLabelText("Titolo"), "Rissa");
    const area = screen.getByLabelText("Descrizione");
    await user.type(area, "Squalifica per");
    await user.click(screen.getByRole("button", { name: "+ {GIOCATORE}" }));
    expect(area).toHaveValue("Squalifica per {GIOCATORE}");

    await user.click(screen.getByRole("radio", { name: "Catastrofica" }));
    await user.click(screen.getByRole("radio", { name: "Calciomercato" }));
    await user.click(screen.getByRole("button", { name: "Crea imprevisto" }));

    expect(onSalva).toHaveBeenCalledWith({
      titolo: "Rissa",
      descrizione: "Squalifica per {GIOCATORE}",
      categoria: "Calciomercato",
      gravita: "Catastrofica",
    });
  });

  it("non offre alcun campo per forzare probabilità diverse dai pesi di gravità", () => {
    render(<EventFormDialog open onOpenChange={() => {}} onSalva={() => {}} />);
    expect(screen.getByText(/Bassa 65% · Media 27% · Catastrofica 8%/)).toBeInTheDocument();
  });
});

describe("RosterView", () => {
  it("mostra la rosa della carriera attiva e alterna la disponibilità", async () => {
    const user = userEvent.setup();
    render(<RosterView />);
    const rosa = selezionaCarrieraAttiva(useChaosStore.getState()).rosa;
    expect(screen.getByText(rosa[0].nome)).toBeInTheDocument();

    await user.click(screen.getByRole("switch", { name: `${rosa[0].nome} disponibile` }));
    expect(selezionaCarrieraAttiva(useChaosStore.getState()).rosa[0].disponibile).toBe(false);
  });

  it("filtra per ruolo", async () => {
    const user = userEvent.setup();
    render(<RosterView />);
    await user.click(screen.getByRole("radio", { name: "POR" }));
    const lista = within(screen.getByRole("list", { name: "Giocatori" })).getAllByRole("listitem");
    for (const li of lista) expect(within(li).getByText("POR")).toBeInTheDocument();
  });

  it("mostra lo stato vuoto per una carriera nuova", () => {
    useChaosStore.getState().creaCarriera("Vuota");
    render(<RosterView />);
    expect(screen.getByText("Rosa vuota")).toBeInTheDocument();
  });
});

describe("EventsView", () => {
  it("elenca i 12 imprevisti di esempio e filtra per categoria", async () => {
    const user = userEvent.setup();
    render(<EventsView />);
    expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(12);
    await user.click(screen.getByRole("radio", { name: "Mercato" }));
    expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(3);
  });
});
