import { beforeEach, describe, expect, it } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { GeneratorView } from "@/components/generator/generator-view";
import { selezionaCarrieraAttiva, statoIniziale, useChaosStore } from "@/store/useChaosStore";
import type { Imprevisto } from "@/types";

const conGiocatore: Imprevisto = {
  id: "t-1",
  titolo: "Test giocatore",
  descrizione: "{GIOCATORE} salta {PARTITE} partite.",
  categoria: "Partita & Spogliatoio",
  gravita: "Media",
};
const senzaGiocatore: Imprevisto = {
  id: "t-2",
  titolo: "Test multa",
  descrizione: "Multa di {CIFRA_M}.",
  categoria: "Società & Finanze",
  gravita: "Bassa",
};

const attiva = () => selezionaCarrieraAttiva(useChaosStore.getState());

async function generaEdAttendi(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: /genera imprevisto/i }));
  return screen.findByRole("article", {}, { timeout: 2000 });
}

beforeEach(() => {
  localStorage.clear();
  useChaosStore.setState(statoIniziale());
});

describe("GeneratorView", () => {
  it("offre solo il filtro categoria: nessun selettore di gravità", () => {
    render(<GeneratorView durataRollMs={10} />);
    const radios = screen.getAllByRole("radio").map((r) => r.textContent);
    expect(radios).toEqual(["Tutte", "Mercato", "Partita", "Società"]);
    expect(screen.queryByRole("radio", { name: /bassa|media|catastrofica/i })).toBeNull();
  });

  it("calibra le cifre sul campionato della carriera", async () => {
    const user = userEvent.setup();
    useChaosStore.setState({ imprevisti: [senzaGiocatore] });
    useChaosStore.getState().impostaCampionato("Serie D");
    render(<GeneratorView durataRollMs={10} />);
    const card = await generaEdAttendi(user);
    // Serie D: da 10K € a 100K €, mai milioni.
    expect(card).toHaveTextContent(/Multa di \d+K €\./);
  });

  it("mostra le probabilità 65/27/8 con il catalogo completo", () => {
    render(<GeneratorView durataRollMs={10} />);
    expect(screen.getByText("Bassa 65%")).toBeInTheDocument();
    expect(screen.getByText("Media 27%")).toBeInTheDocument();
    expect(screen.getByText("Catastrofica 8%")).toBeInTheDocument();
  });

  it("normalizza le probabilità per categoria", async () => {
    const user = userEvent.setup();
    render(<GeneratorView durataRollMs={10} />);
    await user.click(screen.getByRole("radio", { name: "Società" }));
    // Società & Finanze di esempio: Bassa, Media, Catastrofica → invariato
    expect(screen.getByText("Bassa 65%")).toBeInTheDocument();
    useChaosStore.setState({ imprevisti: [conGiocatore] });
    await user.click(screen.getByRole("radio", { name: "Partita" }));
    expect(await screen.findByText("Media 100%")).toBeInTheDocument();
  });

  it("rivela la card Breaking News con i tag risolti ed evidenziati", async () => {
    useChaosStore.setState({ imprevisti: [conGiocatore] });
    const user = userEvent.setup();
    render(<GeneratorView durataRollMs={10} />);
    const card = await generaEdAttendi(user);
    expect(card).toHaveTextContent("Test giocatore");
    const nomi = attiva().rosa.map((g) => g.nome);
    const mark = card.querySelector('mark[data-tag="GIOCATORE"]');
    expect(nomi).toContain(mark?.textContent);
    expect(card.querySelector('mark[data-tag="PARTITE"]')?.textContent).toBe("1");
  });

  it("i tag nel titolo sono sostituiti nella card e nello storico", async () => {
    useChaosStore.setState({
      imprevisti: [{ ...conGiocatore, titolo: "Assalto finale per {TITOLARE}", descrizione: "Cedi {TITOLARE}." }],
    });
    const user = userEvent.setup();
    render(<GeneratorView durataRollMs={10} />);
    const card = await generaEdAttendi(user);
    const nome = card.querySelector('mark[data-tag="TITOLARE"]')!.textContent;
    expect(screen.getByRole("heading", { level: 2, name: `Assalto finale per ${nome}` })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /accetta imprevisto/i }));
    expect(attiva().storico[0].titolo).toBe(`Assalto finale per ${nome}`);
  });

  it("risorteggia solo il giocatore mantenendo imprevisto e numeri", async () => {
    useChaosStore.setState({ imprevisti: [conGiocatore] });
    const user = userEvent.setup();
    render(<GeneratorView durataRollMs={10} />);
    const card = await generaEdAttendi(user);
    const prima = card.querySelector('mark[data-tag="GIOCATORE"]')?.textContent;
    const partite = card.querySelector('mark[data-tag="PARTITE"]')?.textContent;

    await user.click(screen.getByRole("button", { name: /risorteggia giocatore/i }));
    const dopoCard = screen.getByRole("article");
    expect(dopoCard).toHaveTextContent("Test giocatore");
    expect(dopoCard.querySelector('mark[data-tag="GIOCATORE"]')?.textContent).not.toBe(prima);
    expect(dopoCard.querySelector('mark[data-tag="PARTITE"]')?.textContent).toBe(partite);
  });

  it("durante l'estrazione il rullo mostra titoli del mazzo e segnala lo stato occupato", async () => {
    useChaosStore.setState({ imprevisti: [conGiocatore] });
    const user = userEvent.setup();
    const { container } = render(<GeneratorView durataRollMs={400} />);
    await user.click(screen.getByRole("button", { name: /genera imprevisto/i }));
    expect(screen.getByRole("button", { name: /estrazione/i })).toBeDisabled();
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();
    expect(await screen.findByText("Test giocatore")).toBeInTheDocument();
    expect(await screen.findByRole("article", {}, { timeout: 2000 })).toBeInTheDocument();
    expect(container.querySelector('[aria-busy="true"]')).toBeNull();
  });

  it("nasconde 'Risorteggia giocatore' se non ci sono tag giocatore", async () => {
    useChaosStore.setState({ imprevisti: [senzaGiocatore] });
    const user = userEvent.setup();
    render(<GeneratorView durataRollMs={10} />);
    await generaEdAttendi(user);
    expect(screen.queryByRole("button", { name: /risorteggia/i })).toBeNull();
  });

  it("accetta l'imprevisto aggiungendolo allo storico come vincolo In Corso", async () => {
    useChaosStore.setState({ imprevisti: [conGiocatore] });
    const user = userEvent.setup();
    render(<GeneratorView durataRollMs={10} />);
    const card = await generaEdAttendi(user);
    const testo = card.querySelector("[data-slot=testo]")?.textContent;
    await user.click(screen.getByRole("button", { name: /accetta imprevisto/i }));
    const storico = attiva().storico;
    expect(storico).toHaveLength(1);
    expect(storico[0]).toMatchObject({ imprevistoId: "t-1", stato: "In Corso", testo });
    await waitFor(() => expect(screen.queryByRole("article")).toBeNull());
  });

  it("scarta senza toccare lo storico", async () => {
    useChaosStore.setState({ imprevisti: [conGiocatore] });
    const user = userEvent.setup();
    render(<GeneratorView durataRollMs={10} />);
    await generaEdAttendi(user);
    await user.click(screen.getByRole("button", { name: /scarta/i }));
    expect(attiva().storico).toHaveLength(0);
    await waitFor(() => expect(screen.queryByRole("article")).toBeNull());
  });

  it("disabilita la generazione per una categoria senza imprevisti", async () => {
    useChaosStore.setState({ imprevisti: [senzaGiocatore] });
    const user = userEvent.setup();
    render(<GeneratorView durataRollMs={10} />);
    await user.click(screen.getByRole("radio", { name: "Mercato" }));
    expect(screen.getByRole("button", { name: /genera imprevisto/i })).toBeDisabled();
    expect(screen.getByText("Nessun imprevisto in questa categoria.")).toBeInTheDocument();
  });

  it("mostra lo stato vuoto se il catalogo è vuoto", () => {
    useChaosStore.setState({ imprevisti: [] });
    render(<GeneratorView durataRollMs={10} />);
    expect(screen.getByText("Catalogo vuoto")).toBeInTheDocument();
  });
});
