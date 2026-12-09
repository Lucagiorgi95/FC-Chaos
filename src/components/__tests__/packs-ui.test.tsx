import { beforeEach, describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { EventsView } from "@/components/events/events-view";
import { PACCHETTI } from "@/lib/packs";
import { statoIniziale, useChaosStore } from "@/store/useChaosStore";

beforeEach(() => {
  localStorage.clear();
  useChaosStore.setState(statoIniziale());
});

describe("Pacchetti a tema (UI)", () => {
  it("installa e rimuove un pacchetto dal catalogo", async () => {
    const user = userEvent.setup();
    const pk = PACCHETTI.find((p) => p.id === "club-in-crisi")!;
    const base = useChaosStore.getState().imprevisti.length;
    render(<EventsView />);

    await user.click(screen.getByRole("button", { name: /pacchetti/i }));
    const scheda = await screen.findByRole("listitem", { name: `Pacchetto ${pk.nome}` });
    await user.click(within(scheda).getByRole("button", { name: "Installa" }));

    expect(useChaosStore.getState().imprevisti).toHaveLength(base + pk.imprevisti.length);
    expect(within(scheda).getByText("Installato")).toBeInTheDocument();

    await user.click(within(scheda).getByRole("button", { name: `Rimuovi ${pk.nome}` }));
    expect(within(scheda).getByRole("alert")).toHaveTextContent(/anche se li hai modificati/);
    await user.click(within(scheda).getByRole("button", { name: "Conferma rimozione" }));

    expect(useChaosStore.getState().imprevisti).toHaveLength(base);
    expect(within(scheda).getByRole("button", { name: "Installa" })).toBeInTheDocument();
  });

  it("mostra il nome del pacchetto sulle card del catalogo", async () => {
    useChaosStore.getState().installaPacchetto("neopromossa");
    render(<EventsView />);
    expect(screen.getAllByText("Neopromossa").length).toBeGreaterThan(0);
  });
});
