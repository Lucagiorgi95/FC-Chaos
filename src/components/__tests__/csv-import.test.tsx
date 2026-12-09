import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CsvImportDialog } from "@/components/events/csv-import-dialog";
import { EventsView } from "@/components/events/events-view";
import { statoIniziale, useChaosStore } from "@/store/useChaosStore";
import { IMPREVISTI_DEFAULT } from "@/lib/seed";

const CSV = [
  "titolo;descrizione;categoria;gravita",
  "Rissa;{GIOCATORE} squalificato per {PARTITE} partite;Spogliatoio;Media",
  "Riga rotta;manca;Mercato;",
  `${IMPREVISTI_DEFAULT[0].titolo};${IMPREVISTI_DEFAULT[0].descrizione};Calciomercato;Bassa`,
].join("\n");

const fileCsv = (testo: string, nome = "imprevisti.csv") => new File([testo], nome, { type: "text/csv" });

beforeEach(() => {
  localStorage.clear();
  useChaosStore.setState(statoIniziale());
});

describe("CsvImportDialog", () => {
  it("mostra anteprima, errori e duplicati e importa solo i validi", async () => {
    const user = userEvent.setup();
    const onImporta = vi.fn();
    render(<CsvImportDialog open onOpenChange={() => {}} esistenti={IMPREVISTI_DEFAULT} onImporta={onImporta} />);

    await user.upload(screen.getByLabelText("File CSV degli imprevisti"), fileCsv(CSV));

    expect(await screen.findByText("1 imprevisto da importare")).toBeInTheDocument();
    expect(screen.getByText("1 già presenti nel catalogo, verranno saltati.")).toBeInTheDocument();
    expect(screen.getByText("Riga 3:")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Importa 1" }));
    expect(onImporta).toHaveBeenCalledWith([
      {
        titolo: "Rissa",
        descrizione: "{GIOCATORE} squalificato per {PARTITE} partite",
        categoria: "Spogliatoio & Infortuni",
        gravita: "Media",
      },
    ]);
  });

  it("rifiuta file che non sono CSV", async () => {
    const user = userEvent.setup({ applyAccept: false });
    render(<CsvImportDialog open onOpenChange={() => {}} esistenti={[]} onImporta={() => {}} />);
    await user.upload(screen.getByLabelText("File CSV degli imprevisti"), fileCsv("x", "foto.png"));
    expect(await screen.findByText("Seleziona un file .csv")).toBeInTheDocument();
  });
});

describe("EventsView + import CSV", () => {
  it("aggiunge al catalogo condiviso gli imprevisti importati", async () => {
    const user = userEvent.setup();
    render(<EventsView />);
    await user.click(screen.getByRole("button", { name: /importa csv/i }));
    await user.upload(await screen.findByLabelText("File CSV degli imprevisti"), fileCsv(CSV));
    await user.click(await screen.findByRole("button", { name: "Importa 1" }));

    const imp = useChaosStore.getState().imprevisti;
    expect(imp).toHaveLength(13);
    expect(imp.at(-1)).toMatchObject({ titolo: "Rissa", gravita: "Media" });
    expect(imp.at(-1)?.id).toBeTruthy();
  });
});
