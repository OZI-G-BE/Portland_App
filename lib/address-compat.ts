export type AddressEntry = {
  label: string;
  address: string;
  isDefault: boolean;
  value: string;
};

function escapeLabel(label: string) {
  return label.replace(/\|/g, "/").trim();
}

export function parseAddressEntry(input: string): AddressEntry {
  const raw = (input ?? "").trim();

  if (!raw) {
    return {
      label: "Home",
      address: "",
      isDefault: false,
      value: "",
    };
  }

  if (raw.startsWith("__addr__:")) {
    const decoded = raw.slice("__addr__:".length);
    try {
      const parsed = JSON.parse(decoded) as Partial<AddressEntry>;
      const label = String(parsed.label || "Home").trim() || "Home";
      const address = String(parsed.address || "").trim();
      const isDefault = Boolean(parsed.isDefault);
      return {
        label,
        address,
        isDefault,
        value: serializeAddressEntry({ label, address, isDefault }),
      };
    } catch {
      // Fall through to plain-string parsing below.
    }
  }

  const tokenised = raw.split("|");
  if (tokenised.length >= 2) {
    const maybeDefault = tokenised[tokenised.length - 1] === "1" || tokenised[tokenised.length - 1] === "true";
    const addressCandidate = tokenised.slice(0, -1).join("|").trim();
    const match = addressCandidate.match(/^([^:]+)\s*:\s*([\s\S]*)$/);

    if (match) {
      return {
        label: escapeLabel(match[1]) || "Home",
        address: match[2].trim(),
        isDefault: maybeDefault,
        value: serializeAddressEntry({
          label: escapeLabel(match[1]) || "Home",
          address: match[2].trim(),
          isDefault: maybeDefault,
        }),
      };
    }

    return {
      label: "Home",
      address: addressCandidate,
      isDefault: maybeDefault,
      value: serializeAddressEntry({
        label: "Home",
        address: addressCandidate,
        isDefault: maybeDefault,
      }),
    };
  }

  const match = raw.match(/^([^:]+)\s*:\s*([\s\S]*)$/);
  if (match) {
    return {
      label: escapeLabel(match[1]) || "Home",
      address: match[2].trim(),
      isDefault: false,
      value: serializeAddressEntry({
        label: escapeLabel(match[1]) || "Home",
        address: match[2].trim(),
        isDefault: false,
      }),
    };
  }

  return {
    label: "Home",
    address: raw,
    isDefault: false,
    value: serializeAddressEntry({ label: "Home", address: raw, isDefault: false }),
  };
}

export function serializeAddressEntry({ label, address, isDefault }: Omit<AddressEntry, "value">) {
  const safeLabel = escapeLabel(label || "Home").slice(0, 80) || "Home";
  const safeAddress = address.trim();
  return `__addr__:${JSON.stringify({
    label: safeLabel,
    address: safeAddress,
    isDefault: Boolean(isDefault),
  })}`;
}

export function parseAddresses(values: string[] | null | undefined): AddressEntry[] {
  if (!values || values.length === 0) {
    return [];
  }

  return values
    .map((value) => parseAddressEntry(value))
    .filter((entry) => entry.address.trim().length > 0);
}

export function getDefaultAddress(values: string[] | null | undefined): AddressEntry | null {
  const entries = parseAddresses(values);
  return entries.find((entry) => entry.isDefault) ?? entries[0] ?? null;
}

export function formatAddressEntryForDisplay(entry: AddressEntry) {
  return entry.address ? `${entry.label}: ${entry.address}` : entry.label;
}
