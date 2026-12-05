import { AuthSidebar } from '../components/auth/AuthSidebar'
import loginBackground from '../assets/auth/login-background.png'
import { PageTransition } from '../motion'

export function AuthLayout() {
  return (
    <div className="auth-shell flex min-h-screen min-w-0 flex-col lg:flex-row">
      <AuthSidebar />

      <section className="relative flex min-w-0 flex-1 items-center justify-center bg-hub-bg px-4 py-6 sm:px-6 lg:py-10">
        <img
          src={loginBackground}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-90"
        />
        <div className="relative z-10 min-w-0 w-full max-w-[420px]">
          <PageTransition />
        </div>
      </section>
    </div>
  )
}
