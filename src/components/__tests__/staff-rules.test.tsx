import { beforeEach, describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StaffRules } from "@/components/roster/staff-rules";
import { selezionaCarrieraAttiva, statoIniziale, useChaosStore } from "@/store/useChaosStore";

const attiva = () => selezionaCarrieraAttiva(useChaosStore.getState());

beforeEach(() => {
  localStorage.clear();
  useChaosStore.setState(statoIniziale());
});

describe("StaffRules", () => {
  it("parte dalla Serie A con 4–5 stelle", () => {
    render(<StaffRules />);
    expect(screen.getByRole("radio", { name: "Serie A" })).toBeChecked();
    expect(screen.getByRole("img", { name: "Osservatori: 4 stelle – 5 stelle" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Preparatori: 4 stelle – 5 stelle" })).toBeInTheDocument();
  });

  it("cambiando campionato salva la scelta e aggiorna la fascia", async () => {
    const user = userEvent.setup();
    render(<StaffRules />);
    await user.click(screen.getByRole("radio", { name: "Serie D" }));
    expect(attiva().campionato).toBe("Serie D");
    expect(screen.getByRole("img", { name: "Osservatori: 1 stella – 2 stelle" })).toBeInTheDocument();
    expect(screen.getByText(/da 1 stella a 2 stelle, non di più/)).toBeInTheDocument();
  });

  it("mostra solo la fascia a stelle, senza numeri né riga da 5 stelle", async () => {
    const user = userEvent.setup();
    render(<StaffRules />);
    await user.click(screen.getByRole("radio", { name: "Serie C" }));
    const fascia = screen.getByRole("img", { name: "Osservatori: 2 stelle – 3 stelle" });
    // 2 + 3 stelle della fascia, nessun'altra stella sotto il nome.
    expect(fascia.querySelectorAll("svg")).toHaveLength(5);
    expect(screen.getByText("Osservatori").closest("li")!.querySelectorAll("svg.lucide-star")).toHaveLength(5);
    expect(screen.queryByText("2–3")).not.toBeInTheDocument();
  });

  it("non offre nessun sorteggio dello staff", () => {
    render(<StaffRules />);
    expect(screen.queryByRole("button", { name: /sorteggia/i })).not.toBeInTheDocument();
  });
});
