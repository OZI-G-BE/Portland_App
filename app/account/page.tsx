import { redirect } from 'next/navigation';
import { requireUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { parseAddresses } from '@/lib/address-compat';
import { AccountClient } from './AccountClient';

export default async function AccountPage() {
  const session = await requireUser();

  const user = await prisma.user.findUnique({
    where: { email: session.email },
    select: {
      name: true,
      phone: true,
      email: true,
      emailVerifiedAt: true,
      address: true,
      wishlistItems: {
        orderBy: { createdAt: 'desc' },
        select: {
          product: {
            select: { id: true, code: true, item_description: true, price: true, Image_URL: true, current_stock: true },
          },
        },
      },
    },
  });

  if (!user) {
    redirect('/login');
  }

  return (
    <AccountClient
      defaultName={user.name}
      defaultPhone={user.phone}
      email={user.email}
      emailVerifiedAt={user.emailVerifiedAt ? new Date(user.emailVerifiedAt).toISOString() : null}
      addressEntries={parseAddresses(user.address).map((entry) => ({
        label: entry.label,
        address: entry.address,
        isDefault: entry.isDefault,
        value: entry.value,
      }))}
      savedProducts={user.wishlistItems.map((item) => item.product)}
    />
  );
}
