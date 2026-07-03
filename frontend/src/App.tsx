import { FormEvent, useEffect, useMemo, useState } from "react";
import {
    Check,
    Copy,
    KeyRound,
    Minus,
    Plus,
    Search,
    Trash2,
    X,
} from "lucide-react";
import { AddAccount, DeleteAccount, GetAccounts } from "../wailsjs/go/main/App";
import { Quit, WindowMinimise } from "../wailsjs/runtime/runtime";

interface Account {
    id: string;
    issuer: string;
    email: string;
    secret: string;
    code: string;
    time_remaining: number;
}

const ui = {
    shell: "flex h-full flex-col overflow-hidden rounded-xl border border-zinc-800/80 bg-[#161617]/85 backdrop-blur-2xl text-zinc-100 font-sans shadow-2xl shadow-black/80",
    topBar: "flex h-[56px] shrink-0 items-center justify-between border-b border-zinc-800/40 bg-transparent px-4 [--wails-draggable:drag] gap-2",
    searchContainer: "flex h-[36px] flex-1 items-center gap-2 rounded-md bg-zinc-900/60 border border-zinc-800/50 px-2.5 text-zinc-400 focus-within:border-zinc-700 focus-within:bg-zinc-900/80 transition [--wails-draggable:no-drag]",
    searchInput: "min-w-0 flex-1 border-0 bg-transparent text-[13px] text-zinc-100 outline-none placeholder:text-zinc-500",
    topAddBtn: "flex h-[28px] items-center gap-1 rounded bg-orange-600 px-2.5 text-[11px] font-bold text-white transition hover:bg-orange-500 active:scale-[.97] border-0 [--wails-draggable:no-drag] cursor-pointer",
    iconButton: "grid h-7 w-7 place-items-center rounded bg-transparent p-0 text-zinc-400 hover:bg-zinc-800/60 hover:text-zinc-100 active:scale-95 border-0 transition [--wails-draggable:no-drag] cursor-pointer",
    closeButton: "grid h-7 w-7 place-items-center rounded bg-transparent p-0 text-zinc-400 hover:bg-red-950/80 hover:text-red-400 active:scale-95 border-0 transition [--wails-draggable:no-drag] cursor-pointer",
    content: "flex min-h-0 flex-1 flex-col px-4 py-3",
    listContainer: "flex min-h-0 flex-col gap-1.5 overflow-y-auto pb-3 pr-0.5 no-scrollbar",
    card: "relative flex items-center justify-between rounded-lg border border-transparent bg-transparent hover:bg-zinc-800/30 hover:border-zinc-800/40 px-3 py-2.5 transition duration-150 cursor-pointer outline-none group focus-visible:bg-zinc-800/40 focus-visible:border-zinc-700/60",
    cardSelected: "border-emerald-950 bg-emerald-950/20 hover:bg-emerald-950/20 hover:border-emerald-950",
    input: "h-[36px] w-full rounded border border-zinc-800/80 bg-zinc-900/60 px-3 text-xs font-normal text-zinc-100 outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500/50 transition",
    primary: "inline-flex h-[32px] items-center justify-center rounded bg-orange-600 px-4 text-xs font-bold text-white hover:bg-orange-500 transition active:scale-[.97] border-0 cursor-pointer",
    secondary: "inline-flex h-[32px] items-center justify-center rounded border border-zinc-800 bg-transparent px-4 text-xs font-bold text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 transition active:scale-[.97] border-0 cursor-pointer",
    footer: "flex h-[32px] shrink-0 items-center justify-between border-t border-zinc-800/30 bg-zinc-900/20 px-4 text-[10px] font-medium text-zinc-500",
};

function formatCode(code: string) {
    if (!code || code.length < 6) return code;
    return `${code.slice(0, 3)} ${code.slice(3)}`;
}

function parseOtpAuthUri(uri: string) {
    try {
        const prefix = "otpauth://totp/";
        if (!uri.toLowerCase().startsWith(prefix)) return null;

        // Extract everything after the prefix
        const rest = uri.substring(prefix.length);

        // Split by the first '?' to separate label and query parameters
        const questionMarkIndex = rest.indexOf("?");
        let labelStr = rest;
        let queryStr = "";

        if (questionMarkIndex !== -1) {
            labelStr = rest.substring(0, questionMarkIndex);
            queryStr = rest.substring(questionMarkIndex + 1);
        }

        // Parse the label
        const label = decodeURIComponent(labelStr);
        let issuer = "";
        let email = "";

        const colonIndex = label.indexOf(":");
        if (colonIndex !== -1) {
            issuer = label.substring(0, colonIndex).trim();
            email = label.substring(colonIndex + 1).trim();
        } else {
            email = label.trim();
        }

        // Parse query parameters
        let secret = "";
        if (queryStr) {
            const params = new URLSearchParams(queryStr);
            secret = params.get("secret") || "";
            const queryIssuer = params.get("issuer") || "";
            if (queryIssuer) {
                issuer = queryIssuer.trim();
            }
        }

        return {
            issuer,
            email,
            secret
        };
    } catch (e) {
        return null;
    }
}

function App() {
    const [accounts, setAccounts] = useState<Account[]>([]);
    const [query, setQuery] = useState("");
    const [copiedId, setCopiedId] = useState<string | null>(null);
    const [showAdd, setShowAdd] = useState(false);
    const [toast, setToast] = useState<string | null>(null);
    const [issuer, setIssuer] = useState("");
    const [email, setEmail] = useState("");
    const [secret, setSecret] = useState("");

    const refreshAccounts = async () => {
        try {
            const list = await GetAccounts();
            setAccounts((list as unknown as Account[]) || []);
        } catch (err) {
            console.error("Failed to load accounts:", err);
        }
    };

    const seconds = 30 - (Math.floor(Date.now() / 1000) % 30);

    useEffect(() => {
        refreshAccounts();
        const interval = setInterval(() => {
            refreshAccounts();
        }, 1000);
        return () => clearInterval(interval);
    }, []);

    useEffect(() => {
        if (!toast) return;
        const timeout = setTimeout(() => setToast(null), 2200);
        return () => clearTimeout(timeout);
    }, [toast]);

    const filteredAccounts = useMemo(() => {
        const term = query.trim().toLowerCase();
        if (!term) return accounts;

        return accounts.filter(
            (account) =>
                account.issuer.toLowerCase().includes(term) ||
                (account.email && account.email.toLowerCase().includes(term)),
        );
    }, [accounts, query]);

    const copyCode = async (account: Account) => {
        try {
            await navigator.clipboard.writeText(account.code);
            setCopiedId(account.id);
            setToast(`Copied code for ${account.issuer}`);
            setTimeout(() => setCopiedId(null), 1500);
        } catch {
            setToast("Clipboard access is unavailable");
        }
    };

    const handleDeleteAccount = async (id: string, issuerName: string) => {
        try {
            await DeleteAccount(id);
            await refreshAccounts();
            setToast(`Removed ${issuerName}`);
        } catch (err) {
            setToast("Failed to delete account");
        }
    };

    const handleAddAccount = async (event: FormEvent) => {
        event.preventDefault();
        const cleanSecret = secret.trim();

        if (!cleanSecret) return;

        // Default fallbacks if empty
        const cleanIssuer = issuer.trim() || "2FA Account";
        const cleanEmail = email.trim() || "Personal";

        try {
            await AddAccount(cleanIssuer, cleanEmail, cleanSecret);
            setIssuer("");
            setEmail("");
            setSecret("");
            setShowAdd(false);
            setToast(`Added ${cleanIssuer}`);
            await refreshAccounts();
        } catch (err) {
            setToast("Failed to add account");
        }
    };

    const handleInputChange = (field: "issuer" | "email" | "secret", value: string) => {
        const trimmed = value.trim();
        if (trimmed.startsWith("otpauth://")) {
            const parsed = parseOtpAuthUri(trimmed);
            if (parsed) {
                setIssuer(parsed.issuer);
                setEmail(parsed.email);
                setSecret(parsed.secret);
                setToast(`Auto-detected: ${parsed.issuer} (${parsed.email || "No email"})`);
                return;
            }
        }
        
        if (field === "issuer") setIssuer(value);
        if (field === "email") setEmail(value);
        if (field === "secret") setSecret(value);
    };

    const handleSearchChange = (value: string) => {
        const trimmed = value.trim();
        if (trimmed.startsWith("otpauth://")) {
            const parsed = parseOtpAuthUri(trimmed);
            if (parsed) {
                setIssuer(parsed.issuer);
                setEmail(parsed.email);
                setSecret(parsed.secret);
                setShowAdd(true);
                setQuery("");
                setToast(`Auto-detected: ${parsed.issuer} (${parsed.email || "No email"})`);
                return;
            }
        }
        setQuery(value);
    };

    return (
        <main className={ui.shell}>
            <header className={ui.topBar}>
                <div className={ui.searchContainer}>
                    <Search size={15} />
                    <input
                        value={query}
                        onChange={(event) => handleSearchChange(event.target.value)}
                        placeholder="Search accounts or paste otpauth:// link..."
                        aria-label="Search accounts"
                        className={ui.searchInput}
                    />
                    {query && (
                        <button
                            type="button"
                            onClick={() => setQuery("")}
                            aria-label="Clear search"
                            className="flex items-center justify-center border-0 bg-transparent p-1 text-zinc-500 hover:text-zinc-300 cursor-pointer"
                        >
                            <X size={14} />
                        </button>
                    )}
                </div>

                <div className="flex items-center gap-1.5 [--wails-draggable:no-drag]">
                    <button
                        type="button"
                        className={ui.topAddBtn}
                        onClick={() => setShowAdd(true)}
                    >
                        <Plus size={13} />
                        Add
                    </button>
                    <div className="w-[1px] h-[16px] bg-zinc-800/80 mx-1" />
                    <button
                        type="button"
                        className={ui.iconButton}
                        onClick={WindowMinimise}
                        title="Minimize"
                        aria-label="Minimize"
                    >
                        <Minus size={14} />
                    </button>
                    <button
                        type="button"
                        className={ui.closeButton}
                        onClick={Quit}
                        title="Close"
                        aria-label="Close"
                    >
                        <X size={14} />
                    </button>
                </div>
            </header>

            <section className={ui.content}>
                <div className={ui.listContainer}>
                    {filteredAccounts.map((account) => {
                        const urgent = seconds <= 5;
                        const isCopied = copiedId === account.id;

                        return (
                            <article
                                key={account.id}
                                className={`${ui.card} ${isCopied ? ui.cardSelected : ""}`}
                                onClick={() => copyCode(account)}
                                tabIndex={0}
                                onKeyDown={(event) => {
                                    if (
                                        event.key === "Enter" ||
                                        event.key === " "
                                    ) {
                                        event.preventDefault();
                                        copyCode(account);
                                    }
                                }}
                            >
                                <div className="flex items-center gap-3 min-w-0">
                                    <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-zinc-800/80 border border-zinc-700/50 text-[10px] font-bold text-zinc-400 uppercase tracking-wide">
                                        {account.issuer.slice(0, 2).toUpperCase()}
                                    </div>
                                    <div className="flex flex-col min-w-0">
                                        <span className="text-[13px] font-semibold text-zinc-200 group-hover:text-white truncate">
                                            {account.issuer}
                                        </span>
                                        <span className="text-[10px] text-zinc-500 truncate max-w-[180px] mt-0.5">
                                            {account.email}
                                        </span>
                                    </div>
                                </div>

                                <div className="flex items-center gap-3.5 shrink-0">
                                    <span className="font-mono text-[15px] font-bold text-zinc-100 group-hover:text-white tracking-wider">
                                        {formatCode(account.code)}
                                    </span>

                                    <div
                                        className={`flex items-center justify-center text-[10px] px-1.5 py-0.5 rounded font-mono border transition ${
                                            urgent
                                                ? "text-red-400 bg-red-950/30 border-red-900/40 animate-pulse"
                                                : "text-zinc-400 bg-zinc-800/40 border-zinc-700/30 group-hover:border-zinc-600/40 group-hover:text-zinc-300"
                                        }`}
                                    >
                                        {seconds}s
                                    </div>

                                    {isCopied ? (
                                        <span className="flex items-center gap-0.5 text-[10px] font-bold text-emerald-400 bg-emerald-950/30 border border-emerald-900/40 px-1.5 py-0.5 rounded">
                                            Copied
                                        </span>
                                    ) : (
                                        <button
                                            type="button"
                                            className="opacity-0 group-hover:opacity-100 transition duration-150 p-1 text-zinc-500 hover:text-red-400 hover:bg-zinc-800/60 rounded border-0 cursor-pointer"
                                            onClick={(event) => {
                                                event.stopPropagation();
                                                handleDeleteAccount(account.id, account.issuer);
                                            }}
                                            title={`Remove ${account.issuer}`}
                                            aria-label={`Remove ${account.issuer}`}
                                        >
                                            <Trash2 size={13} />
                                        </button>
                                    )}
                                </div>
                            </article>
                        );
                    })}

                    {filteredAccounts.length === 0 && (
                        <div className="flex min-h-[220px] flex-col items-center justify-center text-center text-zinc-500">
                            <span className="mb-2 text-zinc-600">
                                <Search size={22} />
                            </span>
                            <h3 className="mb-0.5 text-xs font-semibold text-zinc-300">
                                No accounts found
                            </h3>
                            <p className="text-[10px] text-zinc-500 max-w-[200px]">
                                Add your first account by clicking the Add button above.
                            </p>
                        </div>
                    )}
                </div>
            </section>

            <footer className={ui.footer}>
                <span>{accounts.length} accounts</span>
                <span>Click to copy • Hover for action</span>
            </footer>

            {showAdd && (
                <div
                    className="fixed inset-0 z-50 grid place-items-center bg-black/60 backdrop-blur-sm p-4"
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
                                className="m-0 text-sm font-bold text-zinc-100"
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
                            <label className="flex flex-col gap-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                                Secret Key (Setup key or otpauth:// URI)
                                <div className="flex items-center rounded border border-zinc-800/80 bg-zinc-900/60 pl-3 focus-within:border-orange-500 focus-within:ring-1 focus-within:ring-orange-500/50 transition">
                                    <KeyRound size={14} className="text-zinc-500" />
                                    <input
                                        autoFocus
                                        value={secret}
                                        onChange={(event) => handleInputChange("secret", event.target.value)}
                                        placeholder="Paste key or otpauth:// link"
                                        required
                                        className="h-[36px] w-full border-0 bg-transparent px-3 text-xs font-normal text-zinc-100 outline-none"
                                    />
                                </div>
                            </label>
                            <label className="flex flex-col gap-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                                Issuer (Optional)
                                <input
                                    value={issuer}
                                    onChange={(event) => handleInputChange("issuer", event.target.value)}
                                    placeholder="e.g. Google, GitHub, Linear"
                                    className={ui.input}
                                />
                            </label>
                            <label className="flex flex-col gap-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                                Account Name / Email (Optional)
                                <input
                                    value={email}
                                    onChange={(event) => handleInputChange("email", event.target.value)}
                                    placeholder="e.g. name@domain.com"
                                    className={ui.input}
                                />
                            </label>
                            <div className="mt-2.5 flex justify-end gap-2">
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
            )}

            {toast && (
                <div
                    className="fixed bottom-12 left-1/2 z-[80] flex min-h-[32px] -translate-x-1/2 animate-toast-in items-center gap-1.5 rounded bg-zinc-900 border border-zinc-800 px-3 py-1.5 text-[11px] font-semibold text-zinc-200 shadow-2xl"
                    role="status"
                >
                    <Check size={14} className="text-emerald-400" />
                    {toast}
                </div>
            )}
        </main>
    );
}

export default App;
