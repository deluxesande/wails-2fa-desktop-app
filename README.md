# mfclient - Premium Raycast-Style 2FA Authenticator

A premium, keyboard-friendly, desktop 2FA authenticator built with **Wails (Go)** and **React (TypeScript)**, featuring a Windows 11 Mica-style dark theme, search-bar URL auto-detection, and local JSON storage.

---

## Architecture Overview

Wails enables the Go backend and React frontend to communicate seamlessly:
- **Go Backend**: Exposes Go structures and methods using compiler bindings. It handles cryptography (TOTP generation), system file access, and window actions.
- **IPC Bridge (`wailsjs`)**: Wails generates TypeScript declarations (`App.d.ts`) and JavaScript wrappers (`App.js`) matching Go signatures, allowing the React frontend to call Go functions asynchronously as standard JS Promises.
- **Frontend**: A minimal, single-window command board styled after Raycast, displaying verified accounts, countdown timers, search filters, and an inline account creation modal.

---

## Backend Implementation (`Go`)

### 1. Main Runtime Configuration (`main.go`)
- **`main()`**: Initializes the application window with a set size (`500x700`), disables window resizing, hides the OS title bar (`Frameless: true`), and enables native OS transparency:
  - `WindowIsTranslucent: true` and `BackdropType: windows.Mica` configure Windows 11 to apply the native translucent Mica blur behind the application.
  - Binds the `App` instance to make all its public methods available to the frontend.

### 2. Application Bindings (`app.go`)
- **`App` Struct**: Stores the application context and a pointer to the storage instance.
- **`startup(ctx)`**: Triggered by Wails when the window starts up. Saves the window context and initializes the `Storage` instance pointing to local file `./accounts.json`.
- **`AddAccount(issuer, email, secret)`**:
  - Receives credentials from the frontend.
  - Wraps them in an `Account` struct (the unique account ID is generated automatically during insertion).
  - Appends the account to local storage.
- **`GetAccounts()`**:
  - Retrieves all saved accounts from the JSON store.
  - Iterates through the list and computes the active TOTP verification code and seconds remaining for each using `GenerateTotp(secret)`.
  - Returns a flat slice of `AccountWithCode` structs to the frontend. If code generation fails for a malformed key, it falls back to `"000000"` so the list load does not crash.
- **`DeleteAccount(id)`**:
  - Removes the selected account ID from local storage.

### 3. File System Storage (`storage.go`)
- **`Account` Struct**: Declares the JSON scheme for persisted files:
  - `Id` (string), `Issuer` (string), `Email` (string), and `Secret` (string).
- **`GetAccounts()`**: Reads the raw byte contents of `./accounts.json`. If the file does not exist, it safely returns an empty list. Otherwise, it unmarshals the JSON into a Go slice.
- **`AddAccount(Account)`**: Fetches the list, generates a cryptographically random 8-byte hex string as `Id` using `crypto/rand`, appends the new account, and serializes it to disk.
- **`DeleteAccount(id)`**: Filters out the account matching the given ID from the slice and writes the updated list to disk.
- **`save(accounts)`**: Helper method that marshals the slice into clean JSON and writes it to disk with read-write permissions (`0600`).

### 4. Cryptography Core (`topt.go`)
Implements the standard RFC 6238 Time-Based One-Time Password (TOTP) algorithm:
- **`getCounter(time)`**: Divides the current Unix timestamp by 30 to get the active 30-second epoch step counter.
- **`calculateHash(secret, counter)`**:
  - Standardizes the secret key: capitalizes letters, strips spaces, and trims trailing padding characters (`=`).
  - Decodes the standardized secret from Base32 into a byte array.
  - Places the 64-bit epoch step counter into an 8-byte Big Endian buffer.
  - Computes the HMAC-SHA1 signature of the counter buffer signed with the decoded Base32 secret key.
- **`truncate(hash)`**:
  - Performs RFC 4648 dynamic truncation.
  - Reads the last byte of the 20-byte SHA1 hash and masks it with `0x0f` to determine a dynamic starting offset (between 0 and 15).
  - Reconstructs a 31-bit big-endian integer from the four sequential bytes starting at the dynamic offset: `hash[offset]`, `hash[offset+1]`, `hash[offset+2]`, and `hash[offset+3]`.
  - Applies a `% 1000000` modulo operation to constrain the integer to a 6-digit limit.
- **`GenerateTotp(secret)`**:
  - Computes the dynamic hash, runs truncation, and returns the 6-digit code formatted with zero-padding (e.g. `094120`) along with the seconds remaining in the current 30-second cycle (`30 - (now.Unix() % 30)`).

---

## Frontend Implementation (`React + TS`)

All primary layout and controller systems are contained in `App.tsx` and styled using utility-first Tailwind classes:

### 1. OTPAuth URI Parser (`parseOtpAuthUri(uri)`)
Allows users to copy standard 2FA setup links (QR code payloads) directly into the app:
- Parses links formatted as `otpauth://totp/Label?Parameters`.
- Decodes URL-encoded parameters (such as `user%40domain.com` -> `user@domain.com`).
- Extracts the raw secret key from the `secret` query parameter, the issuer name from either the label path prefix or the `issuer` parameter, and the account email from the label path.

### 2. Live State Refresh (`useEffect` & `refreshAccounts()`)
- On component mount, the app starts a global `setInterval` that fires every `1000ms`.
- Every second, it invokes the backend Go method `GetAccounts()` via IPC.
- React updates the `accounts` state array, which recalculates and renders the new verification codes and updates the countdown timers.

### 3. Smart Pasting Controllers
- **`handleSearchChange(value)`**: Listens to changes in the top search bar. If the pasted string starts with `otpauth://`, it intercepts the input, extracts the credentials, clears the search, opens the Add Account modal, and populates the fields automatically.
- **`handleInputChange(field, value)`**: Handles modal form changes. If the user pastes a full `otpauth://` link into any of the inputs (Issuer, Email, or Secret Key), it immediately parses the link and autofills all three fields.

### 4. Interactive Forms and Actions
- **`copyCode(account)`**: Copies the account's active code to the clipboard using `navigator.clipboard.writeText`, updates `copiedId` to trigger the inline green "Copied" badge, and displays a temporary feedback toast.
- **`handleDeleteAccount(id, issuerName)`**: Triggers the backend Go method `DeleteAccount(id)` and refreshes the accounts list, flashing a confirmation toast.
- **`handleAddAccount(e)`**: Submits the form data. If the user left optional fields blank, it applies fallbacks: Issuer defaults to `"2FA Account"` and Email defaults to `"Personal"`. Clears state variables and triggers a backend `AddAccount` call.

---

## Design System & Theme Customization (`style.css`)

- **Backdrop Blur**: The parent window uses `bg-[#161617]/85` combined with Tailwind's `backdrop-blur-2xl` utility. When mapped over the Go `WindowIsTranslucent` option, this renders the native Windows Mica glass effect.
- **Scrollbar Hiding**: Custom styles in `style.css` target standard layout scrollbars:
  ```css
  /* Webkit-based browsers (Chrome, Safari, Edge) */
  .no-scrollbar::-webkit-scrollbar {
    display: none;
  }
  /* IE, Edge, and Firefox */
  .no-scrollbar {
    -ms-overflow-style: none;
    scrollbar-width: none;
  }
  ```
  This is applied to the list container to hide scrollbars while preserving scrolling capability.
- **Keyboard Navigation**: Interactive account cards are given `tabIndex={0}` and map `onKeyDown` triggers to copy verification codes when the user hits `Enter` or the `Spacebar`.
