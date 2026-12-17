import type {Metadata} from 'next';
import {Suspense} from 'react';

import {DEMO_PASSWORD, DEMO_USERS} from '@/features/auth/demo-users';
import {ROLE_LABEL, RoleSchema, scopeLabel} from '@/features/auth/schema';

import {LoginForm, type DemoAccount} from './_components/login-form';

export const metadata: Metadata = {
  title: 'Masuk',
};

// Urutan akun demo mengikuti urutan peran (CA dulu, lalu jenjang di atasnya).
const DEMO_ACCOUNTS: DemoAccount[] = RoleSchema.options.flatMap((role) =>
  DEMO_USERS.filter((user) => user.role === role).map((user) => ({
    key: user.key,
    name: user.name,
    nik: user.nik,
    roleLabel: ROLE_LABEL[role],
    scope: scopeLabel(user)?.replace(/^(Cabang|Wilayah) /, '') ?? null,
  })),
);

async function LoginCard({searchParams}: PageProps<'/login'>) {
  const params = await searchParams;
  const info =
    params.keluar === '1'
      ? 'Anda sudah keluar.'
      : params.keluar === 'idle'
        ? 'Sesi berakhir karena tidak ada aktivitas selama 15 menit. Silakan masuk lagi.'
        : null;
  return (
    <LoginForm
      info={info}
      demoAccounts={DEMO_ACCOUNTS}
      demoPassword={DEMO_PASSWORD}
    />
  );
}

export default function LoginPage(props: PageProps<'/login'>) {
  return (
    <div id="login">
      <section className="lg-brand">
        <div>
          <div className="mk">SP</div>
          <h2>SimasFin PRO</h2>
          <p>
            Loan Origination System Sinarmas Multifinance untuk analisa dan
            persetujuan kredit mobil dan motor.
          </p>
        </div>
        <div className="ft">
          Akses hanya untuk karyawan yang terdaftar. Aktivitas masuk dan keluar
          dicatat di Log &amp; Audit.
        </div>
      </section>
      <div className="lg-main">
        <Suspense
          fallback={
            <LoginForm
              info={null}
              demoAccounts={DEMO_ACCOUNTS}
              demoPassword={DEMO_PASSWORD}
            />
          }>
          <LoginCard {...props} />
        </Suspense>
      </div>
    </div>
  );
}
