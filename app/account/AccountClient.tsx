'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';

type AddressEntry = {
  label: string;
  address: string;
  isDefault: boolean;
  value: string;
};

type AccountClientProps = {
  defaultName: string;
  defaultPhone: string | null;
  email: string;
  emailVerifiedAt: string | null;
  addressEntries: AddressEntry[];
  savedProducts: Array<{ id: number; code: string; item_description: string | null; price: number | null; Image_URL: string | null; current_stock: number | null }>;
};

export function AccountClient({
  defaultName,
  defaultPhone,
  email,
  emailVerifiedAt,
  addressEntries,
  savedProducts: initialSavedProducts,
}: AccountClientProps) {
  const [name, setName] = useState(defaultName);
  const [phone, setPhone] = useState(defaultPhone ?? '');
  const [profileMessage, setProfileMessage] = useState('');
  const [profileError, setProfileError] = useState('');
  const [profileLoading, setProfileLoading] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newPasswordConfirmation, setNewPasswordConfirmation] = useState('');
  const [passwordMessage, setPasswordMessage] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [addresses, setAddresses] = useState(addressEntries);
  const [label, setLabel] = useState('Home');
  const [addressText, setAddressText] = useState('');
  const [addressMessage, setAddressMessage] = useState('');
  const [addressError, setAddressError] = useState('');
  const [addressLoading, setAddressLoading] = useState(false);
  const [savedProducts, setSavedProducts] = useState(initialSavedProducts);

  const defaultAddress = useMemo(
    () => addresses.find((entry) => entry.isDefault) ?? addresses[0] ?? null,
    [addresses],
  );

  async function handleProfileSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProfileMessage('');
    setProfileError('');
    setProfileLoading(true);

    try {
      const response = await fetch('/api/account/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), phone: phone.trim() }),
      });

      const result = (await response.json()) as { message?: string; error?: string };

      if (!response.ok) {
        throw new Error(result.error || result.message || 'Unable to update your profile.');
      }

      setProfileMessage(result.message || 'Profile updated successfully.');
    } catch (error) {
      setProfileError(error instanceof Error ? error.message : 'Unable to update your profile.');
    } finally {
      setProfileLoading(false);
    }
  }

  async function handlePasswordSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordMessage('');
    setPasswordError('');
    setPasswordLoading(true);

    try {
      const response = await fetch('/api/account/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword,
          password: newPassword,
          passwordConfirmation: newPasswordConfirmation,
        }),
      });

      const result = (await response.json()) as { message?: string; error?: string };

      if (!response.ok) {
        throw new Error(result.error || result.message || 'Unable to update your password.');
      }

      setCurrentPassword('');
      setNewPassword('');
      setNewPasswordConfirmation('');
      setPasswordMessage(result.message || 'Password updated successfully.');
    } catch (error) {
      setPasswordError(error instanceof Error ? error.message : 'Unable to update your password.');
    } finally {
      setPasswordLoading(false);
    }
  }

  async function handleAddressSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAddressMessage('');
    setAddressError('');
    setAddressLoading(true);

    try {
      const response = await fetch('/api/account/addresses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          label: label.trim() || 'Home',
          address: addressText.trim(),
          isDefault: addresses.length === 0,
        }),
      });

      const result = (await response.json()) as {
        address?: AddressEntry;
        message?: string;
        error?: string;
      };

      if (!response.ok || !result.address) {
        throw new Error(result.error || result.message || 'Unable to save this address.');
      }

      setAddresses((current) => [...current, result.address!]);
      setLabel('Home');
      setAddressText('');
      setAddressMessage('Address saved.');
    } catch (error) {
      setAddressError(error instanceof Error ? error.message : 'Unable to save this address.');
    } finally {
      setAddressLoading(false);
    }
  }

  async function handleDeleteAddress(index: number) {
    const response = await fetch(`/api/account/addresses/${index}`, {
      method: 'DELETE',
    });

    if (!response.ok) {
      const result = (await response.json()) as { error?: string; message?: string };
      setAddressError(result.error || result.message || 'Unable to delete this address.');
      return;
    }

    setAddresses((current) => current.filter((_, currentIndex) => currentIndex !== index));
    setAddressMessage('Address removed.');
  }

  async function handleSetDefault(index: number) {
    const response = await fetch(`/api/account/addresses/${index}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isDefault: true }),
    });

    if (!response.ok) {
      const result = (await response.json()) as { error?: string; message?: string };
      setAddressError(result.error || result.message || 'Unable to update default address.');
      return;
    }

    const result = (await response.json()) as { address?: AddressEntry };
    setAddresses((current) =>
      current.map((entry, currentIndex) => ({
        ...entry,
        isDefault: currentIndex === index || (result.address ? entry.value === result.address.value : false),
      })),
    );
    setAddressMessage('Default address updated.');
  }

  async function handleRemoveSavedProduct(productId: number) {
    const response = await fetch('/api/wishlist', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId }),
    });
    if (response.ok) setSavedProducts((current) => current.filter((product) => product.id !== productId));
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 text-slate-900 dark:text-slate-100">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-700 dark:bg-zinc-900">
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-cyan-700 dark:text-cyan-300">Account</p>
        <h1 className="mt-2 text-3xl font-bold">Your profile</h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Manage your contact details, saved addresses, and sign-in security.</p>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_1.4fr]">
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-700 dark:bg-zinc-900">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-xl font-bold">Saved products</h2>
            <span className="text-sm text-slate-500 dark:text-slate-400">{savedProducts.length} saved</span>
          </div>
          <div className="mt-5 space-y-3">
            {savedProducts.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-500 dark:border-zinc-700 dark:text-slate-400">You have not saved any products yet.</p>
            ) : savedProducts.map((product) => (
              <div key={product.id} className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 p-4 dark:border-zinc-700">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{product.item_description || product.code}</p>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{product.price === null ? 'Price unavailable' : `₦${product.price.toFixed(2)}`}</p>
                </div>
                <div className="flex shrink-0 gap-3">
                  <Link href={`/products/productView/${product.id}`} className="font-semibold text-cyan-700 underline underline-offset-4 dark:text-cyan-300">View</Link>
                  <button type="button" onClick={() => handleRemoveSavedProduct(product.id)} className="font-semibold text-rose-700 underline underline-offset-4 dark:text-rose-300">Remove</button>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-700 dark:bg-zinc-900">
          <h2 className="text-xl font-bold">Contact details</h2>
          <form onSubmit={handleProfileSave} className="mt-5 space-y-4">
            <div>
              <label htmlFor="profile-name" className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-200">Full name</label>
              <input id="profile-name" value={name} onChange={(event) => setName(event.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-zinc-600 dark:bg-zinc-950 dark:text-white" required />
            </div>
            <div>
              <label htmlFor="profile-phone" className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-200">Phone number</label>
              <input id="profile-phone" value={phone} onChange={(event) => setPhone(event.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-zinc-600 dark:bg-zinc-950 dark:text-white" placeholder="0803 123 4567" />
            </div>
            <div className="rounded-xl bg-slate-50 p-3 text-sm dark:bg-zinc-800">
              <p className="text-slate-500 dark:text-slate-400">Email</p>
              <p className="mt-1 font-semibold">{email}</p>
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                {emailVerifiedAt ? 'Verified' : 'Email pending verification'}
              </p>
            </div>

            {profileError ? <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">{profileError}</p> : null}
            {profileMessage ? <p className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">{profileMessage}</p> : null}

            <button type="submit" disabled={profileLoading} className="w-full rounded-lg bg-cyan-600 px-4 py-3 font-semibold text-white transition hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-70">
              {profileLoading ? 'Saving...' : 'Save profile'}
            </button>
          </form>

          <form onSubmit={handlePasswordSave} className="mt-8 space-y-4 border-t border-slate-200 pt-6 dark:border-zinc-700">
            <h3 className="text-lg font-semibold">Password and security</h3>
            <div>
              <label htmlFor="current-password" className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-200">Current password</label>
              <input id="current-password" type="password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-zinc-600 dark:bg-zinc-950 dark:text-white" placeholder="Current password" required />
            </div>
            <div>
              <label htmlFor="new-password" className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-200">New password</label>
              <input id="new-password" type="password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-zinc-600 dark:bg-zinc-950 dark:text-white" placeholder="New password" required />
            </div>
            <div>
              <label htmlFor="new-password-confirmation" className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-200">Confirm new password</label>
              <input id="new-password-confirmation" type="password" value={newPasswordConfirmation} onChange={(event) => setNewPasswordConfirmation(event.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-zinc-600 dark:bg-zinc-950 dark:text-white" placeholder="Confirm new password" required />
            </div>

            {passwordError ? <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">{passwordError}</p> : null}
            {passwordMessage ? <p className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">{passwordMessage}</p> : null}

            <button type="submit" disabled={passwordLoading} className="w-full rounded-lg border border-cyan-600 px-4 py-3 font-semibold text-cyan-700 transition hover:bg-cyan-50 disabled:cursor-not-allowed disabled:opacity-70 dark:text-cyan-300 dark:hover:bg-cyan-950/40">
              {passwordLoading ? 'Updating...' : 'Update password'}
            </button>
          </form>
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-700 dark:bg-zinc-900">
          <h2 className="text-xl font-bold">Saved addresses</h2>
          <form onSubmit={handleAddressSave} className="mt-5 space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label htmlFor="address-label" className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-200">Address label</label>
                <input id="address-label" value={label} onChange={(event) => setLabel(event.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-zinc-600 dark:bg-zinc-950 dark:text-white" placeholder="Home" />
              </div>
            </div>
            <div>
              <label htmlFor="address-text" className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-200">Street address</label>
              <textarea id="address-text" value={addressText} onChange={(event) => setAddressText(event.target.value)} className="min-h-28 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-zinc-600 dark:bg-zinc-950 dark:text-white" placeholder="12 Ikorodu Road, Lagos" required />
            </div>

            {addressError ? <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">{addressError}</p> : null}
            {addressMessage ? <p className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">{addressMessage}</p> : null}

            <button type="submit" disabled={addressLoading} className="w-full rounded-lg border border-cyan-600 px-4 py-3 font-semibold text-cyan-700 transition hover:bg-cyan-50 disabled:cursor-not-allowed disabled:opacity-70 dark:text-cyan-300 dark:hover:bg-cyan-950/40">
              {addressLoading ? 'Saving...' : 'Add address'}
            </button>
          </form>

          <div className="mt-6 space-y-3">
            {addresses.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-500 dark:border-zinc-700 dark:text-slate-400">No saved addresses yet.</p>
            ) : (
              addresses.map((entry, index) => (
                <div key={`${entry.value}-${index}`} className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-zinc-700 dark:bg-zinc-800">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-semibold">{entry.label}</p>
                        {entry.isDefault ? (
                          <span className="rounded-full bg-cyan-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-cyan-800 dark:bg-cyan-950/50 dark:text-cyan-200">Default</span>
                        ) : null}
                      </div>
                      <p className="mt-2 whitespace-pre-wrap text-sm text-slate-600 dark:text-slate-300">{entry.address}</p>
                    </div>
                    <div className="flex gap-2">
                      {!entry.isDefault ? (
                        <button type="button" onClick={() => handleSetDefault(index)} className="rounded-lg border border-cyan-600 px-3 py-2 text-xs font-semibold text-cyan-700 dark:text-cyan-300">Set default</button>
                      ) : null}
                      <button type="button" onClick={() => handleDeleteAddress(index)} className="rounded-lg border border-red-500 px-3 py-2 text-xs font-semibold text-red-600 dark:text-red-300">Delete</button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-zinc-700 dark:bg-zinc-900">
        <h2 className="text-xl font-bold">Quick actions</h2>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <Link href="/orders" className="rounded-lg bg-slate-900 px-4 py-3 text-center font-semibold text-white dark:bg-slate-100 dark:text-slate-900">View orders</Link>
          <Link href="/verify-email" className="rounded-lg border border-slate-300 px-4 py-3 text-center font-semibold text-slate-700 dark:border-zinc-600 dark:text-slate-200">Resend verification</Link>
        </div>
        {defaultAddress ? (
          <p className="mt-4 text-sm text-slate-600 dark:text-slate-300">Default delivery address: {defaultAddress.label} — {defaultAddress.address}</p>
        ) : null}
      </section>
    </div>
  );
}
