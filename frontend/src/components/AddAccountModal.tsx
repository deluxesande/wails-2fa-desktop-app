import { Copy, KeyRound, X } from "lucide-react";
import { FormEvent } from "react";
import { Ui } from "../App";

interface ModalProps {
    ui: Ui;
    setShowAdd: (state: boolean) => void;
    handleAddAccount: (event: FormEvent) => Promise<void>;
    secret: string;
    email: string;
    issuer: string;
    handleInputChange: (
        field: "issuer" | "email" | "secret",
        value: string,
    ) => void;
}

export function AddAccountModal({
    ui,
    setShowAdd,
    handleAddAccount,
    secret,
    issuer,
    email,
    handleInputChange,
}: ModalProps) {
    return (
        <div
            className="fixed inset-0 z-50 grid place-items-center backdrop-blur-xs p-4"
            onMouseDown={() => setShowAdd(false)}
        >
            <section
                className="w-full max-w-[360px] animate-modal-in rounded-xl border border-zinc-800 bg-[#1c1c1f]/95 p-5 shadow-2xl shadow-black"
                onMouseDown={(event) => event.stopPropagation()}
                role="dialog"
                aria-modal="true"
                aria-labelledby="add-account-title"
            >
                <div className="mb-4 flex items-start justify-between">
                    <h2
                        id="add-account-title"
                        className="m-0 text-md font-bold text-zinc-100"
                    >
                        Add Account
                    </h2>
                    <button
                        type="button"
                        className={ui.iconButton}
                        onClick={() => setShowAdd(false)}
                        aria-label="Close dialog"
                    >
                        <X size={15} />
                    </button>
                </div>

                <form
                    onSubmit={handleAddAccount}
                    className="flex flex-col gap-3.5"
                >
                    <label className="flex flex-col gap-1.5 text-xs font-bold uppercase tracking-wider text-zinc-400">
                        Secret Key (Setup key or otpauth:// URI)
                        <div className="flex items-center rounded border border-zinc-800/80 bg-zinc-900/60 pl-3 focus-within:border-orange-500 focus-within:ring-1 focus-within:ring-orange-500/50 transition">
                            <KeyRound size={14} className="text-zinc-500" />
                            <input
                                autoFocus
                                value={secret}
                                onChange={(event) =>
                                    handleInputChange(
                                        "secret",
                                        event.target.value,
                                    )
                                }
                                placeholder="Paste key or otpauth:// link"
                                required
                                className="h-[36px] w-full border-0 bg-transparent px-3 text-xs font-normal text-zinc-100 outline-none"
                            />
                        </div>
                    </label>
                    <label className="flex flex-col gap-1.5 text-xs font-bold uppercase tracking-wider text-zinc-400">
                        Issuer (Optional)
                        <input
                            value={issuer}
                            onChange={(event) =>
                                handleInputChange("issuer", event.target.value)
                            }
                            placeholder="e.g. Google, GitHub, Linear"
                            className={ui.input}
                        />
                    </label>
                    <label className="flex flex-col gap-1.5 text-xs font-bold uppercase tracking-wider text-zinc-400">
                        Account Name / Email (Optional)
                        <input
                            value={email}
                            onChange={(event) =>
                                handleInputChange("email", event.target.value)
                            }
                            placeholder="e.g. name@domain.com"
                            className={ui.input}
                        />
                    </label>
                    <div className="mt-2.5 flex justify-between gap-2">
                        <button
                            type="button"
                            className={ui.secondary}
                            onClick={() => setShowAdd(false)}
                        >
                            Cancel
                        </button>
                        <button type="submit" className={ui.primary}>
                            Save Account
                        </button>
                    </div>
                </form>
            </section>
        </div>
    );
}
