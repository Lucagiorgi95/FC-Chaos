import { afterEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { notificaAggiornamento, type PonteDesktop, type StatoAggiornamento } from "@/lib/desktop";
import { BackupMenu } from "@/components/backup-menu";
import { UpdateNotifier } from "@/components/update-notifier";

function toastFinto() {
  return Object.assign(vi.fn(), {
    success: vi.fn(),
    info: vi.fn(),
    error: vi.fn(),
    loading: vi.fn(),
    dismiss: vi.fn(),
  });
}

describe("notificaAggiornamento", () => {
  it("i controlli automatici restano silenziosi finché l'aggiornamento non è pronto", () => {
    const t = toastFinto();
    for (const stato of ["verifica", "disponibile", "download", "aggiornato", "errore", "disattivato"] as const) {
      notificaAggiornamento({ stato, versione: "1.1.0" }, t, () => {});
    }
    expect([t, t.success, t.info, t.error, t.loading].every((f) => f.mock.calls.length === 0)).toBe(true);
  });

  it("pronto: notifica persistente con azione di riavvio", () => {
    const t = toastFinto();
    const installa = vi.fn();
    notificaAggiornamento({ stato: "pronto", versione: "1.1.0" }, t, installa);
    const [msg, opz] = t.success.mock.calls[0] as [string, { duration: number; action: { onClick: () => void } }];
    expect(msg).toBe("FC Chaos 1.1.0 è pronto");
    expect(opz.duration).toBe(Infinity);
    opz.action.onClick();
    expect(installa).toHaveBeenCalled();
  });

  it("controllo manuale: mostra avanzamento, esito ed errori", () => {
    const t = toastFinto();
    const m = (s: Omit<StatoAggiornamento, "manuale">) => notificaAggiornamento({ ...s, manuale: true }, t, () => {});
    m({ stato: "download", versione: "2.0.0", percentuale: 30 });
    expect(t.loading).toHaveBeenLastCalledWith("Scarico la versione 2.0.0… 30%", expect.anything());
    m({ stato: "aggiornato" });
    expect(t.success).toHaveBeenLastCalledWith("Hai già l'ultima versione", expect.anything());
    m({ stato: "errore", messaggio: "offline" });
    expect(t.error).toHaveBeenLastCalledWith(
      "Impossibile verificare gli aggiornamenti",
      expect.objectContaining({ description: "offline" }),
    );
  });
});

describe("integrazione con il ponte desktop", () => {
  afterEach(() => {
    delete window.fcChaos;
    vi.restoreAllMocks();
  });

  function ponte(): PonteDesktop & { emetti: (s: StatoAggiornamento) => void } {
    let cb: ((s: StatoAggiornamento) => void) | null = null;
    return {
      versione: vi.fn(async () => "0.3.0"),
      aggiornamenti: {
        stato: vi.fn(async () => ({ stato: "inattivo" as const })),
        verifica: vi.fn(async () => ({ stato: "verifica" as const, manuale: true })),
        installa: vi.fn(async () => true),
        onStato: (f) => {
          cb = f;
          return () => (cb = null);
        },
      },
      emetti: (s) => cb?.(s),
    };
  }

  it("senza Electron il menu non mostra la voce aggiornamenti", async () => {
    const user = userEvent.setup();
    render(<BackupMenu />);
    await user.click(screen.getByRole("button", { name: "Backup dei dati" }));
    expect(screen.queryByText("Verifica aggiornamenti")).toBeNull();
  });

  it("in Electron mostra versione e avvia la verifica", async () => {
    const p = ponte();
    window.fcChaos = p;
    const user = userEvent.setup();
    render(<BackupMenu />);
    await user.click(screen.getByRole("button", { name: "Backup dei dati" }));
    expect(await screen.findByText("FC Chaos v0.3.0")).toBeInTheDocument();
    await user.click(screen.getByText("Verifica aggiornamenti"));
    expect(p.aggiornamenti.verifica).toHaveBeenCalled();
  });

  it("UpdateNotifier reagisce agli eventi e si disiscrive allo smontaggio", async () => {
    const p = ponte();
    window.fcChaos = p;
    const spy = vi.spyOn(toast, "success");
    const { unmount } = render(<UpdateNotifier />);
    await act(async () => {});
    act(() => p.emetti({ stato: "pronto", versione: "0.4.0" }));
    expect(spy).toHaveBeenCalledWith("FC Chaos 0.4.0 è pronto", expect.anything());
    unmount();
    spy.mockClear();
    p.emetti({ stato: "pronto", versione: "0.5.0" });
    expect(spy).not.toHaveBeenCalled();
  });
});
