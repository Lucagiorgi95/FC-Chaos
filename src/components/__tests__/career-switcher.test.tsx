import { beforeEach, describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CareerSwitcher } from "@/components/career-switcher";
import { selezionaCarrieraAttiva, statoIniziale, useChaosStore } from "@/store/useChaosStore";

beforeEach(() => {
  localStorage.clear();
  useChaosStore.setState(statoIniziale());
});

describe("CareerSwitcher", () => {
  it("una nuova carriera parte dal campionato scelto", async () => {
    const user = userEvent.setup();
    render(<CareerSwitcher />);
    await user.click(screen.getByRole("button", { name: "Cambia carriera" }));
    await user.click(await screen.findByRole("menuitem", { name: "Nuova carriera" }));
    const dialog = within(await screen.findByRole("dialog"));
    expect(dialog.getByRole("radio", { name: "Serie A" })).toBeChecked();
    await user.type(dialog.getByLabelText("Nome della carriera"), "Dal basso");
    await user.click(dialog.getByRole("radio", { name: "Serie C" }));
    await user.click(dialog.getByRole("button", { name: "Crea" }));
    expect(selezionaCarrieraAttiva(useChaosStore.getState())).toMatchObject({ nome: "Dal basso", campionato: "Serie C" });
  });
});
